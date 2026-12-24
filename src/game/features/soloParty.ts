import type { StickmanGameEngine as Engine } from '../engine';
import type { CharacterId } from '../types';
import { CHARACTER_DEFINITIONS } from '../classes';
import { sound } from '../audio';
import { SonLamController } from '../heroes/sonLam';
import { CombatFeelController } from './combatFeel';
import { computeHeroStatsWithLoadout } from './gearEngine';
import { getHeroLevel } from './heroProgression';
import { isHeroOwned } from './heroTierSystem';
import {
  type SoloPartyPresetSlot,
  PARTY_PRESET_COUNT,
  createDefaultPartyPresets,
} from './partyPresets';
import { runStepHeroControllersPhase } from './stepHeroControllersPhase';
import type { StepPhaseContext } from './stepTimeAndWorldPhase';
import { syncLiveAllyWithSoloReserve } from './liveAllyAi';

export const SWITCH_SECONDS = 2;

// Singletons named after a hero remain unique because duplicate IDs are forbidden.
// These are the shared engine fields which must follow the owner instead.
function slot(eng: Engine) {
  const { characterId, player, stats, energy, attackCooldown, attackMaxCooldown,
    skillECooldown, skillQCooldown, dodgeCooldown, playerShield, playerMaxShield,
    passiveHpRegenAcc, tacticDodgeUsed, sonLam, combatFeel } = eng;
  return { characterId, player, stats, energy, attackCooldown, attackMaxCooldown,
    skillECooldown, skillQCooldown, dodgeCooldown, playerShield, playerMaxShield,
    passiveHpRegenAcc, tacticDodgeUsed, sonLam, combatFeel };
}

type Slot = ReturnType<typeof slot>;

export class SoloParty {
  preset: CharacterId | null = null;
  presets: SoloPartyPresetSlot[] = createDefaultPartyPresets('kazetsu', null);
  activePresetIndex = 0;
  leader: CharacterId | null = null;
  reserve: Slot | null = null;
  cooldown = 0;
  updatingReserve = false;
  hasSwitched = false;
}

export function partyAllowed(eng: Engine): boolean {
  return eng.mode !== 'pvp_local' && eng.mode !== 'duel' && !eng.pvpSync?.active &&
    !eng.duelSession && !eng.coopCombat?.active && !eng.coopBypassUnlock && !eng.coopAlly;
}

function validReserve(eng: Engine, id: CharacterId): boolean {
  const def = CHARACTER_DEFINITIONS[id];
  return id !== eng.characterId && !!def?.playable && isHeroOwned(id, eng.heroLevels, eng.heroCopies, def.tier);
}

function isOwnedHero(eng: Engine, id: CharacterId): boolean {
  const def = CHARACTER_DEFINITIONS[id];
  return !!def?.playable && isHeroOwned(id, eng.heroLevels, eng.heroCopies, def.tier);
}

function syncActivePresetSlot(eng: Engine): void {
  const idx = Math.max(0, Math.min(PARTY_PRESET_COUNT - 1, eng.party.activePresetIndex));
  const cur = eng.party.presets[idx];
  const nextLeader = eng.characterId;
  const nextReserve = eng.party.preset && eng.party.preset !== nextLeader ? eng.party.preset : null;
  eng.party.presets = eng.party.presets.map((slot, i) =>
    i === idx ? { ...slot, name: cur?.name ?? `Đội Hình ${idx + 1}`, leader: nextLeader, reserve: nextReserve } : slot
  );
}

export function setPartyReserve(eng: Engine, id: CharacterId | null): void {
  if (eng.phase !== 'lobby' || eng.coopCombat?.active || (id !== null && !validReserve(eng, id))) return;
  eng.party.preset = id;
  syncActivePresetSlot(eng);
  eng.persistSave();
  eng.emitHud(true);
}

export function selectPartyPreset(eng: Engine, index: number): void {
  if (eng.phase !== 'lobby' || eng.coopCombat?.active) return;
  if (!Number.isInteger(index) || index < 0 || index >= PARTY_PRESET_COUNT) return;
  const target = eng.party.presets[index];
  if (!target) return;
  eng.party.activePresetIndex = index;
  const safeLeader = isOwnedHero(eng, target.leader) ? target.leader : eng.characterId;
  const safeReserve =
    target.reserve && target.reserve !== safeLeader && isOwnedHero(eng, target.reserve)
      ? target.reserve
      : null;
  eng.party.preset = safeReserve;
  if (safeLeader !== eng.characterId) {
    eng.selectCharacter(safeLeader);
  }
  syncActivePresetSlot(eng);
  eng.persistSave();
  eng.emitHud(true);
}

export function updatePartyPreset(
  eng: Engine,
  index: number,
  patch: Partial<SoloPartyPresetSlot> & { swap?: boolean }
): void {
  if (eng.phase !== 'lobby' || eng.coopCombat?.active) return;
  if (!Number.isInteger(index) || index < 0 || index >= PARTY_PRESET_COUNT) return;
  const current = eng.party.presets[index];
  if (!current) return;

  let nextLeader = current.leader;
  let nextReserve = current.reserve;
  let nextName = current.name;

  if (typeof patch.name === 'string') {
    const trimmed = patch.name.trim().slice(0, 24);
    nextName = trimmed || `Đội Hình ${index + 1}`;
  }

  if (patch.swap) {
    if (current.reserve && isOwnedHero(eng, current.reserve)) {
      nextLeader = current.reserve;
      nextReserve = current.leader;
    }
  } else {
    if (patch.leader !== undefined && isOwnedHero(eng, patch.leader)) {
      if (patch.leader === nextReserve) {
        nextReserve = nextLeader;
      }
      nextLeader = patch.leader;
    }
    if (patch.reserve !== undefined) {
      if (patch.reserve === null) {
        nextReserve = null;
      } else if (isOwnedHero(eng, patch.reserve) && patch.reserve !== nextLeader) {
        nextReserve = patch.reserve;
      }
    }
  }

  if (nextReserve === nextLeader) nextReserve = null;
  const updated: SoloPartyPresetSlot = { name: nextName, leader: nextLeader, reserve: nextReserve };
  eng.party.presets = eng.party.presets.map((slot, i) => (i === index ? updated : slot));

  if (index === eng.party.activePresetIndex) {
    eng.party.preset = updated.reserve;
    if (updated.leader !== eng.characterId) {
      eng.selectCharacter(updated.leader);
    }
  }

  eng.persistSave();
  eng.emitHud(true);
}

export function clearSoloParty(eng: Engine): void {
  const team = eng.party;
  eng.liveAlly = null;
  if (!team?.leader) return;
  if (team.reserve?.characterId === team.leader) Object.assign(eng, team.reserve);
  team.reserve = team.leader = null;
  team.cooldown = 0;
  team.hasSwitched = false;
}

export function setupSoloParty(eng: Engine, spawn: () => void): void {
  const team = eng.party;
  if (!team?.preset || !partyAllowed(eng) || !validReserve(eng, team.preset)) return;
  const lead = slot(eng);
  const id = team.preset;
  team.leader = lead.characterId;
  try {
    eng.characterId = id;
    eng.stats = computeHeroStatsWithLoadout(id, eng.getHeroLoadout(id), getHeroLevel(id, eng.heroLevels), eng.getHeroCircuit(id));
    eng.energy = id === 'chind' ? 80 : eng.maxEnergy;
    eng.sonLam = new SonLamController();
    eng.combatFeel = new CombatFeelController();
    spawn();
    eng.player.x = lead.player.x - lead.player.facing * 92;
    eng.player.renderer.container.visible = eng.mode !== 'training';
    team.reserve = slot(eng);
    eng.matchSummary.trackParty(lead.player.name, eng.player.name);
  } finally {
    Object.assign(eng, lead);
  }
  syncLiveAllyWithSoloReserve(eng);
}

// Run only the owner's skill simulation. World time, input, AI, passive gains and
// fighter physics are stepped once, by the visible player, outside this scope.
export function withReserve(eng: Engine, update: () => void): void {
  const other = eng.party?.reserve;
  if (!other || eng.party.updatingReserve || !partyAllowed(eng)) return;
  const active = slot(eng);
  eng.party.updatingReserve = true;
  try {
    Object.assign(eng, other);
    update();
  } finally {
    Object.assign(other, slot(eng));
    Object.assign(eng, active);
    eng.party.updatingReserve = false;
  }
}

function exchange(eng: Engine): void {
  const previous = slot(eng);
  const from = previous.player;
  from.legendaryCast = undefined;
  from.bufferedAttack = false;
  previous.combatFeel.clearBuffer();
  if (from.joints) {
    eng.vfx.spawnAfterimage(from.joints, from.palette.outline, from.scale);
  }
  Object.assign(eng, eng.party.reserve);
  eng.party.reserve = previous;
  const to = eng.player;
  to.renderer.container.visible = true;
  // Keep Live Ally visible on battlefield in real combat modes; keep benched in Training mode for deterministic DPS/swap tests.
  from.renderer.container.visible = eng.mode !== 'training' && from.hp > 0;
  to.state = eng.isAirborne(to) ? 'fall' : 'idle';
  to.stateTime = 0;
  to.flashTimer = Math.max(to.flashTimer, 0.08);
  eng.party.hasSwitched = true;
  eng.party.cooldown = SWITCH_SECONDS;
  syncLiveAllyWithSoloReserve(eng);
}

function announce(eng: Engine, isRescue = false): void {
  const to = eng.player;
  const name = CHARACTER_DEFINITIONS[eng.characterId].name;
  if (isRescue) {
    eng.vfx.spawnAuraRing(to.x, to.y - 44, 0xfacc15, 68);
    for (let i = 0; i < 4; i++) eng.vfx.spawnEmber(to.x + (i - 1.5) * 14, to.y - 44, 0xfacc15);
    eng.vfx.spawnFloatingText(to.x, to.y - 116, 'TIẾP ỨNG!', 0xfacc15, 18);
  } else {
    eng.vfx.spawnAuraRing(to.x, to.y - 44, to.palette.outline, 58);
    eng.vfx.spawnAuraRing(to.x, to.y - 44, to.palette.slashCore, 34);
    for (let i = 0; i < 4; i++) eng.vfx.spawnEmber(to.x + (i - 1.5) * 12, to.y - 44, to.palette.slashMid);
    eng.vfx.spawnFloatingText(to.x, to.y - 112, name, to.palette.slashCore, 15);
  }
  sound.playDash(false);
  eng.pushEvent('wave', name);
  eng.emitHud(true);
}

function channeling(eng: Engine): boolean {
  switch (eng.characterId) {
    case 'gnyx': return eng.gnyx.holdingE;
    case 'tfuneon': return eng.tfuneon.holdingE || eng.tfuneon.isFortifying();
    case 'juraen': return eng.juraen.aimingE || eng.juraen.aimingQ;
    case 'huyiyang': return eng.huyiyang.chargeStanceActive;
    case 'mujinkafu': return eng.mujinkafu.drawingQ;
    case 'zhiming': return eng.zhiming.drawingQ;
    case 'chind': return !!eng.chindBlossomDash || eng.chindAimTimer > 0;
    case 'ronin': return eng.roninAimingQTimer > 0;
    case 'chronos': return eng.chronos.isTimeStopped();
    case 'takayo': return eng.takayo.isRobotActive();
    case 'kohano': return eng.kohano.eActiveTimer > 0;
    default: return false;
  }
}

export function switchPartyHero(eng: Engine, index: 1 | 2): boolean {
  const team = eng.party;
  if (!team?.reserve || !partyAllowed(eng) || team.updatingReserve || team.cooldown > 0 ||
      (team.leader === team.reserve.characterId ? 1 : 2) !== index ||
      eng.phase !== 'playing' || eng.paused || eng.campaignCheckpointRestoring ||
      (eng.mode === 'expedition' && eng.expedition.screen !== 'combat') ||
      eng.hitstopTimer > 0 || eng.entryPortal?.isWalkLocked() || eng.styleFinisher.finisher.active ||
      eng.campaignVictory || eng.expansionVictory || eng.eliteVictory || team.reserve.player.hp <= 0 || eng.player.hp <= 0 ||
      eng.player.currentAttack || eng.isPlayerActionLocked(eng.player) ||
      !['idle', 'run', 'walk', 'jump', 'fall'].includes(eng.player.state) ||
      eng.combatFeel.guardHoldTimer > 0 || channeling(eng)) return false;
  exchange(eng);
  announce(eng, false);
  return true;
}

export function rescueParty(eng: Engine): boolean {
  const team = eng.party;
  if (!team?.reserve || !partyAllowed(eng) || team.updatingReserve || eng.player.hp > 0 ||
      eng.phase !== 'playing' || team.reserve.player.hp <= 0) return false;
  eng.player.hp = 0;
  eng.player.state = 'death';
  eng.player.currentAttack = null;
  const fell = eng.terrain.isVoidFloatingMode() && eng.player.y >= eng.terrain.voidRocks.fallDeathY;
  exchange(eng);
  if (fell) {
    eng.snapFighterToVoidRockIfNeeded(eng.player);
    eng.player.vx = eng.player.vy = 0;
  }
  announce(eng, true);
  return true;
}

export function restorePartyLeader(eng: Engine, activeId: string): void {
  if (eng.party?.reserve?.characterId === activeId) exchange(eng);
}

export function stepReserve(eng: Engine, ctx: StepPhaseContext): void {
  if (!eng.party?.reserve || eng.phase !== 'playing' || eng.paused || !partyAllowed(eng)) return;
  const dt = ctx.dt;
  eng.party.cooldown = Math.max(0, eng.party.cooldown - dt);
  withReserve(eng, () => {
    if (eng.player.legendaryCooldown) eng.player.legendaryCooldown = Math.max(0, eng.player.legendaryCooldown - dt);
    if (eng.player.ruanguangFCooldown) eng.player.ruanguangFCooldown = Math.max(0, eng.player.ruanguangFCooldown - dt);
    if (eng.player.onuReloadTimer) {
      eng.player.onuReloadTimer = Math.max(0, eng.player.onuReloadTimer - dt);
      if (eng.player.onuReloadTimer <= 0) eng.player.onuAmmo = 15;
    }
    eng.attackCooldown = Math.max(0, eng.attackCooldown - dt);
    eng.skillECooldown = Math.max(0, eng.skillECooldown - dt);
    eng.skillQCooldown = Math.max(0, eng.skillQCooldown - dt);
    eng.dodgeCooldown = Math.max(0, eng.dodgeCooldown - dt);
    eng.combatFeel.update(ctx.rawDt, dt);
    eng.player.invincibleTimer = Math.max(0, eng.player.invincibleTimer - dt);
    const dead = eng.player.hp <= 0;
    if (eng.party.hasSwitched) runStepHeroControllersPhase(eng, ctx);
    if (dead) eng.player.hp = 0;
  });
}

export function creditStatusKill(eng: Engine, target: Engine['player'], owner?: CharacterId): void {
  const credit = () => eng.handleEnemyKilled(eng.player, target, target.facing);
  if (owner && owner === eng.party?.reserve?.characterId) withReserve(eng, credit);
  else credit();
}

export function partyHud(eng: Engine) {
  const team = eng.party;
  const other = team?.reserve;
  if (!other || !partyAllowed(eng)) return null;
  return {
    activeSlot: team.leader === eng.characterId ? 1 : 2,
    reserve: other.characterId, hp: other.player.hp, maxHp: other.player.maxHp,
    energy: other.energy, cooldown: team.cooldown,
  };
}
