import type { StickmanGameEngine } from '../../engine';
import { PLAYER_ATTACKS } from '../../attacks';
import { sound } from '../../audio';
import { CHARACTER_DEFINITIONS } from '../../classes';
import { isSonLam } from '../sonLamAttacks';
import { LOBBY_DUMMY_X } from '../../engineTypes';
import { KENSEI_Q, kenseiQAction } from '../kenseiQ';

import { TAKIIRO_CONFIG } from '../takiiro';

import { type KohanoTargetView } from '../kohano';
import { dispatchSupportSkillQ } from '../supportHeroesRuntime';
import { dispatchLegendarySkillQ } from '../legendaryHeroes';




export function dispatchSkillQImpl(eng: StickmanGameEngine): void {
  if ((eng.characterId === 'centone' || eng.characterId === 'boeshoko') &&
      (eng.player.currentAttack || eng.player.state === 'dodge' || eng.isPlayerActionLocked(eng.player))) return;
  if (eng.isPlayerTimeFrozen()) return;
  if (eng.enemyTraits.isSkillLocked('Q')) return;
  if (eng.mode === 'pvp_local' && eng.player.state === 'impaled') return;
  if (
    (eng.mode === 'pvp_local' &&
      (eng.pvpSync?.opponentMeta?.kohanoSilence ||
        (eng.pvpSync?.opponentMeta?.kohanoSilenceRemaining ?? 0) > 0)) ||
    (eng.duelPartner?.kohano.lastSilencedTimer ?? 0) > 0
  ) {
    eng.vfx.spawnFloatingText(eng.player.x, eng.player.y - 118, 'BỊ KHÓA TUYỆT CHIÊU [Q]!', 0x60a5fa, 18);
    return;
  }
  if (isSonLam(eng.characterId)) {
    eng.trySonLamAction(eng.characterId, 'q');
    return;
  }
  const p = eng.player;
  if (eng.characterId === 'kazetsu' && eng.kazetsu.isStormActive()) return;
  if (eng.characterId === 'kensei') {
    const action = kenseiQAction(p.state, Boolean(p.currentAttack), eng.attackCooldown,
      eng.kensei.isParryActive() || eng.kensei.isWhiffVulnerable(), eng.kensei.domainTimer > 0,
      eng.phase === 'playing' ? eng.skillQCooldown : 0,
      eng.phase === 'playing' ? eng.energy : 100);
    if (action === 'blocked') return;
    if (action === 'buffer') { eng.combatFeel.queueInput('skillQ'); return; }
    const aim = eng.hasMousePos ? eng.getMouseWorldPos() : { x: p.x + p.facing * 300, y: p.y - 48 };
    if (action === 'basic') eng.tryPlayerAttack(aim);
    else {
      if (eng.phase === 'playing') {
        eng.energy = Math.max(0, eng.energy - KENSEI_Q.energyCost);
        eng.skillQCooldown = CHARACTER_DEFINITIONS.kensei.stats.baseCdQ * eng.getEffectiveCooldownMult();
        eng.applySkillHpCost();
      }
      eng.kensei.startDomainQ(eng.buildKenseiCtx(aim));
      eng.beginAttack(p, PLAYER_ATTACKS.kenseiSkillQ);
      eng.attackCooldown = 0;
    }
    return;
  }
  // If Ronin is currently hovering in Q (7s Manual Aim) -> pressing Q again ALSO launches 15 swords straight at cursor!
  if (eng.characterId === 'ronin' && eng.roninAimingQTimer > 0 && !eng.roninQSwordsFired) {
    const mw = eng.hasMousePos ? eng.getMouseWorldPos() : { x: p.x + p.facing * 420, y: eng.arena.groundY - 40 };
    eng.fireRoninAimedSwords(mw);
    return;
  }

  if (
    p.state === 'death' ||
    p.state === 'knockback' ||
    p.state === 'getup' ||
    p.state === 'stunned' ||
    p.state === 'skillQ' ||
    p.state === 'airSkillQ'
  ) {
    return;
  }
  if (dispatchLegendarySkillQ(eng)) return;
  if (eng.characterId === 'chind') {
    // If already waiting in 60s Substitute Trap, pressing Q again lets player manually shatter into Sakura Petals (handy vs passive dummies!)
    if (eng.chindSubstituteTimer > 0 && eng.chindSubstituteTimer < 59.5) {
      eng.triggerChindSakuraShatter();
      return;
    }
    if (eng.sakuraPetals.length > 0 || eng.chindSubstituteTimer > 0) return;
    if (eng.phase === 'playing' && (eng.energy < eng.maxEnergy || eng.skillQCooldown > 0)) return;
    if (eng.phase === 'playing') {
      eng.energy = 0;
      eng.skillQCooldown = CHARACTER_DEFINITIONS.chind.stats.baseCdQ * eng.getEffectiveCooldownMult();
      eng.applySkillHpCost();
    }
    eng.chindSubstituteTimer = 60.0 * eng.getEffectiveDurationMult();
    sound.playSakuraBurst();
    eng.vfx.spawnAuraRing(p.x, p.y - 46, 0xf472b6, 140);
    eng.pushEvent('chind', 'THẾ THÂN ANH ĐÀO (60s) — ĐỢI ĐÒN ĐẦU!');
    return;
  }

  if (eng.characterId === 'juraen') {
    if (eng.juraen.aimingQ) {
      eng.juraen.cancelQAim();
      if (p.state === 'juraenAimQ') {
        p.currentAttack = null;
        p.state = eng.isFighterGrounded(p) ? 'idle' : 'fall';
      }
      return;
    }
    if (!eng.juraen.hasLance) {
      eng.vfx.spawnFloatingText(p.x, p.y - 114, 'ĐANG CHỜ GIÁO TRỞ VỀ!', 0xfb923c, 17);
      return;
    }
    if (eng.phase === 'playing' && (eng.energy < eng.maxEnergy || eng.skillQCooldown > 0 ||
      eng.isPlayerActionLocked(p))) return;
    const facing = eng.getRadarAimFacing(p);
    if (eng.juraen.startQAim(facing)) {
      eng.beginAttack(p, PLAYER_ATTACKS.juraenAimQ, facing);
      sound.playJuraenTransform();
      eng.vfx.spawnAuraRing(p.x, p.y - 52, 0x14b8a6, 120);
      eng.pushEvent('juraen', 'PHI GIÁO RADAR · BẤM ĐÁNH ĐỂ PHI · Q ĐỂ HỦY');
    }
    return;
  }

  // Huyiyang Q: Press Q to enter free-aim charge stance WITHOUT spending energy or CD (RMB/Esc/Q cancels safely!)
  if (eng.characterId === 'huyiyang' && eng.phase === 'playing') {
    if (eng.huyiyang.chargeStanceActive) {
      if (eng.huyiyang.isHoldingCharge) {
        eng.releaseHuyiyangChargedQ();
      } else {
        eng.cancelHuyiyangChargeQ(true);
      }
      return;
    }
    if (eng.energy < eng.maxEnergy || eng.skillQCooldown > 0) return;
    const mw = eng.hasMousePos ? eng.getMouseWorldPos() : { x: p.x + p.facing * 360, y: p.y - 120 };
    if (Math.abs(mw.x - p.x) > 10) p.facing = mw.x >= p.x ? 1 : -1;
    eng.huyiyang.enterChargeStance(p.x, p.y, mw);
    eng.cinematicMotion.setChargeFocus(0);
    eng.vfx.spawnAuraRing(p.x, p.y - 52, 0xfacc15, 68);
    eng.vfx.spawnFloatingText(p.x, p.y - 120, 'CĂN LỰC Q — GIỮ LMB • RMB HỦY', 0xfef08a, 16);
    eng.pushEvent('huyiyang', 'Q: VÀO THẾ CĂN LỰC LONG PHÁO (DI CHUYỂN CHẬM • RMB/ESC HỦY)');
    eng.emitHud(true);
    return;
  }

  // Enader Q requires active City Illusion from E (100 Energy, 15s CD)
  if (eng.characterId === 'enader' && !eng.enader.canActivateSniper()) {
    eng.vfx.spawnFloatingText(p.x, p.y - 116, 'CẦN BẬT ẢO ẢNH THÀNH PHỐ [E] TRƯỚC!', 0x22d3ee, 15);
    return;
  }

  if (eng.phase === 'playing' && (eng.energy < eng.maxEnergy || eng.skillQCooldown > 0)) return;

  if (eng.phase === 'playing') {
    eng.energy = 0;
    const baseQ = CHARACTER_DEFINITIONS[eng.characterId].stats.baseCdQ;
    eng.skillQCooldown = baseQ * eng.getEffectiveCooldownMult();
    eng.applySkillHpCost();
  }
  if (dispatchSupportSkillQ(eng)) return;
  if (eng.characterId === 'centone' || eng.characterId === 'boeshoko') {
    let facing = eng.getRadarAimFacing(p);
    if (eng.characterId === 'centone') {
      const aim = eng.hasMousePos && eng.phase === 'playing'
        ? eng.getMouseWorldPos()
        : { x: p.x + p.facing * 420, y: p.y - 48 };
      eng.centone.setAimFromTarget(p.x, p.y - 48, aim.x, aim.y, p.facing);
      if (Math.abs(aim.x - p.x) > 8) facing = aim.x >= p.x ? 1 : -1;
    }
    eng.beginAttack(p, PLAYER_ATTACKS[eng.characterId + 'SkillQ'], facing);
    return;
  }

  if (eng.characterId === 'kohano') {
    const mw =
      eng.phase === 'playing' && eng.hasMousePos
        ? eng.getMouseWorldPos()
        : { x: p.x + p.facing * 380, y: p.y - 48 };
    const qTargets: KohanoTargetView[] = eng.targetableEnemies().map((e) => ({
      id: e.id,
      name: e.archetype ?? 'Enemy',
      x: e.x,
      y: e.y,
      hp: e.hp,
      isBoss: e.isBoss,
      isDummy: e.isDummy,
      isRemoteHuman: eng.mode === 'pvp_local',
    }));
    const engage = eng.kohano.beginUlt(p.x, eng.arena.groundY, p.facing, mw, qTargets);
    p.facing = engage.dashFacing;
    p.invincibleTimer = Math.max(p.invincibleTimer, 0.35);
    eng.ultimateDimAlpha = 0.34;
    eng.beginAttack(p, PLAYER_ATTACKS.kohanoUltQ);
    sound.playUltimateCharge();
    eng.vfx.spawnAuraRing(p.x, p.y - 44, 0x38bdf8, 175);
    eng.vfx.spawnAuraRing(p.x, p.y - 44, 0xa855f7, 130);
    eng.pushEvent('kohano', 'Q: SIẾT CỔ 1v1 — LAO ÁP SÁT (+25% TỐC CHẠY · NÉ TĂNG)!');
    return;
  }

  if (eng.characterId === 'enader') {
    eng.enader.activateSniper();
    eng.ultimateDimAlpha = 0.36;
    eng.beginAttack(p, PLAYER_ATTACKS.enaderSniperQ);
    sound.playUltimateCharge();
    eng.vfx.spawnAuraRing(p.x, p.y - 44, 0x06b6d4, 190);
    eng.pushEvent('enader', 'Q: SCOUTER SNIPER — TẦM BẮN TOÀN BẢN ĐỒ · LASER ĐỎ!');
    return;
  }

  if (eng.characterId === 'takiiro') {
    const mw =
      eng.phase === 'playing' && eng.hasMousePos
        ? eng.getMouseWorldPos()
        : { x: p.x + p.facing * 260, y: eng.arena.groundY };
    if (Math.abs(mw.x - p.x) > 10) p.facing = mw.x >= p.x ? 1 : -1;
    const mq = eng.takiiro.beginMeteorQ(
      p.x,
      p.y,
      eng.arena.groundY,
      mw,
      eng.arena.arenaLeft,
      eng.arena.arenaRight,
      p.hp,
      eng.stats.heroLevel
    );
    // NO invulnerability — strictly temporary shield (15% / 22% current HP) expiring on landing!
    eng.playerShield += mq.shieldGranted;
    eng.playerMaxShield = Math.max(eng.playerMaxShield, eng.playerShield);
    eng.cinematicMotion.setTakiiroUltVision(true, TAKIIRO_CONFIG.qVisionZoomDivisor);
    eng.ultimateDimAlpha = 0.34;
    eng.beginAttack(p, PLAYER_ATTACKS.takiiroMeteorQ);
    sound.playUltimateCharge();
    eng.vfx.spawnAuraRing(mq.zoneX, mq.zoneY - 12, 0x22c55e, mq.zoneRadius);
    eng.vfx.spawnAuraRing(p.x, p.y - 48, 0xa855f7, 118);
    eng.pushEvent('takiiro', 'Q: THIÊN THẠCH VÔ TRỌNG!');
    return;
  }

  if (eng.characterId === 'takayo') {
    p.invincibleTimer = 0.65;
    eng.skillECooldown = 0; // Rocket Punch is ready as soon as the robot transforms.
    eng.takayo.activateRobotQ(
      p.x,
      p.y,
      eng.enemies.map((e) => ({
        id: e.id,
        x: e.x,
        y: e.y,
        hp: e.hp,
        maxHp: e.maxHp,
        isBoss: e.isBoss,
        isDummy: e.isDummy,
        state: e.state,
        atkDebuffTimer: e.atkDebuffTimer,
      })),
      eng.buildTakayoCtx()
    );
    p.takayoRemoteRobot = true;
    eng.clearRobotDebuffs(p);
    eng.beginAttack(p, PLAYER_ATTACKS.takayoTransformQ);
    return;
  }

  if (eng.characterId === 'oceanor') {
    const mw = eng.phase === 'playing' && eng.hasMousePos ? eng.getMouseWorldPos() : { x: p.x + p.facing * 420, y: p.y - 48 };
    if (Math.abs(mw.x - p.x) > 12) p.facing = mw.x >= p.x ? 1 : -1;
    p.invincibleTimer = 0.55;
    eng.oceanor.summonGreatWhiteSharkQ(eng.buildOceanorCtx(mw));
    eng.beginAttack(p, PLAYER_ATTACKS.oceanorSkillQ);
    return;
  }

  if (eng.characterId === 'huyiyang') {
    const mw =
      eng.phase === 'playing' && eng.hasMousePos
        ? eng.getMouseWorldPos()
        : { x: LOBBY_DUMMY_X, y: eng.arena.groundY - 260 }; // Sky fireworks in Lobby preview!
    if (Math.abs(mw.x - p.x) > 12) p.facing = mw.x >= p.x ? 1 : -1;
    p.invincibleTimer = 0.45;
    eng.huyiyangThrowAimAngle = Math.atan2(mw.y - (p.y - 54), mw.x - p.x);
    eng.huyiyang.launchDragonFireworkQ(eng.buildHuyiyangCtx(mw), 0.9, eng.huyiyangThrowAimAngle);
    eng.beginAttack(p, PLAYER_ATTACKS.huyiyangSkillQ);
    return;
  }

  if (eng.characterId === 'chronos') {
    const mw = eng.phase === 'playing' && eng.hasMousePos ? eng.getMouseWorldPos() : { x: p.x + p.facing * 320, y: p.y - 48 };
    p.invincibleTimer = 0.55;
    eng.chronos.startTimeStopQ(eng.buildChronosCtx(mw));
    eng.beginAttack(p, PLAYER_ATTACKS.chronosTimeStopQ);
    return;
  }

  if (eng.characterId === 'nagozae') {
    const mw =
      eng.phase === 'playing' && eng.hasMousePos
        ? eng.getMouseWorldPos()
        : { x: LOBBY_DUMMY_X, y: eng.arena.groundY - 48 };
    p.invincibleTimer = 1.05;
    eng.nagozae.castSkillQ(eng.buildNagozaeCtx(mw));
    eng.beginAttack(p, PLAYER_ATTACKS.nagozaeSkillQ);
    return;
  }

  if (eng.characterId === 'zhiming') {
    const mw = eng.phase === 'playing' && eng.hasMousePos ? eng.getMouseWorldPos() : { x: LOBBY_DUMMY_X, y: eng.arena.groundY - 60 };
    p.invincibleTimer = 2.3;
    eng.zhiming.startDrawQ(eng.buildZhiMingCtx(mw));
    eng.beginAttack(p, PLAYER_ATTACKS.zhimingDrawQ);
    return;
  }

  if (eng.characterId === 'mujinkafu') {
    // MUJINKAFU Q: VÔ HÌNH TRẢM — 3.7s PvE (5% slow-mo) / 2.4s PvP Duel (42% Domain Slow so rival can react!)
    p.invincibleTimer = eng.mode === 'duel' || eng.mode === 'pvp_local' ? 2.6 : 4.2;
    eng.mujinkafu.startUltQ((label) => eng.pushEvent('mujinkafu', label));
    if (eng.mode === 'duel' || eng.mode === 'pvp_local') {
      eng.mujinkafu.drawTimer = 2.4;
    }
    eng.beginAttack(p, PLAYER_ATTACKS.mujinkafuUltDraw);
    sound.playMujinkafuUltQ();
    // In Lobby preview, auto-draw a crisp X-intersection right across the Preview Dummy so user can preview Q!
    if (eng.phase === 'lobby' && eng.enemies[0]) {
      const dx = eng.enemies[0].x;
      const dy = eng.enemies[0].y - 50;
      eng.mujinkafu.beginDrawStroke({ x: dx - 95, y: dy - 65 });
      eng.mujinkafu.extendDrawStroke({ x: dx, y: dy });
      eng.mujinkafu.extendDrawStroke({ x: dx + 95, y: dy + 65 });
      eng.mujinkafu.endDrawStroke();
      eng.mujinkafu.beginDrawStroke({ x: dx + 95, y: dy - 65 });
      eng.mujinkafu.extendDrawStroke({ x: dx, y: dy });
      eng.mujinkafu.extendDrawStroke({ x: dx - 95, y: dy + 65 });
      eng.mujinkafu.endDrawStroke();
      eng.mujinkafu.drawTimer = 1.0;
    }
    return;
  }

  if (eng.characterId === 'gnyx') {
    // G-NYX Q: Sân Khấu Rối Ma — Bind up to 8 enemies (4s), 45% damage link, Lead Actor Puppet (100% DMG, unbreakable)!
    p.invincibleTimer = 0.65;
    eng.gnyx.startStageQ(
      p.x,
      eng.enemies.map((e) => ({
        id: e.id,
        x: e.x,
        y: e.y,
        hp: e.hp,
        maxHp: e.maxHp,
        isBoss: e.isBoss,
        isElite: !e.isBoss && e.maxHp >= 150 && !e.isDummy,
        isDummy: e.isDummy,
        state: e.state,
        isAttackingActive: false,
        attackDamage: 0,
      })),
      (x, y, color, radius) => eng.vfx.spawnAuraRing(x, y, color, radius),
      (label) => eng.pushEvent('gnyx', label)
    );
    eng.beginAttack(p, PLAYER_ATTACKS.gnyxSkillQ);
    sound.playGNyxStageQ();
    eng.shakeIntensity = Math.max(eng.shakeIntensity, 16);
    return;
  }

  if (eng.characterId === 'kazetsu') {
    // Cuồng Phong Cửu Thiên forms at the cursor.
    const targetX =
      eng.phase === 'playing' && eng.hasMousePos
        ? eng.getMouseWorldPos().x
        : p.x + p.facing * 240;
    p.facing = targetX >= p.x ? 1 : -1;
    p.invincibleTimer = 0.55;
    const { stormX, radius, bonusPct } = eng.kazetsu.startStormQ(
      targetX,
      eng.arena.groundY,
      eng.arena.arenaLeft,
      eng.arena.arenaRight,
      eng.stats.vfxScale
    );
    eng.beginAttack(p, PLAYER_ATTACKS.kazetsuSkillQ);
    sound.playKazetsuTyphoon();
    eng.vfx.spawnAuraRing(stormX, eng.arena.groundY - 12, 0xbef264, radius);
    eng.pushEvent(
      'kazetsu',
      bonusPct > 0
        ? `CUỒNG PHONG CỬU THIÊN (+${bonusPct}% BÁN KÍNH)!`
        : 'CUỒNG PHONG CỬU THIÊN!'
    );
    return;
  }

  if (eng.characterId === 'aether') {
    // AETHER Q: Staff Ground Slam -> Wide Map Camera + 7s Impenetrable Protective Dome + Dark Storm Clouds!
    p.invincibleTimer = 1.1;
    eng.beginAttack(p, PLAYER_ATTACKS.aetherStormQ);
    eng.pushEvent('aether', 'BÃO SÉT TRƯỢNG THIÊN (7s)!');
    return;
  }

  if (eng.characterId === 'denrai') {
    const target = eng.findNearestEnemy(p.x);
    const point = eng.phase !== 'lobby' && eng.hasMousePos ? eng.getMouseWorldPos() :
      { x: target?.x ?? p.x + p.facing * 680, y: target ? target.y - 48 * target.scale : p.y - 48 };
    p.invincibleTimer = 1.88;
    eng.denraiAmmo = eng.denraiMaxAmmo;
    eng.denraiReloadTimer = 0;
    eng.highNoonSunsetAlpha = 0.56;
    eng.startDenraiHighNoon(p, point);
    eng.targetCamTilt = -p.facing * 0.14;
    eng.pushEvent('ultimate', 'DUAL HIGH NOON — 2 TAY 2 SÚNG!');
    return;
  }

  if (eng.characterId === 'alkone') {
    // ALKONE Q: Short-range high-speed skillshot lunge!
    // NO auto-teleport — must actually HIT an enemy to activate 5s-10s Blood Rage!
    // If it misses, Q is consumed & goes on cooldown!
    const moveDir = eng.getMoveInput();
    if (moveDir !== 0) p.facing = moveDir;
    eng.alkoneUltConnected = false;

    eng.beginAttack(p, PLAYER_ATTACKS.alkoneUltDash);
    sound.playAlkoneBloodRage();
    eng.vfx.spawnAuraRing(p.x, p.y - 44, 0xf43f5e, 95 * eng.stats.vfxScale);
    return;
  }

  if (eng.characterId === 'tfuneon') {
    const mw = eng.phase === 'playing' && eng.hasMousePos ? eng.getMouseWorldPos() : { x: p.x + p.facing * 360, y: p.y - 48 };
    if (Math.abs(mw.x - p.x) > 12) p.facing = mw.x >= p.x ? 1 : -1;
    const close = eng.tfuneon.isEnemyWithinCloseQ(
      p.x,
      eng.enemies.map((e) => ({
        id: e.id,
        x: e.x,
        y: e.y,
        hp: e.hp,
        maxHp: e.maxHp,
        armor: e.armor,
        isBoss: e.isBoss,
        isDummy: e.isDummy,
        state: e.state,
      }))
    );
    if (close) {
      p.invincibleTimer = 0.65;
      eng.tfuneon.startCloseCrushQ(eng.buildTFuneonCtx(mw));
      eng.beginAttack(p, PLAYER_ATTACKS.tfuneonCloseCrushQ);
    } else {
      p.invincibleTimer = 0.4;
      eng.tfuneon.startSmgSprayQ(eng.buildTFuneonCtx(mw));
      eng.beginAttack(p, PLAYER_ATTACKS.tfuneonSmgSprayQ);
    }
    return;
  }

  if (eng.characterId === 'veldris') {
    const mw =
      eng.phase === 'playing' && eng.hasMousePos
        ? eng.getMouseWorldPos()
        : { x: p.x + p.facing * 420, y: p.y - 54 };
    if (Math.abs(mw.x - p.x) > 10) p.facing = mw.x >= p.x ? 1 : -1;
    const muzzle = { x: p.x + p.facing * 26, y: p.y - 54 };
    const angle = Math.atan2(mw.y - muzzle.y, mw.x - muzzle.x);
    eng.veldrisAimAngle = angle;
    eng.veldrisAimHoldTimer = 0.85;
    p.invincibleTimer = Math.max(p.invincibleTimer, 0.58);
    eng.ultimateDimAlpha = 0.34;
    eng.veldris.fireOrbitalQ(muzzle, angle, eng.buildVeldrisCtx(mw, angle));
    eng.beginAttack(p, PLAYER_ATTACKS.veldrisSkillQ);
    return;
  }

  // RONIN Q: Vạn Kiếm Quy Tông — +40% Wider Map, 7s Manual Aerial Aim (NO auto-target!), 90% CD Refund if unfired!
  p.invincibleTimer = 1.65;
  eng.roninAimingQTimer = 7.0;
  eng.roninQSwordsFired = false;
  eng.roninQAimTarget = null;
  eng.roninQPostFireTimer = 0;
  eng.ultimateDimAlpha = 0.42;
  eng.beginAttack(p, {
    ...(eng.isAirborne(p) ? PLAYER_ATTACKS.airSkillQ : PLAYER_ATTACKS.skillQ),
    duration: 99, // Driven by manual fire OR 7.0s timeout!
  });
  sound.playUltimateCharge();
  sound.playSwordSummon();
  eng.vfx.spawnAuraRing(p.x, p.y - 4, p.palette.outline, 195 * eng.stats.vfxScale);
  eng.pushEvent('ultimate', 'VẠN KIẾM QUY TÔNG (+40% MAP) — CHỈ CHUỘT & CLICK/Q PHÓNG 15 KIẾM (7s)!');
}

export function cancelHuyiyangChargeQAction(eng: StickmanGameEngine, showFeedback: boolean): void {
  if (!eng.huyiyang.chargeStanceActive) return;
  eng.huyiyang.cancelChargeStance();
  eng.cinematicMotion.cancelChargeFocus();
  if (showFeedback && eng.player) {
    eng.vfx.spawnFloatingText(eng.player.x, eng.player.y - 118, 'HỦY CHIÊU Q (GIỮ NGUYÊN NL)', 0x94a3b8, 15);
    eng.pushEvent('huyiyang', 'ĐÃ HỦY THẾ CĂN LỰC Q — KHÔNG MẤT NĂNG LƯỢNG HAY HỒI CHIÊU');
  }
  eng.emitHud(true);
}

export function releaseHuyiyangChargedQAction(eng: StickmanGameEngine): void {
  const p = eng.player;
  if (!p || !eng.huyiyang.chargeStanceActive) return;
  if (eng.phase === 'playing' && (eng.energy < eng.maxEnergy || eng.skillQCooldown > 0)) {
    eng.cancelHuyiyangChargeQ(false);
    return;
  }

  const { power, mode, aimAngle } = eng.huyiyang.commitChargedThrow();
  eng.huyiyangThrowAimAngle = aimAngle;
  if (Math.abs(Math.cos(aimAngle)) > 0.04) {
    p.facing = Math.cos(aimAngle) >= 0 ? 1 : -1;
  }

  if (eng.phase === 'playing') {
    eng.energy = 0;
    const baseQ = CHARACTER_DEFINITIONS.huyiyang.stats.baseCdQ;
    eng.skillQCooldown = baseQ * eng.getEffectiveCooldownMult();
    eng.applySkillHpCost();
  }

  p.invincibleTimer = 0.52;
  eng.cinematicMotion.triggerHuyiyangThrowFocus(power, mode);
  eng.beginAttack(p, PLAYER_ATTACKS.huyiyangSkillQ);
  eng.emitHud(true);
}
