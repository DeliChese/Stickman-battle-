import type { StickmanGameEngine } from '../engine';
import type { Fighter } from '../engineTypes';
import type { CharacterId, HeroRole } from '../types';
import { CHARACTER_DEFINITIONS } from '../classes';
import { sound } from '../audio';
import {
  applyTeamHaste,
  clampSupportWeakenMultipliers,
  computeCappedSupportShieldGrant,
  computeScaledEnergyTransfer,
  computeScaledSupportHeal,
  type LiveAllyRuntimeState,
  type LiveAllyStance,
} from '../heroes/supportTeamBus';
import { PILERA_CONFIG } from '../heroes/pilera';
import { MSCAPETANK_CONFIG } from '../heroes/mscapetank';
import { LORTENCHA_CONFIG } from '../heroes/lortencha';

export type MasterAllyDecisionKind =
  | 'dodge'
  | 'deflect'
  | 'support_q'
  | 'support_e'
  | 'carry_q'
  | 'carry_e'
  | 'basic'
  | 'reposition'
  | 'hold';

export interface MasterAllyDecisionInput {
  heroId: CharacterId;
  role: HeroRole;
  stance: LiveAllyStance;
  allyX: number;
  allyHpRatio: number;
  allyEnergy: number;
  skillECooldown: number;
  skillQCooldown: number;
  attackCooldown: number;
  dodgeCooldown: number;
  tankModeActive: boolean;
  leadX: number;
  leadHpRatio: number;
  leadEnergy: number;
  leadDebuffed: boolean;
  nearestEnemyDist: number;
  enemyNearLeadDist: number;
  incomingTelegraph: 'none' | 'parryable' | 'unblockable';
  incomingTelegraphTimeLeft: number;
}

export interface MasterAllyDecision {
  action: MasterAllyDecisionKind;
  desiredOffsetFromLead: number;
  statusLabel: string;
}

/**
 * Pure Master-Playstyle AI Brain for Live AI Teammates (Solo PvE, Co-op, and Team PvP 2v2).
 * Reads enemy telegraphs (dodge unblockables, deflect parryables), synergizes Support kits with Lead HP/Energy,
 * and peels or flanks when playing a Carry alongside a Support player.
 */
export function decideMasterAllyIntent(input: MasterAllyDecisionInput): MasterAllyDecision {
  // 1. Master Telegraph Defense: dodge red unblockables, deflect gold parryables!
  if (
    input.incomingTelegraph === 'unblockable' &&
    input.incomingTelegraphTimeLeft > 0 &&
    input.incomingTelegraphTimeLeft <= 0.36 &&
    input.dodgeCooldown <= 0
  ) {
    return { action: 'dodge', desiredOffsetFromLead: -95, statusLabel: 'NÉ ĐÒN ĐỎ!' };
  }
  if (
    input.incomingTelegraph === 'parryable' &&
    input.incomingTelegraphTimeLeft > 0 &&
    input.incomingTelegraphTimeLeft <= 0.28 &&
    input.dodgeCooldown <= 0
  ) {
    return { action: 'deflect', desiredOffsetFromLead: 0, statusLabel: 'PHẢN ĐÒN MASTER!' };
  }

  // 2. Support Role Master Decision Tree
  if (input.role === 'support') {
    if (input.heroId === 'pilera') {
      if (input.allyEnergy >= 100 && input.skillQCooldown <= 0 && (input.leadHpRatio <= 0.56 || input.leadDebuffed)) {
        return { action: 'support_q', desiredOffsetFromLead: -70, statusLabel: 'Q: ĐÀI THÁNH TƯỢNG!' };
      }
      if (input.skillECooldown <= 0 && (input.leadHpRatio <= 0.82 || input.nearestEnemyDist <= 380)) {
        return { action: 'support_e', desiredOffsetFromLead: -90, statusLabel: 'E: TRỤ HỘ MỆNH!' };
      }
    } else if (input.heroId === 'mscapetank') {
      if (
        input.allyEnergy >= 100 &&
        input.skillQCooldown <= 0 &&
        !input.tankModeActive &&
        (input.leadHpRatio <= 0.78 || input.enemyNearLeadDist <= 220)
      ) {
        return { action: 'support_q', desiredOffsetFromLead: 68, statusLabel: 'Q: BIẾN HÌNH XE TĂNG!' };
      }
      if (input.skillECooldown <= 0 && (input.enemyNearLeadDist <= 260 || input.nearestEnemyDist <= 220)) {
        return {
          action: 'support_e',
          desiredOffsetFromLead: 58,
          statusLabel: input.tankModeActive ? 'E: XUNG KÍCH PHÁO ĐÀI!' : 'E: KHIÊN LỤC GIÁC!',
        };
      }
    } else if (input.heroId === 'lortencha') {
      if (input.allyEnergy >= 100 && input.skillQCooldown <= 0 && input.nearestEnemyDist <= 440) {
        return { action: 'support_q', desiredOffsetFromLead: -65, statusLabel: 'Q: ĐẢO NGHỊCH ĐÈN HỒN!' };
      }
      if (input.skillECooldown <= 0 && (input.leadEnergy < 85 || input.nearestEnemyDist <= 380)) {
        return { action: 'support_e', desiredOffsetFromLead: -80, statusLabel: 'E: SÓNG NHỊP ĐIỆU!' };
      }
    }
  } else {
    // 3. Carry / Fighter / Assassin / Mage / Marksman Partner Master Decision Tree
    if (input.allyEnergy >= 100 && input.skillQCooldown <= 0 && input.nearestEnemyDist <= 320) {
      return { action: 'carry_q', desiredOffsetFromLead: 70, statusLabel: 'Q: TUYỆT KỸ ĐỒNG ĐỘI!' };
    }
    if (input.skillECooldown <= 0 && input.nearestEnemyDist <= 260) {
      return { action: 'carry_e', desiredOffsetFromLead: 56, statusLabel: 'E: ĐỘT KÍCH PHỐI HỢP!' };
    }
  }

  // 4. Spacing & Basic Weave
  const engageRange =
    input.heroId === 'pilera' || input.tankModeActive
      ? 340
      : input.role === 'marksman' || input.role === 'mage'
      ? 320
      : input.heroId === 'lortencha'
      ? 195
      : 135;

  if (input.nearestEnemyDist <= engageRange && input.attackCooldown <= 0) {
    return {
      action: 'basic',
      desiredOffsetFromLead: input.stance === 'peel' ? 50 : input.stance === 'aggressive' ? 110 : 0,
      statusLabel: input.tankModeActive ? 'PHÁO XE TĂNG!' : 'PHỐI HỢP TẤN CÔNG',
    };
  }

  const desiredOffset =
    input.stance === 'peel'
      ? 52
      : input.stance === 'aggressive'
      ? 120
      : input.role === 'support' && input.heroId !== 'mscapetank'
      ? -95
      : 72;

  return {
    action: 'reposition',
    desiredOffsetFromLead: desiredOffset,
    statusLabel: input.stance === 'peel' ? 'BẢO VỆ CHỦ LỰC' : 'THEO SÁT ĐỘI HÌNH',
  };
}

export function createLiveAllyState(
  fighter: Fighter,
  heroId: CharacterId,
  side: 'player' | 'opponent',
  stance: LiveAllyStance = 'follow'
): LiveAllyRuntimeState<Fighter> {
  return {
    fighter,
    heroId,
    side,
    shield: 0,
    maxShield: Math.round(fighter.maxHp * 0.35),
    energy: 60,
    skillECooldown: 0.8,
    skillQCooldown: 1.4,
    attackCooldown: 0.25,
    dodgeCooldown: 0,
    deflectTimer: 0,
    decisionTimer: 0.12,
    stance,
    statusLabel: 'SẴN SÀNG CHIẾN ĐẤU',
    tankModeTimer: 0,
    pylonPulseTimer: 0,
    hasteTimer: 0,
    comboStep: 0,
    comboResetTimer: 0,
    alive: fighter.hp > 0,
  };
}

export function spawnLiveAllyForSide(
  eng: StickmanGameEngine,
  heroId: CharacterId,
  side: 'player' | 'opponent',
  spawnX: number,
  stance: LiveAllyStance = eng.liveAllyPreferredStance,
  existingFighter?: Fighter
): LiveAllyRuntimeState<Fighter> {
  const def = CHARACTER_DEFINITIONS[heroId];
  const fighter =
    existingFighter ??
    eng.createFighter({
      isPlayer: false,
      isBoss: false,
      isDummy: false,
      archetype: 'duelist',
      stance: heroId,
      hasDualKatanas: def.weaponStyle === 'dual_katana',
      hasSingleDagger: def.weaponStyle === 'throwing_daggers',
      hasLongsword: def.weaponStyle === 'longsword',
      hasRevolver: def.weaponStyle === 'revolver',
      hasMagicStaff: def.weaponStyle === 'magic_staff',
      name: `${def.name} [AI]`,
      x: spawnX,
      facing: side === 'player' ? 1 : -1,
      scale: 1.02,
      maxHp: Math.round(def.stats.maxHp * (eng.mode === 'pvp_local' ? 1.0 : 1.05)),
      armor: def.stats.armor,
      magicArmor: def.stats.magicArmor,
      maxGuardHp: 100,
      palette: def.palette,
      dodgeChance: 0.3,
      blockChance: 0.25,
    });
  fighter.x = spawnX;
  fighter.y = eng.arena.groundY;
  fighter.vx = 0;
  fighter.vy = 0;
  fighter.renderer.container.visible = true;
  const state = createLiveAllyState(fighter, heroId, side, stance);
  if (side === 'player') eng.liveAlly = state;
  else eng.opponentLiveAlly = state;
  return state;
}

export function syncLiveAllyWithSoloReserve(eng: StickmanGameEngine): void {
  const reserve = eng.party?.reserve;
  if (!reserve || !eng.player || eng.mode === 'training') {
    if (reserve) reserve.player.renderer.container.visible = false;
    eng.liveAlly = null;
    return;
  }
  const f = reserve.player;
  f.renderer.container.visible = f.hp > 0;
  if (Math.abs(f.x - eng.player.x) > 460 || f.x === 0) {
    f.x = Math.max(
      eng.arena.arenaLeft + 80,
      Math.min(eng.arena.arenaRight - 80, eng.player.x - eng.player.facing * 92)
    );
    f.y = eng.player.y;
  }
  const st = createLiveAllyState(f, reserve.characterId, 'player', eng.liveAllyPreferredStance);
  st.shield = reserve.playerShield;
  st.maxShield = Math.max(reserve.playerMaxShield, Math.round(f.maxHp * 0.35));
  st.energy = reserve.energy;
  st.skillECooldown = reserve.skillECooldown;
  st.skillQCooldown = reserve.skillQCooldown;
  st.alive = f.hp > 0;
  eng.liveAlly = st;
}

function getLeadForSide(eng: StickmanGameEngine, side: 'player' | 'opponent'): Fighter | null {
  if (side === 'player') return eng.player ?? null;
  return eng.enemies[0] ?? null;
}

function getHostilesForSide(eng: StickmanGameEngine, side: 'player' | 'opponent'): Fighter[] {
  if (side === 'player') {
    const list = eng.targetableEnemies().filter((e) => e.hp > 0 && e.state !== 'death' && !e.isDummy);
    if (eng.opponentLiveAlly?.alive && eng.opponentLiveAlly.fighter.hp > 0) {
      list.push(eng.opponentLiveAlly.fighter);
    }
    return list;
  }
  const list: Fighter[] = [];
  if (eng.player && eng.player.hp > 0 && eng.player.state !== 'death') list.push(eng.player);
  if (eng.liveAlly?.alive && eng.liveAlly.fighter.hp > 0) list.push(eng.liveAlly.fighter);
  return list;
}

function stepSingleLiveAlly(
  eng: StickmanGameEngine,
  ally: LiveAllyRuntimeState<Fighter>,
  dt: number,
  draw: boolean
): void {
  const f = ally.fighter;
  if (!f || f.hp <= 0 || f.state === 'death') {
    ally.alive = false;
    ally.tankModeTimer = 0;
    f.renderer.container.visible = false;
    return;
  }
  ally.alive = true;
  f.renderer.container.visible = true;

  // Timers
  ally.skillECooldown = Math.max(0, ally.skillECooldown - dt);
  ally.skillQCooldown = Math.max(0, ally.skillQCooldown - dt);
  ally.attackCooldown = Math.max(0, ally.attackCooldown - dt);
  ally.dodgeCooldown = Math.max(0, ally.dodgeCooldown - dt);
  ally.deflectTimer = Math.max(0, ally.deflectTimer - dt);
  ally.decisionTimer = Math.max(0, ally.decisionTimer - dt);
  ally.hasteTimer = Math.max(0, ally.hasteTimer - dt);
  ally.comboResetTimer = Math.max(0, ally.comboResetTimer - dt);
  if (ally.comboResetTimer <= 0) ally.comboStep = 0;
  ally.energy = Math.min(100, ally.energy + dt * 4.5);

  if (ally.tankModeTimer > 0) {
    ally.tankModeTimer = Math.max(0, ally.tankModeTimer - dt);
    if (ally.side === 'player') {
      eng.teamSupportBuffs.guardianLinkTimer = Math.max(eng.teamSupportBuffs.guardianLinkTimer, 0.25);
      eng.teamSupportBuffs.guardianRedirectRatio = MSCAPETANK_CONFIG.tankGuardianRedirectRatio;
      eng.teamSupportBuffs.guardianSourceX = f.x;
      eng.teamSupportBuffs.guardianSourceY = f.y;
    }
  }

  // Pilera Sanctuary Pylon ambient heal/shield pulse when Live AI Ally is Pilera
  if (ally.heroId === 'pilera' && ally.pylonPulseTimer > 0) {
    ally.pylonPulseTimer = Math.max(0, ally.pylonPulseTimer - dt);
  }

  // Sync back to soloParty reserve slot if player-side solo party
  if (ally.side === 'player' && eng.party?.reserve && eng.party.reserve.player === f) {
    eng.party.reserve.energy = ally.energy;
    eng.party.reserve.playerShield = ally.shield;
    eng.party.reserve.skillECooldown = ally.skillECooldown;
    eng.party.reserve.skillQCooldown = ally.skillQCooldown;
  }

  const lead = getLeadForSide(eng, ally.side);
  const hostiles = getHostilesForSide(eng, ally.side);
  const def = CHARACTER_DEFINITIONS[ally.heroId];

  // Pick priority target according to Master stance
  let target: Fighter | null = null;
  let nearestDist = Infinity;
  let enemyNearLeadDist = Infinity;
  let incomingTelegraph: 'none' | 'parryable' | 'unblockable' = 'none';
  let incomingTelegraphTimeLeft = 99;

  for (const h of hostiles) {
    const dAlly = Math.abs(h.x - f.x);
    const dLead = lead ? Math.abs(h.x - lead.x) : dAlly;
    if (dLead < enemyNearLeadDist) enemyNearLeadDist = dLead;
    const score =
      ally.stance === 'peel'
        ? dLead
        : ally.stance === 'aggressive'
        ? dAlly * (h.defDebuffTimer > 0 || h.atkDebuffTimer > 0 ? 0.65 : 1)
        : dAlly;
    if (score < nearestDist) {
      nearestDist = dAlly;
      target = h;
    }
    if (dAlly <= 175 && h.telegraphTimer > 0 && h.telegraphTimer < incomingTelegraphTimeLeft) {
      incomingTelegraphTimeLeft = h.telegraphTimer;
      incomingTelegraph = h.telegraphKind === 'unblockable' ? 'unblockable' : 'parryable';
    }
  }

  if (ally.decisionTimer <= 0) {
    ally.decisionTimer = 0.14;
    const leadHpRatio = lead ? lead.hp / Math.max(1, lead.maxHp) : 1;
    const leadEnergy = ally.side === 'player' ? eng.energy : eng.pvpSync.opponentEnergy;
    const leadDebuffed = Boolean(
      lead && (lead.slowTimer > 0 || lead.burnTimer > 0 || lead.atkDebuffTimer > 0 || lead.stunTimer > 0)
    );

    const decision = decideMasterAllyIntent({
      heroId: ally.heroId,
      role: def.role,
      stance: ally.stance,
      allyX: f.x,
      allyHpRatio: f.hp / Math.max(1, f.maxHp),
      allyEnergy: ally.energy,
      skillECooldown: ally.skillECooldown,
      skillQCooldown: ally.skillQCooldown,
      attackCooldown: ally.attackCooldown,
      dodgeCooldown: ally.dodgeCooldown,
      tankModeActive: ally.tankModeTimer > 0,
      leadX: lead?.x ?? f.x,
      leadHpRatio,
      leadEnergy,
      leadDebuffed,
      nearestEnemyDist: target ? Math.abs(target.x - f.x) : 9999,
      enemyNearLeadDist,
      incomingTelegraph,
      incomingTelegraphTimeLeft,
    });

    ally.statusLabel = decision.statusLabel;

    if (decision.action === 'dodge' && target) {
      const away: 1 | -1 = f.x >= target.x ? 1 : -1;
      f.vx = away * 540;
      f.invincibleTimer = 0.34;
      f.state = 'dodge';
      f.stateTime = 0;
      f.stateDuration = 0.3;
      ally.dodgeCooldown = 1.4;
      eng.vfx.spawnDodgeArc(f.x, f.y, away, { outer: def.palette.slashOuter, mid: def.palette.outline, core: def.palette.slashCore });
    } else if (decision.action === 'deflect' && target) {
      ally.deflectTimer = 0.32;
      ally.dodgeCooldown = 1.1;
      f.state = 'block';
      f.stateTime = 0;
      f.stateDuration = 0.32;
      eng.vfx.spawnAuraRing(f.x, f.y - 46, 0xfef08a, 78);
    } else if (decision.action === 'support_e' && lead) {
      executeAllySupportE(eng, ally, lead, hostiles);
    } else if (decision.action === 'support_q' && lead) {
      executeAllySupportQ(eng, ally, lead, hostiles);
    } else if (decision.action === 'carry_e' && target) {
      executeAllyCarrySkill(eng, ally, target, 'E');
    } else if (decision.action === 'carry_q' && target) {
      executeAllyCarrySkill(eng, ally, target, 'Q');
    } else if (decision.action === 'basic' && target) {
      executeAllyBasic(eng, ally, target);
    } else if (lead) {
      // Master spacing relative to lead or target
      const anchorX = target && ally.stance === 'aggressive' ? target.x - Math.sign(target.x - f.x || 1) * 110 : lead.x + lead.facing * decision.desiredOffsetFromLead;
      const dx = anchorX - f.x;
      if (Math.abs(dx) > 36) {
        const dir: 1 | -1 = dx >= 0 ? 1 : -1;
        f.facing = dir;
        const speed = def.stats.moveSpeed * (ally.tankModeTimer > 0 ? 0.84 : 1.04) * (ally.hasteTimer > 0 ? 1.14 : 1);
        f.vx += (dir * speed - f.vx) * Math.min(1, dt * 10);
        if (f.state === 'idle' || f.state === 'walk' || f.state === 'run') {
          f.state = 'run';
        }
      } else {
        f.vx *= 0.78;
        if (target) f.facing = target.x >= f.x ? 1 : -1;
        if (f.state === 'run' || f.state === 'walk') f.state = 'idle';
      }
    }
  }

  // Step fighter animation & physics safely
  f.stateTime += dt;
  f.animClock += dt;
  f.flashTimer = Math.max(0, f.flashTimer - dt);
  f.invincibleTimer = Math.max(0, f.invincibleTimer - dt);
  if (f.stateDuration > 0 && f.stateTime >= f.stateDuration && f.state !== 'idle' && f.state !== 'run') {
    f.state = 'idle';
    f.stateTime = 0;
    f.stateDuration = 0;
  }

  // Horizontal motion & arena bounds
  f.x = Math.max(
    eng.arena.arenaLeft + 52,
    Math.min(eng.arena.arenaRight - 52, f.x + f.vx * dt)
  );
  f.vx *= Math.pow(0.86, dt * 60);
  const floorY = eng.aodawaFloorY(f.x);
  if (f.y < floorY || f.vy < 0) {
    f.vy += 1780 * dt;
    f.y += f.vy * dt;
    if (f.y >= floorY) {
      f.y = floorY;
      f.vy = 0;
    }
  } else {
    f.y = floorY;
  }

  // Update skeleton pose & render live fighter frame
  eng.updateFighter(f, dt, draw);
}

function executeAllySupportE(
  eng: StickmanGameEngine,
  ally: LiveAllyRuntimeState<Fighter>,
  lead: Fighter,
  hostiles: Fighter[]
): void {
  const f = ally.fighter;
  const def = CHARACTER_DEFINITIONS[ally.heroId];
  ally.skillECooldown = def.stats.baseCdE * 1.05;
  ally.energy = Math.min(100, ally.energy + 14);

  if (ally.heroId === 'pilera') {
    f.state = 'pileraPylonE';
    f.stateTime = 0;
    f.stateDuration = 0.48;
    const healAmt = computeScaledSupportHeal(
      Math.round(lead.maxHp * PILERA_CONFIG.pylonPulseHealPct * 1.4),
      0,
      eng.mapPhysics?.getPlayerHealMult() ?? 1
    );
    if (ally.side === 'player') {
      eng.healFighter(lead, healAmt);
      const sh = computeCappedSupportShieldGrant(
        eng.playerShield,
        lead.maxHp,
        Math.round(lead.maxHp * PILERA_CONFIG.pylonPulseShieldPct * 1.5),
        0
      );
      eng.playerShield = sh.nextShield;
      eng.playerMaxShield = Math.max(eng.playerMaxShield, sh.nextShield);
      eng.vfx.spawnFloatingText(lead.x, lead.y - 118, `PILERA +${healAmt} HP & KHIÊN`, 0x34d399, 15);
    } else {
      lead.hp = Math.min(lead.maxHp, lead.hp + healAmt);
    }
    f.hp = Math.min(f.maxHp, f.hp + healAmt);
    eng.vfx.spawnAuraRing(f.x, f.y - 40, 0x34d399, 165);
    sound.playSignature('pilera', 'skill_e');
    return;
  }

  if (ally.heroId === 'mscapetank') {
    f.state = 'mscapetankWallE';
    f.stateTime = 0;
    f.stateDuration = 0.45;
    if (ally.side === 'player') {
      const sh = computeCappedSupportShieldGrant(eng.playerShield, lead.maxHp, Math.round(lead.maxHp * 0.14), 0);
      eng.playerShield = sh.nextShield;
      eng.playerMaxShield = Math.max(eng.playerMaxShield, sh.nextShield);
      eng.vfx.spawnFloatingText(lead.x, lead.y - 116, 'MS-CAPETANK KHIÊN LỤC GIÁC!', 0xf59e0b, 15);
    }
    const selfSh = computeCappedSupportShieldGrant(ally.shield, f.maxHp, Math.round(f.maxHp * 0.18), 0);
    ally.shield = selfSh.nextShield;
    eng.vfx.spawnAuraRing(f.x, f.y - 46, 0xf59e0b, 150);
    for (const h of hostiles) {
      if (Math.abs(h.x - f.x) <= 175) {
        const pushDir: 1 | -1 = h.x >= f.x ? 1 : -1;
        applyAllyDamage(eng, ally, h, Math.round(def.stats.baseAtk * 1.15), true, pushDir * 240);
      }
    }
    sound.playSignature('mscapetank', 'skill_e');
    return;
  }

  // Lortencha E: Cadence Tide
  f.state = 'lortenchaTideE';
  f.stateTime = 0;
  f.stateDuration = 0.5;
  ally.hasteTimer = LORTENCHA_CONFIG.tideHasteDuration;
  if (ally.side === 'player') {
    applyTeamHaste(
      eng.teamSupportBuffs,
      LORTENCHA_CONFIG.tideHasteDuration,
      LORTENCHA_CONFIG.tideHasteAtkSpeedPct,
      LORTENCHA_CONFIG.tideHasteMoveSpeedPct
    );
    const eShare = computeScaledEnergyTransfer(LORTENCHA_CONFIG.tideEnergyBase, 0);
    eng.energy = Math.min(eng.maxEnergy, eng.energy + eShare);
    eng.vfx.spawnFloatingText(lead.x, lead.y - 118, `LORTENCHA +${eShare} NL & TỐC!`, 0x67e8f9, 15);
  }
  const caps = clampSupportWeakenMultipliers(LORTENCHA_CONFIG.tideWeakenAtkPct, LORTENCHA_CONFIG.tideWeakenDefPct);
  for (const h of hostiles) {
    if (Math.abs(h.x - f.x) <= 320) {
      h.atkDebuffTimer = Math.max(h.atkDebuffTimer, LORTENCHA_CONFIG.tideWeakenDuration);
      h.defDebuffTimer = Math.max(h.defDebuffTimer, LORTENCHA_CONFIG.tideWeakenDuration);
      if (caps.atkMult < 1) {
        applyAllyDamage(eng, ally, h, Math.round(def.stats.baseAtk * 0.95), false, 0);
      }
    }
  }
  eng.vfx.spawnAuraRing(f.x, f.y - 46, 0x8b5cf6, 175);
  sound.playSignature('lortencha', 'skill_e');
}

function executeAllySupportQ(
  eng: StickmanGameEngine,
  ally: LiveAllyRuntimeState<Fighter>,
  lead: Fighter,
  hostiles: Fighter[]
): void {
  const f = ally.fighter;
  const def = CHARACTER_DEFINITIONS[ally.heroId];
  ally.energy = 0;
  ally.skillQCooldown = def.stats.baseCdQ * 1.1;

  if (ally.heroId === 'pilera') {
    f.state = 'pileraObeliskQ';
    f.stateTime = 0;
    f.stateDuration = 0.72;
    const heal = computeScaledSupportHeal(Math.round(lead.maxHp * 0.2), 0, eng.mapPhysics?.getPlayerHealMult() ?? 1);
    if (ally.side === 'player') {
      eng.healFighter(lead, heal);
      lead.slowTimer = 0;
      lead.burnTimer = 0;
      lead.atkDebuffTimer = 0;
      const sh = computeCappedSupportShieldGrant(eng.playerShield, lead.maxHp, Math.round(lead.maxHp * 0.22), 0);
      eng.playerShield = sh.nextShield;
      eng.playerMaxShield = Math.max(eng.playerMaxShield, sh.nextShield);
      eng.vfx.spawnFloatingText(lead.x, lead.y - 128, 'PILERA Q: THANH TẨY & HỘ MỆNH!', 0xfef08a, 18);
    } else {
      lead.hp = Math.min(lead.maxHp, lead.hp + heal);
    }
    eng.vfx.spawnAuraRing(f.x, f.y - 48, 0xfef08a, 240);
    for (const h of hostiles) {
      if (Math.abs(h.x - f.x) <= 260) {
        applyAllyDamage(eng, ally, h, Math.round(def.stats.baseAtk * 1.35), true, (h.x >= f.x ? 1 : -1) * 280);
      }
    }
    sound.playSignature('pilera', 'skill_q');
    return;
  }

  if (ally.heroId === 'mscapetank') {
    f.state = 'mscapetankTransformQ';
    f.stateTime = 0;
    f.stateDuration = 0.78;
    ally.tankModeTimer = MSCAPETANK_CONFIG.tankDurationBase;
    ally.skillECooldown = 0;
    const selfSh = computeCappedSupportShieldGrant(ally.shield, f.maxHp, Math.round(f.maxHp * 0.28), 0);
    ally.shield = selfSh.nextShield;
    if (ally.side === 'player') {
      eng.teamSupportBuffs.guardianLinkTimer = 0.5;
      eng.teamSupportBuffs.guardianRedirectRatio = MSCAPETANK_CONFIG.tankGuardianRedirectRatio;
      eng.teamSupportBuffs.guardianSourceX = f.x;
      eng.teamSupportBuffs.guardianSourceY = f.y;
      eng.vfx.spawnFloatingText(f.x, f.y - 130, 'MS-CAPETANK Q: XE TĂNG PHÁO ĐÀI!', 0xfef08a, 18);
    }
    eng.vfx.spawnAuraRing(f.x, f.y - 46, 0xf59e0b, 220);
    sound.playSignature('mscapetank', 'skill_q');
    return;
  }

  // Lortencha Q: Lantern Inversion
  f.state = 'lortenchaLanternQ';
  f.stateTime = 0;
  f.stateDuration = 0.75;
  if (ally.side === 'player') {
    const eBurst = computeScaledEnergyTransfer(LORTENCHA_CONFIG.lanternBurstEnergyBase, 0);
    eng.energy = Math.min(eng.maxEnergy, eng.energy + eBurst);
    const heal = computeScaledSupportHeal(Math.round(lead.maxHp * 0.12), 0, eng.mapPhysics?.getPlayerHealMult() ?? 1);
    eng.healFighter(lead, heal);
    eng.vfx.spawnFloatingText(lead.x, lead.y - 126, `LORTENCHA Q: +${eBurst} NL & +${heal} HP!`, 0x67e8f9, 17);
  }
  eng.vfx.spawnAuraRing(f.x, f.y - 48, 0x8b5cf6, 250);
  for (const h of hostiles) {
    if (Math.abs(h.x - f.x) <= 320) {
      h.atkDebuffTimer = Math.max(h.atkDebuffTimer, 4.0);
      h.defDebuffTimer = Math.max(h.defDebuffTimer, 4.0);
      if (h.isBoss) h.bossControlSlowTimer = Math.max(h.bossControlSlowTimer ?? 0, 3.0);
      else h.slowTimer = Math.max(h.slowTimer, 3.0);
      applyAllyDamage(eng, ally, h, Math.round(def.stats.baseAtk * 1.45), true, 0);
    }
  }
  sound.playSignature('lortencha', 'skill_q');
}

function executeAllyCarrySkill(
  eng: StickmanGameEngine,
  ally: LiveAllyRuntimeState<Fighter>,
  target: Fighter,
  slot: 'E' | 'Q'
): void {
  const f = ally.fighter;
  const def = CHARACTER_DEFINITIONS[ally.heroId];
  const dir: 1 | -1 = target.x >= f.x ? 1 : -1;
  f.facing = dir;
  f.state = slot === 'Q' ? 'skillQ' : 'skillE';
  f.stateTime = 0;
  f.stateDuration = slot === 'Q' ? 0.65 : 0.45;
  if (slot === 'Q') {
    ally.energy = 0;
    ally.skillQCooldown = def.stats.baseCdQ * 1.1;
  } else {
    ally.skillECooldown = def.stats.baseCdE * 1.05;
    ally.energy = Math.min(100, ally.energy + 15);
  }
  const dmg = Math.round(def.stats.baseAtk * (slot === 'Q' ? 2.15 : 1.35));
  eng.vfx.spawnAuraRing(target.x, target.y - 46, def.palette.slashMid, slot === 'Q' ? 145 : 95);
  applyAllyDamage(eng, ally, target, dmg, slot === 'Q', dir * (slot === 'Q' ? 260 : 140));
  sound.playHit(slot === 'Q');
}

function executeAllyBasic(
  eng: StickmanGameEngine,
  ally: LiveAllyRuntimeState<Fighter>,
  target: Fighter
): void {
  const f = ally.fighter;
  const def = CHARACTER_DEFINITIONS[ally.heroId];
  const dir: 1 | -1 = target.x >= f.x ? 1 : -1;
  f.facing = dir;
  ally.comboStep = (ally.comboStep % 3) + 1;
  ally.comboResetTimer = 1.6;
  const speedBoost = ally.hasteTimer > 0 ? 1.18 : 1;
  ally.attackCooldown = (ally.tankModeTimer > 0 ? 0.85 : 0.48) / speedBoost;
  ally.energy = Math.min(100, ally.energy + 9);

  if (ally.heroId === 'pilera') {
    f.state = ally.comboStep === 3 ? 'pileraCast3' : ally.comboStep === 2 ? 'pileraCast2' : 'pileraCast1';
  } else if (ally.heroId === 'mscapetank') {
    f.state = ally.tankModeTimer > 0 ? 'mscapetankCannon' : ally.comboStep === 3 ? 'mscapetankHit3' : 'mscapetankHit1';
  } else if (ally.heroId === 'lortencha') {
    f.state = ally.comboStep === 3 ? 'lortenchaSwing3' : ally.comboStep === 2 ? 'lortenchaSwing2' : 'lortenchaSwing1';
  } else {
    f.state = ally.comboStep === 3 ? 'attack3' : ally.comboStep === 2 ? 'attack2' : 'attack1';
  }
  f.stateTime = 0;
  f.stateDuration = 0.36;

  const mult = ally.tankModeTimer > 0 ? 1.55 : ally.comboStep === 3 ? 1.18 : 0.88;
  const dmg = Math.max(8, Math.round(def.stats.baseAtk * mult));
  applyAllyDamage(eng, ally, target, dmg, ally.tankModeTimer > 0 || ally.comboStep === 3, dir * 110);

  if (ally.heroId === 'pilera' && ally.comboStep === 3 && ally.side === 'player' && eng.player) {
    const heal = Math.max(8, Math.round(eng.player.maxHp * PILERA_CONFIG.bolt3AllyHealPct));
    eng.healFighter(eng.player, heal);
  }
  if (ally.tankModeTimer > 0) {
    eng.vfx.spawnAuraRing(target.x, target.y - 44, 0xf59e0b, 105);
    sound.playSignature('mscapetank', 'basic');
  } else {
    sound.playHit(false);
  }
}

function applyAllyDamage(
  eng: StickmanGameEngine,
  ally: LiveAllyRuntimeState<Fighter>,
  target: Fighter,
  rawDmg: number,
  heavy: boolean,
  kbX: number
): void {
  if (target.hp <= 0 || target.state === 'death') return;
  if (target.isPlayer) {
    const dmg = eng.absorbPlayerDamageWithShield(Math.max(1, Math.round(rawDmg * 0.72)));
    target.hp = Math.max(0, target.hp - dmg);
    target.flashTimer = 0.1;
    eng.spawnDamageNumber(target.x, target.y - 96, dmg, { kind: 'playerHit', heavy });
    return;
  }
  const dealt = Math.max(1, Math.round(rawDmg * (100 / (100 + target.armor))));
  eng.subtractFighterHp(target, dealt);
  target.flashTimer = 0.1;
  if (kbX !== 0 && !target.isBoss && target.hp > 0) {
    target.vx = kbX;
  }
  eng.spawnDamageNumber(target.x, target.y - 92, dealt, { kind: 'physical', heavy });
  if (target.hp <= 0 && !target.isDummy) {
    eng.handleEnemyKilled(ally.fighter, target, kbX >= 0 ? 1 : -1);
  }
}

export function stepLiveAllyRuntime(eng: StickmanGameEngine, dt: number, draw: boolean): void {
  if (eng.phase !== 'playing' || eng.paused) return;
  if (eng.liveAlly) {
    stepSingleLiveAlly(eng, eng.liveAlly, dt, draw);
  }
  if (eng.opponentLiveAlly) {
    stepSingleLiveAlly(eng, eng.opponentLiveAlly, dt, draw);
  }
}
