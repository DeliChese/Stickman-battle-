import type { StickmanGameEngine } from '../engine';
import { EnemyArchetype, CharacterId, FighterPalette, Vec2 } from '../types';
import { Fighter, ARENA_CENTER_X, MIN_AIR_Y } from '../engineTypes';
import { FighterRenderer } from '../fighterRenderer';
import { createNeutralPose, computeSkeleton } from '../rig';
import { clampWideMapEntityX } from './wideMapCamera';
import { isPveEnemy, PVE_BALANCE, getMapEnemyPowerMult } from './pveBalance';
import { HARDCORE_RULES } from '../../config/balanceRules';
import { BESTIARY_CATALOG } from './bestiaryCatalog';
import { scaleCoopEnemyStats } from './coopCombatSync';
import { isFlyingArchetype } from './flyingEnemyAi';
import { type EnemyTraitEntity, getDefaultTraitsForArchetype } from './enemyTraits';
import { spawnWaveEnemies } from './waveSpawner';
import { generateBossLoadout } from './gearEngine';

export function spawnRt_createFighter(eng: StickmanGameEngine, cfg: { isPlayer: boolean; isBoss: boolean; isDummy: boolean; archetype?: EnemyArchetype; stance: CharacterId; hasDualKatanas: boolean; hasSingleDagger: boolean; hasLongsword: boolean; hasRevolver: boolean; hasMagicStaff: boolean; name: string; x: number; facing: 1 | -1; scale: number; maxHp: number; armor: number; magicArmor: number; maxGuardHp: number; palette: FighterPalette; dodgeChance: number; blockChance: number; }) : Fighter {

  const renderer = new FighterRenderer();
  eng.fighterLayer.addChild(renderer.container);
  const pose = createNeutralPose();
  const joints = computeSkeleton(cfg.x, eng.arena.groundY, cfg.facing, pose, cfg.scale, {
    hasDualKatanas: cfg.hasDualKatanas,
    hasSingleDagger: cfg.hasSingleDagger,
    hasLongsword: cfg.hasLongsword,
    hasSingleKatana: cfg.stance === 'kazetsu',
    bladeLengthMult: cfg.isPlayer ? eng.stats.bladeLengthMult : 0.92,
    bladeCurvature: cfg.isPlayer ? eng.stats.bladeCurvature : 6,
  });

  // Flowing cloth chain: winter scarf (Alkone), poncho (Denrai), black cloak (ChinD), arcane mage cape (Aether), puppeteer ribbon (G-Nyx)!
  const scarfNodes: Vec2[] = [];
  if (
    cfg.stance === 'alkone' ||
    cfg.stance === 'denrai' ||
    cfg.stance === 'chind' ||
    cfg.stance === 'aether' ||
    cfg.stance === 'gnyx' ||
    cfg.stance === 'juraen' ||
    cfg.stance === 'oceanor' ||
    cfg.stance === 'huyiyang'
  ) {
    const nodeCount =
      cfg.stance === 'denrai' || cfg.stance === 'juraen'
        ? 5
        : cfg.stance === 'chind' || cfg.stance === 'aether' || cfg.stance === 'gnyx'
        ? 6
        : 7;
    for (let i = 0; i < nodeCount; i++) {
      scarfNodes.push({ x: joints.neck.x - cfg.facing * i * 7, y: joints.neck.y + i * 6 });
    }
  }

  return {
    id: eng.nextId++,
    isPlayer: cfg.isPlayer,
    isBoss: cfg.isBoss,
    isDummy: cfg.isDummy,
    archetype: cfg.archetype ?? 'striker',
    specialCooldown: 1.8 + Math.random() * 1.4,
    phase2Announced: false,
    landSquash: 0,
    stance: cfg.stance,
    hasDualKatanas: cfg.hasDualKatanas,
    hasSingleDagger: cfg.hasSingleDagger,
    hasLongsword: cfg.hasLongsword,
    hasRevolver: cfg.hasRevolver,
    hasMagicStaff: cfg.hasMagicStaff,
    name: cfg.name,
    x: cfg.x,
    y: eng.arena.groundY,
    vx: 0,
    vy: 0,
    facing: cfg.facing,
    dodgeDir: 1,
    scale: cfg.scale,
    hp: cfg.maxHp,
    maxHp: cfg.maxHp,
    armor: cfg.armor,
    magicArmor: cfg.magicArmor,
    guardHp: cfg.maxGuardHp,
    maxGuardHp: cfg.maxGuardHp,
    guardRegenDelay: 0,
    blockCooldown: 0,
    staggerTimer: 0,
    stunTimer: 0,
    impaleTimer: 0,
    slowTimer: 0,
    attackSlowTimer: 0,
    electrifiedTimer: 0,
    atkDebuffTimer: 0,
    defDebuffTimer: 0,
    physVulnTimer: 0,
    combatWeakenTimer: 0,
    burnTimer: 0,
    burnTickAcc: 0,
    burnDps: 0,
    shockTimer: 0,
    shockTickAcc: 0,
    shockDps: 0,
    poisonTimer: 0,
    poisonTickAcc: 0,
    poisonTickCount: 0,
    thrownHitIds: new Set(),
    state: 'idle',
    stateTime: 0,
    stateDuration: 0,
    animClock: Math.random() * 5,
    pose,
    joints,
    palette: cfg.palette,
    renderer,
    currentAttack: null,
    attackSpeedScale: 1,
    hitTargets: new Set(),
    slashSpawned: false,
    plungeImpacted: false,
    roninSwordsSummoned: false,
    roninSlamTriggered: false,
    alkoneDaggerThrown: false,
    denraiShotFired: false,
    denraiCoinTossed: false,
    denraiHighNoonShotsFired: 0,
    aetherPouchThrown: false,
    aetherStaffSlammed: false,
    bufferedAttack: false,
    airComboUsed: false,
    airSkillUsed: false,
    invincibleTimer: 0,
    flashTimer: 0,
    afterimageTimer: 0,
    bladeTrailR: [],
    bladeTrailL: [],
    scarfNodes,
    aiCooldown: 0.28 + Math.random() * 0.24,
    aiStrafeDir: Math.random() < 0.5 ? 1 : -1,
    aiStrafeTimer: 0.6 + Math.random() * 0.9,
    telegraphTimer: 0,
    telegraphMax: 0.4,
    telegraphKind: 'parryable',
    comboFollowupLeft: 0,
    pendingEnemyAttack: null,
    enemyDodgeCooldown: 0.9 + Math.random() * 0.8,
    enemyDodgeChance: cfg.dodgeChance,
    enemyBlockChance: cfg.blockChance,
    consecutiveHitsTaken: 0,
    deathFadeTimer: 0,
    perfectDodgedThisAttack: false,
    killed: false,
    aiAnimTimer: 0,
    dropThroughTimer: 0,
    aiJumpCooldown: 0,
  };
}

export function spawnRt_spawnEnemy(eng: StickmanGameEngine, name: string, x: number, palette: FighterPalette, maxHp: number, scale: number, isBoss: boolean, dodgeChance: number, blockChance: number, maxGuardHp: number, isDummy = false, archetype: EnemyArchetype = 'striker', armorOverride?: number, magicArmorOverride?: number) : void {

  const arenaX = eng.activeExpansionMap
    ? clampWideMapEntityX(x, eng.activeExpansionMap.worldWidth)
    : Math.max(eng.arena.arenaLeft + 90, Math.min(eng.arena.arenaRight - 90, x));
  const clampedX = eng.campaignJourney?.active ? eng.campaignJourney.constrainX(arenaX, 90) : arenaX;
  const hasCustomWeaponVisual =
    archetype === 'berserker' ||
    archetype === 'cryomancer' ||
    archetype === 'chrono_warden' ||
    archetype === 'necro_summoner' ||
    archetype === 'sky_stalker' ||
    archetype === 'slag_guard' ||
    archetype === 'void_archer' ||
    archetype === 'armor_breaker' ||
    archetype === 'pressure_sniper' ||
    archetype === 'frost_hunter' ||
    archetype === 'trap_setter' ||
    archetype === 'mutant_cocoon' ||
    archetype === 'void_lancer' ||
    archetype === 'aegis_tactician' ||
    archetype === 'mirage_weaver' ||
    archetype === 'rift_stalker' ||
    archetype === 'boss_daritod' ||
    archetype === 'boss_ignis' ||
    archetype === 'boss_vexa';
  const isRealPveEnemy = isPveEnemy({ isPlayer: false, isDummy, archetype });
  const newEnemyStats = (
    archetype === 'void_archer' ||
    archetype === 'slag_guard' ||
    archetype === 'armor_breaker' ||
    archetype === 'pressure_sniper' ||
    archetype === 'frost_hunter' ||
    archetype === 'trap_setter' ||
    archetype === 'mutant_cocoon' ||
    archetype === 'void_lancer' ||
    archetype === 'aegis_tactician' ||
    archetype === 'mirage_weaver' ||
    archetype === 'rift_stalker' ||
    archetype === 'boss_daritod'
  ) ? BESTIARY_CATALOG[archetype].baseStats : undefined;
  const hcMult = eng.isClassicHardcoreActive() && isRealPveEnemy ? HARDCORE_RULES.enemyStatMultiplier : 1;
  const baseArmor =
    armorOverride ?? newEnemyStats?.armor ??
    (isBoss
      ? 18
      : isDummy
      ? 10
      : archetype === 'shield'
      ? 24
      : archetype === 'chrono_warden'
      ? 18
      : archetype === 'berserker'
      ? 16
      : archetype === 'sky_stalker'
      ? 9
      : archetype === 'assassin'
      ? 5
      : 8);
  const baseMagicArmor =
    magicArmorOverride ?? newEnemyStats?.magicArmor ??
    (isBoss
      ? 22
      : isDummy
      ? 15
      : archetype === 'necro_summoner'
      ? 28
      : archetype === 'cryomancer'
      ? 26
      : archetype === 'chrono_warden'
      ? 24
      : archetype === 'ranger'
      ? 22
      : archetype === 'sky_stalker'
      ? 18
      : 10);
  const mapMult = isRealPveEnemy ? getMapEnemyPowerMult(eng.activeExpansionMap?.id ?? eng.arenaTheme) : 1;
  const enemy = eng.createFighter({
    isPlayer: false,
    isBoss,
    isDummy,
    archetype,
    stance: 'ronin',
    hasDualKatanas:
      !hasCustomWeaponVisual &&
      (archetype === 'boss_kurogane' ||
        archetype === 'boss_raiden' ||
        archetype === 'boss_eclipse' ||
        archetype === 'assassin'),
    hasSingleDagger: false,
    hasLongsword: !hasCustomWeaponVisual && (archetype === 'shield' || archetype === 'striker'),
    hasRevolver: false,
    hasMagicStaff: archetype === 'ranger' || archetype === 'boss_vexa',
    name,
    x: clampedX,
    facing: clampedX > (eng.player?.x ?? ARENA_CENTER_X) ? -1 : 1,
    scale,
    maxHp: isRealPveEnemy
      ? (eng.coopCombat?.isHostActive()
          ? scaleCoopEnemyStats(
              Math.max(1, Math.round(maxHp * PVE_BALANCE.hp * hcMult * mapMult * (isBoss ? PVE_BALANCE.bossOverallPowerMult : 1))),
              isBoss
            )
          : Math.max(1, Math.round(maxHp * PVE_BALANCE.hp * hcMult * mapMult * (isBoss ? PVE_BALANCE.bossOverallPowerMult : 1))))
      : maxHp,
    armor: Math.round(baseArmor * hcMult * mapMult * (isBoss && isRealPveEnemy ? PVE_BALANCE.bossOverallPowerMult : 1)),
    magicArmor: Math.round(baseMagicArmor * hcMult * mapMult * (isBoss && isRealPveEnemy ? PVE_BALANCE.bossOverallPowerMult : 1)),
    maxGuardHp: isRealPveEnemy
      ? Math.max(1, Math.round((archetype === 'boss_daritod' ? Math.max(maxGuardHp, 460) : maxGuardHp) * mapMult))
      : maxGuardHp,
    palette,
    dodgeChance: isRealPveEnemy ? Math.min(1, dodgeChance + PVE_BALANCE.dodgeBonus) : dodgeChance,
    blockChance: archetype === 'boss_daritod' ? Math.max(blockChance, 0.58) : blockChance,
  });
  if (isFlyingArchetype(archetype)) {
    enemy.y = Math.max(MIN_AIR_Y + 68, (eng.player?.y ?? eng.arena.groundY) - 148);
    enemy.flyPhase = 'chase';
    enemy.flyCooldown = 1.1 + Math.random() * 0.6;
    enemy.flyFlankSide = enemy.x >= (eng.player?.x ?? ARENA_CENTER_X) ? 1 : -1;
  } else if (eng.terrain.isVoidFloatingMode()) {
    const rockSpawn = eng.terrain.voidRocks.getSpawnSurfaceNear(clampedX);
    if (rockSpawn) {
      enemy.x = rockSpawn.x;
      enemy.y = rockSpawn.y;
    }
  }
  if (archetype === 'mutant_cocoon') {
    enemy.mutantForm = 'cocoon';
  }
  eng.enemies.push(enemy);
  if (
    hcMult > 1 &&
    eng.mode === 'campaign' &&
    !isDummy &&
    (isBoss ||
      archetype === 'berserker' ||
      archetype === 'cryomancer' ||
      archetype === 'chrono_warden' ||
      archetype === 'necro_summoner' ||
      archetype === 'sky_stalker' ||
      archetype === 'void_lancer' ||
      archetype === 'aegis_tactician' ||
      archetype === 'mirage_weaver' ||
      archetype === 'rift_stalker')
  ) {
    eng.enemyTraits.attachTraits(enemy as unknown as EnemyTraitEntity, ['HARDCORE_SKILL_LOCK']);
  }
  eng.vfx.spawnAuraRing(enemy.x, enemy.y - 4, palette.outline, isBoss ? 140 : 88);
  if (!isDummy && eng.phase === 'playing') {
    eng.recordBestiaryEncounter(archetype);
  }
}

export function spawnRt_spawnModeWave(eng: StickmanGameEngine, waveNum: number) : void {

  spawnWaveEnemies({
    mode: eng.mode,
    waveNum,
    playerX: eng.player.x,
    hazards: eng.hazards,
    spawnEnemy: eng.spawnEnemy.bind(eng),
    setArenaTheme: (theme) => {
      eng.arenaTheme = theme;
      eng.arena.setTheme(theme);
      eng.configureBattleArenaGeometry(theme, eng.mode === 'survival' || eng.mode === 'boss_rush');
    },
    pushWaveEvent: (label) => eng.pushEvent('wave', label),
    onEnemySpawned: (archetype, isBoss) => {
      const spawned = eng.enemies[eng.enemies.length - 1];
      if (!spawned || spawned.isDummy) return;
      eng.enemyTraits.attachTraits(
        spawned as unknown as EnemyTraitEntity,
        getDefaultTraitsForArchetype(archetype, isBoss, eng.activeExpansionMap ? eng.activeExpansionMode : eng.runDifficulty)
      );
    },
  });
  eng.refreshOpeningShield();
  const spawnedBoss = eng.enemies.find((e) => e.isBoss && e.state !== 'death');
  if (spawnedBoss) {
    eng.opponentGear = generateBossLoadout(spawnedBoss.archetype, spawnedBoss.name, waveNum);
    eng.opponentGearDamageScale = 1.0;
  } else if (eng.mode !== 'duel') {
    eng.opponentGear = null;
    eng.opponentGearDamageScale = 1.0;
  }
  eng.syncBgmScene();
}
