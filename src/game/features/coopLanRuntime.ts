import { applyGearAttackSlow } from './gearOnHitControl';
import { rescueParty } from './soloParty';
import type { StickmanGameEngine } from '../engine';
import type { CoopLaunchPayload, CoopCombatEndPacket, CoopEnemyNetState, CoopHostSnapshotPacket, CoopGuestStatePacket } from './coopLanTypes';
import type { CoopLanClient } from './coopLanClient';
import { ArenaThemeId, EnemyArchetype } from '../types';
import type { ExpansionMapId } from '../../types/mapExpansion';
import { CHARACTER_DEFINITIONS } from '../classes';
import { ARENA_CENTER_X, Fighter } from '../engineTypes';
import { evaluateTargetPose, applyOrganicMotion, lerpPose, computeSkeleton } from '../rig';
import { sound } from '../audio';
import { COOP_COMBAT_CONFIG } from './coopCombatSync';
import { isExpansionMapId } from '../../config/balanceRules';
import { resolveRescueRunAndPersist } from './rescueRuntime';

export function coopRt_startCoopLanSession(eng: StickmanGameEngine, payload: CoopLaunchPayload, myClientId: string, client: CoopLanClient) : void {

  eng.stopCoopSession(false);
  eng.coopClient = client;
  eng.coopCombat.startSession(payload, myClientId);
  const myMember = eng.coopCombat.role === 'host' ? payload.host : payload.guest;
  const partnerMember = eng.coopCombat.partner!;

  eng.characterId = myMember.heroId;
  eng.coopBypassUnlock = true;
  try {
    const { mode, mapId, stage, difficulty } = payload.config;
    eng.runDifficulty = difficulty;
    if (mode === 'campaign') {
      eng.startCampaignStage(mapId as ArenaThemeId, Math.max(1, Math.min(15, stage)), payload.seed, difficulty);
    } else if (mode === 'expansion') {
      const expId = (isExpansionMapId(mapId) ? mapId : 'map6') as ExpansionMapId;
      eng.startCampaignStage(expId, Math.max(1, Math.min(20, stage)), payload.seed, difficulty);
    } else if (mode === 'expedition') {
      eng.mode = 'expedition';
      eng.arenaTheme = (['crimson_moon', 'sakura_ruins', 'thunder_citadel', 'obsidian_foundry', 'astral_void_spire'].includes(mapId) ? mapId : 'crimson_moon') as ArenaThemeId;
      eng.arena.setTheme(eng.arenaTheme);
      eng.startGame();
    } else if (mode === 'boss_rush') {
      eng.mode = 'boss_rush';
      eng.arenaTheme = (['crimson_moon', 'sakura_ruins', 'thunder_citadel', 'obsidian_foundry', 'astral_void_spire'].includes(mapId) ? mapId : 'crimson_moon') as ArenaThemeId;
      eng.arena.setTheme(eng.arenaTheme);
      eng.startGame();
    } else {
      eng.mode = 'survival';
      eng.arenaTheme = (['crimson_moon', 'sakura_ruins', 'thunder_citadel', 'obsidian_foundry', 'astral_void_spire'].includes(mapId) ? mapId : 'crimson_moon') as ArenaThemeId;
      eng.arena.setTheme(eng.arenaTheme);
      eng.startGame();
    }
  } finally {
    eng.coopBypassUnlock = false;
  }

  // Guest clears local wave enemies and renders Host-authoritative enemies strictly.
  if (eng.coopCombat.isGuestActive()) {
    for (const e of eng.enemies) {
      eng.enemyTraits.removeEnemy(e.id, e.renderer.container);
      eng.fighterLayer.removeChild(e.renderer.container);
    }
    eng.enemies = [];
  }

  // Spawn teammate Stickman right beside player
  const partnerDef = CHARACTER_DEFINITIONS[partnerMember.heroId] ?? CHARACTER_DEFINITIONS.kazetsu;
  const allyStartX = (eng.player?.x ?? ARENA_CENTER_X) + 46;
  const ally = eng.createFighter({
    isPlayer: false,
    isBoss: false,
    isDummy: false,
    archetype: 'duelist',
    stance: partnerMember.heroId === 'ronin' ? 'ronin' : partnerMember.heroId,
    hasDualKatanas: partnerDef.weaponStyle === 'dual_katana',
    hasSingleDagger: partnerDef.weaponStyle === 'throwing_daggers',
    hasLongsword: partnerDef.weaponStyle === 'longsword',
    hasRevolver: partnerDef.weaponStyle === 'revolver',
    hasMagicStaff: partnerDef.weaponStyle === 'magic_staff',
    name: partnerMember.name,
    x: allyStartX,
    facing: 1,
    scale: 1.06,
    maxHp: Math.max(250, partnerDef.stats.maxHp),
    armor: partnerDef.stats.armor,
    magicArmor: partnerDef.stats.magicArmor,
    maxGuardHp: 100,
    palette: partnerDef.palette,
    dodgeChance: 0,
    blockChance: 0,
  });
  ally.y = eng.player?.y ?? eng.aodawaFloorY(allyStartX);
  eng.coopAlly = ally;
  eng.fighterLayer.addChild(ally.renderer.container);

  client.setCombatListeners({
    onGuestState: (pkt) => eng.coopCombat.onReceiveGuestState(pkt),
    onHostSnapshot: (pkt) => eng.coopCombat.onReceiveHostSnapshot(pkt),
    onCombatEnd: (pkt) => coopRt_handleCoopRemoteCombatEnd(eng, pkt),
  });

  eng.pushEvent('wave', `CO-OP LAN · ${eng.coopCombat.role === 'host' ? 'CHỦ ĐỘI' : 'ĐỒNG ĐỘI'} — ${partnerMember.name}`);
  eng.emitHud(true);
}

export function coopRt_animateSyncedFighter(eng: StickmanGameEngine, f: Fighter, dt: number) : void {

  const rawTargetPose = evaluateTargetPose(
    f.state,
    f.stateTime,
    Math.max(0.2, f.stateDuration || 0.6),
    f.animClock,
    f.vy,
    f.stance,
    f.stance === 'chind' && eng.sakuraPetals.length > 0,
    false,
    !f.isPlayer && !f.isDummy && f.archetype !== 'duelist' ? f.archetype : undefined,
    f.dodgeDir,
    f.dodgeStyle,
    f.deathStyle
  );
  const targetPose =
    f.state === 'dodge' || f.state === 'death'
      ? rawTargetPose
      : applyOrganicMotion(rawTargetPose, f.vx, f.vy, f.landSquash, f.facing);
  f.pose = lerpPose(f.pose, targetPose, 1 - Math.exp(-18 * Math.min(dt, 0.05)));
  f.joints = computeSkeleton(f.x, f.y, f.facing, f.pose, f.scale, {
    hasDualKatanas: f.hasDualKatanas,
    hasSingleDagger: f.hasSingleDagger,
    hasLongsword: f.hasLongsword,
    hasSingleKatana: f.stance === 'kazetsu',
    bladeLengthMult: 0.94,
    bladeCurvature: 6.2,
  });
  eng.updateScarf(f, dt);
  eng.renderFighterFrame(f);
}

export function coopRt_handleCoopOrSoloPlayerDeath(eng: StickmanGameEngine) : void {

  if (!eng.player) return;
  if (eng.coopCombat?.active) {
    if (eng.coopCombat.isHostActive()) {
      const res = eng.coopCombat.tryEnterDownedState('self');
      if (res === 'downed') {
        eng.player.hp = 1;
        eng.player.state = 'stunned';
        eng.player.vx = 0;
        eng.vfx.spawnFloatingText(eng.player.x, eng.player.y - 126, 'GỤC NGÃ! CHỜ ĐỒNG ĐỘI HỒI SINH!', 0xf59e0b, 20);
        eng.emitHud(true);
        return;
      }
      eng.emitCoopCombatEndIfHost('defeat', 0, 'Cả 2 chiến binh đều gục ngã!');
    } else {
      eng.player.hp = 1;
      eng.player.state = 'stunned';
      eng.emitHud(true);
      return;
    }
  }
  if (rescueParty(eng)) return;
  eng.player.state = 'death';
  if (eng.mode === 'rescue') {
    resolveRescueRunAndPersist(eng, false);
    eng.slowMoTimer = 0.45;
    sound.stopAllSkillAudio(0.12);
    eng.syncBgmScene();
    return;
  }
  eng.phase = 'gameover';
  eng.slowMoTimer = 0.45;
  sound.stopAllSkillAudio(0.12);
  eng.syncBgmScene();
  eng.emitHud(true);
}

export function coopRt_handleCoopRemoteCombatEnd(eng: StickmanGameEngine, pkt: CoopCombatEndPacket) : void {

  if (!eng.coopCombat?.isGuestActive() || pkt.sessionId !== eng.coopCombat.sessionId) return;
  if (pkt.outcome === 'victory') {
    eng.souls += Math.max(0, Math.round(pkt.soulsEarned));
    const bonusEmeralds = Math.max(0, Math.round(pkt.emeraldsEarned ?? 0));
    if (bonusEmeralds > 0) {
      eng.emeralds += bonusEmeralds;
      eng.pushEvent('gear', `◆ RƠI THÊM +${bonusEmeralds} NGỌC LỤC BẢO (CO-OP)!`);
    }
    eng.persistSave();
    eng.paused = true;
    const emNote = bonusEmeralds > 0 ? ` · +${bonusEmeralds} Ngọc Lục Bảo` : '';
    eng.pushEvent('wave', `CO-OP CHIẾN THẮNG! +${pkt.soulsEarned} XU VÀNG${emNote} · ${pkt.bonusText}`);
    sound.stopAllSkillAudio(0.12);
  } else {
    eng.phase = 'gameover';
    eng.slowMoTimer = 0.45;
    sound.stopAllSkillAudio(0.12);
    eng.syncBgmScene();
  }
  eng.stopCoopSession(false);
  eng.emitHud(true);
}

export function coopRt_stepCoopSync(eng: StickmanGameEngine, dt: number, draw: boolean) : void {

  if (!eng.coopCombat?.active || !eng.player || !eng.coopAlly || eng.phase !== 'playing') return;
  eng.coopCombat.tickConnectionWatchdog(dt);

  if (eng.coopCombat.isHostActive()) {
    const guestPkt = eng.coopCombat.consumeGuestState();
    if (guestPkt) {
      eng.coopCombat.interpolateActor(eng.coopAlly, guestPkt.actor, dt, false);
      for (const hr of guestPkt.hits) {
        const enemy = eng.enemies.find((en) => en.id === hr.enemyId && !en.killed && en.state !== 'death');
        if (!enemy) continue;
        const dmg = Math.max(1, Math.round(hr.dmg));
        if (!eng.isFighterControlImmune(enemy)) {
          applyGearAttackSlow(enemy, { onHitAttackSlowSec: hr.attackSlowSec ?? 0 }, false);
          enemy.slowTimer = Math.max(enemy.slowTimer, Math.min(0.7, Math.max(0, hr.gearSlowSec ?? 0)));
        }
        eng.subtractFighterHp(enemy, dmg);
        enemy.guardHp = Math.max(0, enemy.guardHp - hr.guardDmg);
        enemy.flashTimer = 0.12;
        if (!enemy.isBoss && Math.abs(hr.knockbackX) > 20) enemy.vx = hr.knockbackX;
        if (!enemy.isBoss && hr.knockbackY < -80) enemy.vy = hr.knockbackY;
        eng.coopCombat.markEnemyHitBySlot(enemy.id, 'guest', hr.guardDmg >= 20);
        eng.vfx.spawnFloatingText(enemy.x, enemy.y - 104, `${hr.label ?? 'ĐỒNG ĐỘI'} -${dmg}`, hr.color ?? 0x34d399, 17);
        if (enemy.hp <= 0 && !enemy.isDummy) {
          eng.handleEnemyKilled(eng.coopAlly, enemy, hr.knockbackX >= 0 ? 1 : -1);
        }
      }
    }

    const rev = eng.coopCombat.stepReviveAndBleedout(
      dt,
      { x: eng.player.x, y: eng.player.y },
      { x: eng.coopAlly.x, y: eng.coopAlly.y },
      eng.coopKeyFDown,
      Boolean(guestPkt?.actor.revivingPartner)
    );
    if (rev.selfRevived) {
      eng.player.hp = Math.max(1, Math.round(eng.player.maxHp * COOP_COMBAT_CONFIG.reviveHpRatio));
      eng.player.invincibleTimer = Math.max(eng.player.invincibleTimer, COOP_COMBAT_CONFIG.reviveInvulnSec);
      eng.player.state = 'idle';
      eng.vfx.spawnAuraRing(eng.player.x, eng.player.y - 40, 0x34d399, 120);
      eng.vfx.spawnFloatingText(eng.player.x, eng.player.y - 122, 'ĐÃ HỒI SINH!', 0x34d399, 22);
    }
    if (rev.partnerRevived) {
      eng.coopAlly.hp = Math.max(1, Math.round(eng.coopAlly.maxHp * COOP_COMBAT_CONFIG.reviveHpRatio));
      eng.vfx.spawnAuraRing(eng.coopAlly.x, eng.coopAlly.y - 40, 0x34d399, 120);
      eng.vfx.spawnFloatingText(eng.coopAlly.x, eng.coopAlly.y - 122, 'ĐÃ CỨU ĐỒNG ĐỘI!', 0x34d399, 22);
    }
    if (rev.bothDead) {
      eng.emitCoopCombatEndIfHost('defeat', 0, 'Cả 2 đã kiệt sức!');
      eng.player.state = 'death';
      eng.phase = 'gameover';
      sound.stopAllSkillAudio(0.12);
      eng.emitHud(true);
      return;
    }

    if (eng.coopCombat.shouldSendHostSnapshot(dt) && eng.coopClient) {
      const enemiesNet: CoopEnemyNetState[] = eng.enemies
        .filter((en) => !en.killed && en.state !== 'death' && !en.isDummy)
        .slice(0, 24)
        .map((en) => ({
          id: en.id,
          archetype: en.archetype,
          name: en.name,
          isBoss: en.isBoss,
          scale: en.scale,
          x: Math.round(en.x),
          y: Math.round(en.y),
          vx: Math.round(en.vx),
          vy: Math.round(en.vy),
          facing: en.facing,
          state: en.state,
          stateTime: Number(en.stateTime.toFixed(2)),
          hp: Math.round(en.hp),
          maxHp: Math.round(en.maxHp),
          guardHp: Math.round(en.guardHp),
          maxGuardHp: Math.round(en.maxGuardHp),
          flash: en.flashTimer > 0,
          telegraph: en.telegraphTimer > 0 ? Math.min(1, en.telegraphTimer / Math.max(0.16, en.telegraphMax)) : 0,
          palette: {
            primary: en.palette.core,
            secondary: en.palette.glow,
            accent: en.palette.outline,
            eye: en.palette.eye,
          },
        }));
      const snap: CoopHostSnapshotPacket = {
        sessionId: eng.coopCombat.sessionId,
        seq: eng.coopCombat.nextHostSeq(),
        phase: 'playing',
        wave: eng.wave,
        host: {
          x: Math.round(eng.player.x),
          y: Math.round(eng.player.y),
          vx: Math.round(eng.player.vx),
          vy: Math.round(eng.player.vy),
          facing: eng.player.facing,
          state: eng.player.state,
          stateTime: Number(eng.player.stateTime.toFixed(2)),
          hp: Math.round(eng.player.hp),
          maxHp: Math.round(eng.player.maxHp),
          shield: Math.round(eng.playerShield),
          downed: eng.coopCombat.selfDowned,
          bleedoutLeft: eng.coopCombat.selfBleedoutLeft,
          revivingPartner: eng.coopCombat.revivingPartner,
          reviveProgress: eng.coopCombat.reviveProgress,
          flash: eng.player.flashTimer > 0,
        },
        guestAuth: {
          hp: Math.round(eng.coopAlly.hp),
          maxHp: Math.round(eng.coopAlly.maxHp),
          downed: eng.coopCombat.partnerDowned,
          bleedoutLeft: eng.coopCombat.partnerBleedoutLeft,
          reviveProgress: eng.coopCombat.reviveProgress,
          flash: eng.coopCombat.guestPendingFlash,
          knockbackVx: eng.coopCombat.guestPendingKnockVx || undefined,
          knockbackVy: eng.coopCombat.guestPendingKnockVy || undefined,
        },
        enemies: enemiesNet,
        hazardAlert: eng.mapPhysics.getHudAlert(),
      };
      eng.coopCombat.guestPendingFlash = false;
      eng.coopCombat.guestPendingKnockVx = 0;
      eng.coopCombat.guestPendingKnockVy = 0;
      eng.coopClient.sendHostSnapshot(snap);
    }
  } else if (eng.coopCombat.isGuestActive()) {
    const snap = eng.coopCombat.consumeHostSnapshot();
    if (snap) {
      eng.wave = snap.wave;
      eng.coopCombat.interpolateActor(eng.coopAlly, snap.host, dt);
      eng.coopCombat.partnerDowned = snap.host.downed;
      eng.coopCombat.partnerBleedoutLeft = snap.host.bleedoutLeft;
      eng.coopCombat.selfDowned = snap.guestAuth.downed;
      eng.coopCombat.selfBleedoutLeft = snap.guestAuth.bleedoutLeft;
      eng.coopCombat.reviveProgress = snap.guestAuth.reviveProgress;
      if (snap.guestAuth.downed) {
        eng.player.hp = 1;
        eng.player.state = 'stunned';
      } else if (snap.guestAuth.hp > 0) {
        eng.player.hp = Math.min(eng.player.maxHp, snap.guestAuth.hp);
      }
      if (snap.guestAuth.flash) eng.player.flashTimer = Math.max(eng.player.flashTimer, 0.12);
      coopRt_reconcileGuestEnemies(eng, snap.enemies, dt);
    }

    if (eng.coopCombat.shouldSendGuestState(dt) && eng.coopClient) {
      const pkt: CoopGuestStatePacket = {
        sessionId: eng.coopCombat.sessionId,
        seq: eng.coopCombat.nextGuestSeq(),
        actor: {
          x: Math.round(eng.player.x),
          y: Math.round(eng.player.y),
          vx: Math.round(eng.player.vx),
          vy: Math.round(eng.player.vy),
          facing: eng.player.facing,
          state: eng.player.state,
          stateTime: Number(eng.player.stateTime.toFixed(2)),
          hp: Math.round(eng.player.hp),
          maxHp: Math.round(eng.player.maxHp),
          shield: Math.round(eng.playerShield),
          downed: eng.coopCombat.selfDowned,
          bleedoutLeft: eng.coopCombat.selfBleedoutLeft,
          revivingPartner: eng.coopKeyFDown,
          reviveProgress: eng.coopCombat.reviveProgress,
          flash: eng.player.flashTimer > 0,
        },
        hits: eng.coopCombat.flushGuestHits(),
      };
      eng.coopClient.sendGuestState(pkt);
    }
  }

  if (draw) {
    eng.coopAlly.animClock += dt;
    coopRt_animateSyncedFighter(eng, eng.coopAlly, dt);
    eng.coopCombat.renderOverlay(
      { x: eng.player.x, y: eng.player.y },
      { x: eng.coopAlly.x, y: eng.coopAlly.y, hp: eng.coopAlly.hp, maxHp: eng.coopAlly.maxHp }
    );
  }
}

export function coopRt_reconcileGuestEnemies(eng: StickmanGameEngine, list: CoopEnemyNetState[], dt: number) : void {

  const aliveIds = new Set<number>();
  for (const net of list) {
    aliveIds.add(net.id);
    let existing = eng.enemies.find((en) => en.id === net.id);
    if (!existing) {
      existing = eng.createFighter({
        isPlayer: false,
        isBoss: net.isBoss,
        isDummy: false,
        archetype: net.archetype as EnemyArchetype,
        stance: 'ronin',
        hasDualKatanas: net.isBoss || net.archetype === 'assassin',
        hasSingleDagger: false,
        hasLongsword: net.archetype === 'shield' || net.archetype === 'striker',
        hasRevolver: false,
        hasMagicStaff: net.archetype === 'ranger' || net.archetype === 'boss_vexa',
        name: net.name,
        x: net.x,
        facing: net.facing,
        scale: net.scale,
        maxHp: net.maxHp,
        armor: 10,
        magicArmor: 10,
        maxGuardHp: net.maxGuardHp,
        palette: {
          core: net.palette.primary,
          outline: net.palette.accent,
          glow: net.palette.secondary,
          slashOuter: net.palette.accent,
          slashMid: net.palette.secondary,
          slashCore: 0xffffff,
          eye: net.palette.eye,
          aura: net.palette.accent,
          bladeEdge: net.palette.accent,
          bladeHilt: net.palette.primary,
        },
        dodgeChance: 0,
        blockChance: 0,
      });
      existing.id = net.id;
      existing.y = net.y;
      eng.enemies.push(existing);
      eng.fighterLayer.addChild(existing.renderer.container);
    }
    eng.coopCombat.interpolateActor(existing, net, dt);
    existing.guardHp = net.guardHp;
    existing.maxGuardHp = net.maxGuardHp;
    if (net.telegraph > 0) existing.telegraphTimer = Math.max(0.05, net.telegraph * Math.max(0.2, existing.telegraphMax));
    else existing.telegraphTimer = 0;
  }

  for (let i = eng.enemies.length - 1; i >= 0; i--) {
    const en = eng.enemies[i];
    if (!aliveIds.has(en.id)) {
      eng.enemyTraits.removeEnemy(en.id, en.renderer.container);
      eng.fighterLayer.removeChild(en.renderer.container);
      eng.enemies.splice(i, 1);
    }
  }
}
