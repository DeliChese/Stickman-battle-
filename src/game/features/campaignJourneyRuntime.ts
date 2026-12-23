import { restorePartyLeader } from './soloParty';
import type { StickmanGameEngine } from '../engine';
import type { Fighter } from '../engineTypes';
import { CAMPAIGN_JOURNEY_RULES, type CheckpointMember } from './campaignJourney';
import { getDefaultTraitsForArchetype, type EnemyTraitEntity } from './enemyTraits';

export interface CampaignEnemyCheckpoint {
  key: string;
  cfg: Parameters<StickmanGameEngine['createFighter']>[0];
  hp: number;
  guardHp: number;
  y: number;
  mutantForm?: 'cocoon' | 'predator';
}

function snapshotEnemy(enemy: Fighter): CampaignEnemyCheckpoint {
  return {
    key: enemy.campaignSpawnKey!, hp: enemy.hp, guardHp: enemy.guardHp, y: enemy.y,
    mutantForm: enemy.mutantForm,
    cfg: {
      isPlayer: false, isBoss: enemy.isBoss, isDummy: false, archetype: enemy.archetype,
      stance: enemy.stance, name: enemy.name, x: enemy.x, facing: enemy.facing, scale: enemy.scale,
      maxHp: enemy.maxHp, armor: enemy.armor, magicArmor: enemy.magicArmor,
      maxGuardHp: enemy.maxGuardHp, palette: { ...enemy.palette },
      dodgeChance: enemy.enemyDodgeChance, blockChance: enemy.enemyBlockChance,
      hasDualKatanas: enemy.hasDualKatanas, hasSingleDagger: enemy.hasSingleDagger,
      hasLongsword: enemy.hasLongsword, hasRevolver: enemy.hasRevolver, hasMagicStaff: enemy.hasMagicStaff,
    },
  };
}

type MemberState = Pick<StickmanGameEngine, 'characterId' | 'player' | 'energy' | 'attackCooldown' | 'skillECooldown' | 'skillQCooldown' | 'dodgeCooldown'>;

function snapshotMember(eng: MemberState, maxEnergy: number): CheckpointMember {
  return {
    heroId: eng.characterId, alive: eng.player.hp > 0, hp: eng.player.hp, maxHp: eng.player.maxHp,
    energy: eng.energy, maxEnergy,
    cooldowns: { attack: eng.attackCooldown, e: eng.skillECooldown, q: eng.skillQCooldown, dodge: eng.dodgeCooldown },
  };
}

function captureCheckpoint(eng: StickmanGameEngine, gateId: string | null, x: number): void {
  const checkpoint = eng.campaignJourney.saveCheckpoint({
    // Active member first so retry can restore the controlled slot too.
    x, members: (eng.party?.reserve ? [eng, eng.party.reserve] : [eng]).map(m => snapshotMember(m, eng.maxEnergy)),
    defeatedCount: eng.defeated,
    enemies: eng.enemies.filter((enemy) => enemy.campaignSpawnKey && !enemy.killed && enemy.hp > 0).map(snapshotEnemy),
    triggeredZones: eng.triggerZones.getZones().filter((zone) => zone.triggered).map((zone) => zone.id),
    completedVortexIds: eng.spawnVortex.exportCompletedIds(),
  }, gateId);
  for (const state of [eng, eng.party?.reserve]) {
    if (!state) continue;
    const member = checkpoint.members.find(m => m.heroId === state.characterId)!;
    state.player.hp = member.hp;
    state.energy = member.energy;
  }
}

export function setupCampaignJourney(eng: StickmanGameEngine): void {
  if (eng.mode !== 'campaign' || !eng.activeExpansionMap || eng.coopCombat?.active) return;
  eng.campaignJourney.setup(eng.campaignCustomSeed!, eng.activeExpansionMap.worldWidth, eng.triggerZones.getZones());
  if (eng.campaignJourneyGraphics.parent !== eng.world) eng.world.addChild(eng.campaignJourneyGraphics);
  captureCheckpoint(eng, null, eng.player.x);
}

export function enforceCampaignGateBounds(eng: StickmanGameEngine): void {
  if (!eng.campaignJourney?.active || eng.campaignCheckpointRestoring) return;
  for (let index = -1; index < eng.enemies.length; index++) {
    const fighter = index < 0 ? eng.player : eng.enemies[index];
    if (!fighter) continue;
    const x = eng.campaignJourney.constrainX(fighter.x);
    if (x !== fighter.x) {
      fighter.vx = 0;
      fighter.x = x;
    }
  }
}

export function updateCampaignJourney(eng: StickmanGameEngine): void {
  if (!eng.campaignJourney?.active || eng.phase !== 'playing' || eng.paused || eng.player.hp <= 0
    || eng.campaignCheckpointRestoring) return;
  enforceCampaignGateBounds(eng);
  const key = eng.campaignJourney.collectKey(eng.player.x, eng.player.y, (x) => eng.aodawaFloorY(x));
  if (key) eng.pushEvent('wave', `ĐÃ NHẶT CHÌA CỔNG ${key.number}`);
  const gate = eng.campaignJourney.openNearbyGate(eng.player.x);
  if (gate) {
    captureCheckpoint(eng, gate.id, gate.x + 80);
    eng.pushEvent('wave', `CỔNG ${gate.number} ĐÃ MỞ · ĐÃ LƯU CHECKPOINT`);
    eng.emitHud(true);
  }
}

/** Synchronous rebuild: no simulation tick or old projectile runs during restoration. */
export function restoreCampaignCheckpoint(eng: StickmanGameEngine): boolean {
  const resume = eng.campaignJourney.exportResume();
  if (!resume || eng.mode !== 'campaign' || !eng.activeExpansionMap || eng.coopCombat?.active) return false;
  eng.campaignCheckpointRestoring = true;
  eng.paused = true;
  try {
    eng.resetRun();
    eng.campaignJourney.restore(resume);
    eng.spawnVortex.restoreCompletedIds(resume.checkpoint.completedVortexIds ?? []);
    const checkpoint = resume.checkpoint;
    eng.triggerZones.restoreTriggeredZones(checkpoint.triggeredZones);
    for (const saved of checkpoint.enemies) {
      // Create from final stats; spawnEnemy would apply PvE scaling a second time.
      const enemy = eng.createFighter(saved.cfg);
      enemy.campaignSpawnKey = saved.key;
      enemy.hp = saved.hp;
      enemy.guardHp = saved.guardHp;
      enemy.y = saved.y;
      if (saved.mutantForm) enemy.mutantForm = saved.mutantForm;
      eng.enemies.push(enemy);
      eng.triggerZones.registerEntity({ view: enemy.renderer.container });
      eng.enemyTraits.attachTraits(enemy as unknown as EnemyTraitEntity,
        getDefaultTraitsForArchetype(enemy.archetype, enemy.isBoss, eng.activeExpansionMode));
    }
    for (const enemy of eng.enemies) {
      const key = enemy.campaignSpawnKey;
      const marker = key?.lastIndexOf('/summon/') ?? -1;
      if (key && marker >= 0) {
        const parent = eng.enemies.find((candidate) => candidate.campaignSpawnKey === key.slice(0, marker));
        if (parent) eng.enemyTraits.restoreSummonedMinion(parent.id, enemy.id);
      }
    }
    restorePartyLeader(eng, checkpoint.members[0].heroId);
    for (const state of [eng, eng.party?.reserve]) {
      if (!state) continue;
      const member = checkpoint.members.find(m => m.heroId === state.characterId)!;
      state.player.hp = member.alive ? member.hp : 0;
      state.player.state = member.alive ? 'idle' : 'death';
      state.player.x = checkpoint.x;
      state.player.y = eng.aodawaFloorY(checkpoint.x);
      state.player.vx = state.player.vy = 0;
      state.player.invincibleTimer = member.alive && state === eng ? CAMPAIGN_JOURNEY_RULES.restoreProtectionSeconds : 0;
      state.player.freezeTimer = 0;
      state.player.frostStacks = 0;
      state.player.frostStackDecayTimer = 0;
      state.player.freezeImmuneTimer = 0;
      state.energy = member.energy;
      state.attackCooldown = member.cooldowns.attack;
      state.skillECooldown = member.cooldowns.e;
      state.skillQCooldown = member.cooldowns.q;
      state.dodgeCooldown = member.cooldowns.dodge;
    }
    eng.defeated = checkpoint.defeatedCount;
    eng.entryPortal?.clear();
    eng.camX = checkpoint.x;
    eng.wideMapCamera.activate(eng.activeExpansionMap, checkpoint.x, eng.app?.screen.width ?? 1280);
    eng.phase = eng.player.hp > 0 ? 'playing' : 'gameover';
    eng.paused = false;
    eng.pushEvent('wave', checkpoint.gateId ? 'ĐÃ TRỞ LẠI CHECKPOINT' : 'THỬ LẠI CÙNG SEED');
    eng.syncBgmScene();
    eng.emitHud(true);
    return true;
  } finally {
    eng.campaignCheckpointRestoring = false;
  }
}

export function renderCampaignJourney(eng: StickmanGameEngine): void {
  if (!eng.campaignJourney.active) return;
  const graphics = eng.campaignJourneyGraphics;
  graphics.clear();
  if (!eng.campaignJourney.active || eng.phase === 'lobby') return;
  for (const gate of eng.campaignJourney.gates) {
    const y = eng.aodawaFloorY(gate.x);
    const color = gate.state === 'open' ? 0x4ade80 : 0xf6c453;
    const alpha = gate.state === 'open' ? 0.3 : 0.9;
    graphics.rect(gate.x - 16, y - 205, 32, 205).fill({ color: 0x111827, alpha: 0.85 });
    graphics.moveTo(gate.x - 20, y).lineTo(gate.x - 20, y - 210).lineTo(gate.x + 20, y - 210)
      .lineTo(gate.x + 20, y).stroke({ width: 4, color, alpha });
    if (gate.state !== 'open') {
      graphics.rect(gate.x - 14, y - 150, 28, 32).fill({ color, alpha: 0.9 });
      graphics.circle(gate.x, y - 139, 4).fill(0x111827);
      graphics.rect(gate.x - 2, y - 139, 4, 12).fill(0x111827);
    }
    if (gate.state === 'dropped') drawKey(graphics, gate.keyX, eng.aodawaFloorY(gate.keyX) - 28);
    if (gate.state === 'held') {
      const holder = eng.enemies.find((enemy) => enemy.campaignSpawnKey === gate.keeperKey && !enemy.killed);
      if (holder) drawKey(graphics, holder.x, holder.y - 135);
    }
  }
}

function drawKey(graphics: StickmanGameEngine['campaignJourneyGraphics'], x: number, y: number): void {
  graphics.circle(x, y, 10).stroke({ color: 0xf6c453, width: 4 });
  graphics.moveTo(x + 9, y).lineTo(x + 31, y).lineTo(x + 31, y + 9)
    .moveTo(x + 23, y).lineTo(x + 23, y + 7).stroke({ color: 0xf6c453, width: 4 });
}
