import test from 'node:test';
import assert from 'node:assert/strict';

import {
  RONIN_Q_SWORD_COUNT,
  fireRoninAimedSwordsAction,
  spawnRoninFireWavesAction,
  summonRoninTenSwordsAction,
  triggerRoninQLandingStunAction,
  updateRoninFlyingSwords,
} from '../src/game/heroes/ronin.ts';
import {
  ALKONE_RAGE_CRIT_STACKS,
  applyAlkoneBloodRageHitBonusAction,
  computeAlkoneBloodRageBonus,
  handleAlkoneEDaggerHit,
  handleAlkonePickUpDagger,
} from '../src/game/heroes/alkone.ts';
import {
  DENRAI_REVOLVER,
  activateDenraiBackstepFocusAction,
  fireDenraiShotAction,
  spawnDenraiCoinAction,
  updateDenraiBullets,
} from '../src/game/heroes/denrai.ts';
import {
  computeChindRadarAngle,
  countNearbySakuraPetalsFromList,
  findSafeSakuraPetalFromList,
  fireChindSpearEAction,
  toggleChindPetalRecallAction,
  updateChindSakuraPetals,
} from '../src/game/heroes/chind.ts';
import {
  AETHER_STORM_BOSS_SLOW_SEC,
  AETHER_STORM_STUN_SEC,
  spawnAetherMagicPouchAction,
  updateAetherMagicPouches,
  updateAetherStormStrikes,
} from '../src/game/heroes/aether.ts';

const noop = () => {};

function makeFighter(overrides = {}) {
  const x = overrides.x ?? 1000;
  const y = overrides.y ?? 500;
  return {
    id: overrides.id ?? 1,
    isPlayer: overrides.isPlayer ?? false,
    isBoss: overrides.isBoss ?? false,
    isDummy: false,
    x,
    y,
    vx: 0,
    vy: 0,
    facing: overrides.facing ?? 1,
    scale: overrides.scale ?? 1,
    hp: overrides.hp ?? 200,
    maxHp: overrides.maxHp ?? 200,
    killed: false,
    state: overrides.state ?? 'idle',
    stateTime: 0,
    stateDuration: 0,
    invincibleTimer: 0,
    stunTimer: 0,
    slowTimer: 0,
    bossControlSlowTimer: 0,
    impaleTimer: 0,
    poisonTimer: 0,
    poisonTickAcc: 0,
    poisonTickCount: 0,
    burnTimer: 0,
    burnDps: 0,
    electrifiedTimer: 0,
    aiCooldown: 0,
    guardHp: 100,
    blockCooldown: 0,
    flashTimer: 0,
    currentAttack: null,
    pendingEnemyAttack: null,
    telegraphTimer: 0,
    bufferedAttack: false,
    airComboUsed: false,
    roninSlamTriggered: false,
    combatWeakenTimer: 0,
    thrownHitIds: new Set(),
    palette: { slashCore: 0xffffff, bladeEdge: 0xf97316 },
    joints: {
      handR: { x: x + 20, y: y - 50 },
      handL: { x: x - 20, y: y - 50 },
      head: { x, y: y - 80 },
    },
    ...overrides,
  };
}

function headFor(f) {
  return { x: f.x, y: f.y - 80 * f.scale, r: 12 * f.scale };
}

test('Ronin: 15-sword summon/fire, Boss CC slow fallback, twin fire waves, and Q landing slam', () => {
  const player = makeFighter({ id: 1, isPlayer: true, x: 1000, y: 500 });
  const minion = makeFighter({ id: 2, x: 1180, y: 500, isBoss: false });
  const boss = makeFighter({ id: 3, x: 1200, y: 500, isBoss: true });
  const damages = [];
  const heals = [];

  const host = {
    player,
    enemies: [minion, boss],
    flyingSwords: [],
    fireWaves: [],
    arenaLeft: 0,
    arenaRight: 5000,
    groundY: 500,
    phase: 'playing',
    hasMousePos: true,
    damageMult: 1,
    effectiveDamageMult: 1,
    vfxScale: 1,
    roninQSwordsFired: false,
    roninAimingQTimer: 3,
    roninQAimTarget: null,
    roninQPostFireTimer: 0,
    roninDmgResistTimer: 0,
    roninSpeedBoostTimer: 0,
    shakeIntensity: 0,
    screenFlashColor: 0,
    screenFlashAlpha: 0,
    targetZoom: 1.2,
    getMouseWorldPos: () => ({ x: 1200, y: 452 }),
    targetableEnemies: () => [minion, boss],
    fighterHead: headFor,
    isFighterControlImmune: () => false,
    isEnemyHardControlImmune: () => false,
    applyDirectDamage: (_a, target, dmg) => damages.push({ id: target.id, dmg }),
    healFighter: (_f, amt) => heals.push(amt),
    playSlash: noop,
    playSkillE: noop,
    playUltimateBlast: noop,
    spawnAuraRing: noop,
    spawnImpact: noop,
    spawnAirPillar: noop,
    spawnGroundExplosion: noop,
    spawnFloatingText: noop,
    pushEvent: noop,
  };

  summonRoninTenSwordsAction(host, player);
  assert.equal(host.flyingSwords.length, RONIN_Q_SWORD_COUNT);

  fireRoninAimedSwordsAction(host, { x: 1200, y: 452 });
  assert.equal(host.roninQSwordsFired, true);
  assert.equal(host.roninAimingQTimer, 0);

  // Advance enough for first swords to launch and travel into enemies
  for (let i = 0; i < 12; i++) updateRoninFlyingSwords(host, 0.03);
  assert.ok(damages.length > 0, 'Launched Ronin swords should deal direct damage');
  assert.equal(minion.state, 'stunned');
  assert.ok(boss.bossControlSlowTimer >= 0.48, 'Boss receives slow fallback instead of stun');
  assert.notEqual(boss.state, 'stunned');

  // Twin fire waves grant heal + 3s move speed buff
  spawnRoninFireWavesAction(host, player);
  assert.equal(host.fireWaves.length, 2);
  assert.deepEqual(heals, [12]);
  assert.equal(host.roninSpeedBoostTimer, 3.0);

  // Q landing slam stuns normal enemy 2s, slows boss 2s, breaks both guards, grants 3s dmg resist
  minion.state = 'idle';
  minion.stunTimer = 0;
  boss.slowTimer = 0;
  triggerRoninQLandingStunAction(host, player);
  assert.equal(player.roninSlamTriggered, true);
  assert.equal(host.roninDmgResistTimer, 3.0);
  assert.equal(minion.state, 'stunned');
  assert.equal(minion.stunTimer, 2.0);
  assert.equal(boss.state, 'idle');
  assert.equal(boss.slowTimer, 2.0);
  assert.equal(minion.guardHp, 0);
  assert.equal(boss.guardHp, 0);
});

test('Alkone: Blood Rage stack scaling, E dagger Boss slow + 3 triangle daggers, and 3/3 burst', () => {
  const below = computeAlkoneBloodRageBonus(4, 100);
  assert.equal(below.nextStacks, 5);
  assert.equal(below.isRageCrit, false);
  assert.equal(below.dmg, 100);

  const atCap = computeAlkoneBloodRageBonus(ALKONE_RAGE_CRIT_STACKS - 1, 100);
  assert.equal(atCap.nextStacks, ALKONE_RAGE_CRIT_STACKS);
  assert.equal(atCap.isRageCrit, true);
  assert.equal(atCap.dmg, 138);
  assert.equal(atCap.heal, Math.round(138 * 0.09));

  const player = makeFighter({ id: 1, isPlayer: true, x: 900, y: 500 });
  const boss = makeFighter({ id: 2, isBoss: true, x: 1100, y: 500 });
  const events = [];
  const damages = [];
  let nextId = 10;

  const host = {
    characterId: 'alkone',
    player,
    thrownDaggers: [],
    triangleDaggers: [],
    arenaLeft: 0,
    arenaRight: 5000,
    groundY: 500,
    cooldownMult: 1,
    effectiveCooldownMult: 1,
    effectiveDamageMult: 1,
    vfxScale: 1,
    alkoneDaggersCollected: 0,
    alkonePrimedStabTimer: 0,
    alkoneBasicStrikes: 4,
    alkoneOverheatPending: true,
    alkoneBloodEdgeTimer: 0,
    alkoneBlinkCooldown: 0,
    alkoneBloodRageTimer: 3.5,
    alkoneRageStacks: 5,
    attackCooldown: 0.4,
    skillECooldown: 5.0,
    shakeIntensity: 0,
    nextEntityId: () => nextId++,
    targetableEnemies: () => [boss],
    findNearestEnemy: () => boss,
    fighterHead: headFor,
    isPlayerActionLocked: () => false,
    isEnemyHardControlImmune: () => false,
    stoneStopsBlink: () => false,
    beginAttack: noop,
    applyDirectDamage: (_a, t, dmg) => damages.push({ id: t.id, dmg }),
    healFighter: noop,
    playBlink: noop,
    playUltimateBlast: noop,
    spawnBlinkBeam: noop,
    spawnAuraRing: noop,
    spawnDust: noop,
    spawnAfterimage: noop,
    spawnXSlash: noop,
    spawnFloatingText: noop,
    pushEvent: (kind, label) => events.push({ kind, label }),
  };

  // Blood rage hit hook triggers stack 6 crit & event
  const rage = applyAlkoneBloodRageHitBonusAction(host, player, 100);
  assert.equal(rage.isRageCrit, true);
  assert.equal(rage.dmg, 138);
  assert.equal(host.alkoneRageStacks, 6);

  // E dagger hits Boss -> Boss gets 1.5s slow (no stun) + 3 floating triangle daggers spawn
  handleAlkoneEDaggerHit(host, boss);
  assert.equal(boss.slowTimer, 1.5);
  assert.notEqual(boss.state, 'stunned');
  assert.equal(host.triangleDaggers.length, 3);

  // Pick up all 3 daggers -> 3/3 burst reduces E cooldown by 15% of 6s (0.9s) & activates 4s Blood Edge
  for (const d of [...host.triangleDaggers]) {
    handleAlkonePickUpDagger(host, d);
  }
  assert.equal(host.alkoneDaggersCollected, 3);
  assert.equal(host.alkoneBloodEdgeTimer, 4.0);
  assert.ok(Math.abs(host.skillECooldown - 4.1) < 1e-6);
  assert.ok(damages.some((d) => d.dmg === 62));
  assert.ok(boss.burnTimer >= 3.0);
});

test('Denrai: revolver last-bullet crit + auto reload, Coin Ricochet zones, and Backstep Focus shield-pierce', () => {
  const player = makeFighter({ id: 1, isPlayer: true, x: 1000, y: 500, hp: 100 });
  const enemy = makeFighter({ id: 2, x: 1120, y: 500, state: 'block' });
  let coinZone = 'perfect';
  const directHits = [];
  const appliedHits = [];

  const host = {
    characterId: 'denrai',
    mode: 'campaign',
    phase: 'playing',
    player,
    bullets: [],
    tossedCoins: [],
    arenaLeft: 0,
    arenaRight: 5000,
    groundY: 500,
    damageMult: 1,
    cooldownMult: 1,
    effectiveCooldownMult: 1,
    baseSkillQCooldown: 8,
    denraiMaxAmmo: 6,
    denraiAimAngle: 0,
    denraiAmmo: 1,
    denraiReloadTimer: 0,
    denraiFocusTimer: 0,
    denraiStealthTimer: 0,
    skillQCooldown: 6,
    shakeIntensity: 0,
    nextEntityId: () => 99,
    isDenraiStealthed: () => false,
    isTakayoRobot: () => false,
    showFighterMovementVfx: () => true,
    clearDuelAiDenraiStealth: noop,
    getPointFacing: () => 1,
    getHighNoonPath: () => ({ from: { x: 1000, y: 450 }, to: { x: 2000, y: 450 } }),
    getCoinAngleInfo: () => ({ deg: 90, zone: coinZone, reflectDirX: 1, reflectDirY: 0 }),
    findNearestEnemy: () => enemy,
    targetableEnemies: () => [enemy],
    fighterHead: headFor,
    beginAttack: noop,
    applyDirectDamage: (_a, t, dmg) => directHits.push({ id: t.id, dmg }),
    applyHit: (_a, t, spec, blk) => appliedHits.push({ id: t.id, blk, heavy: spec.heavy }),
    resolveIncomingHit: noop,
    trackPvpShot: noop,
    playGunshot: noop,
    playCoinRicochet: noop,
    playBlock: noop,
    playHit: noop,
    playHighNoonBell: noop,
    spawnBlinkBeam: noop,
    spawnAuraRing: noop,
    spawnImpact: noop,
    spawnBlockClash: noop,
    spawnDust: noop,
    spawnFloatingText: noop,
    pushEvent: noop,
  };

  // Last bullet crit + auto-reload + shield-piercing Backstep Focus
  activateDenraiBackstepFocusAction(host);
  assert.equal(host.denraiFocusTimer, 11.0);

  fireDenraiShotAction(host, player, false);
  assert.equal(host.bullets.length, 1);
  assert.equal(host.bullets[0].isCrit, true);
  assert.equal(
    host.bullets[0].damage,
    Math.round(DENRAI_REVOLVER.shotDamage * DENRAI_REVOLVER.lastShotMultiplier)
  );
  assert.ok(host.denraiReloadTimer > 0, 'Empty cylinder triggers auto-reload');

  // Bullet hits blocking enemy -> bypasses shield via applyHit(..., false)
  updateDenraiBullets(host, 0.05);
  assert.equal(appliedHits.length, 1);
  assert.equal(appliedHits[0].blk, false);

  // Coin Ricochet: perfect restores +2 ammo & reduces Q cooldown by 20% of 8s (1.6s)
  host.denraiAmmo = 3;
  host.denraiReloadTimer = 0;
  spawnDenraiCoinAction(host, player);
  assert.equal(host.tossedCoins.length, 1);
  coinZone = 'perfect';
  fireDenraiShotAction(host, player, false);
  assert.equal(host.denraiAmmo, 4); // 3 - 1 + 2
  assert.ok(Math.abs(host.skillQCooldown - 4.4) < 1e-6);
  assert.equal(enemy.poisonTimer, 5.0);
  assert.equal(directHits.length, 1);

  // Coin Ricochet: danger self-ricochets for 18 HP (clamped >= 1)
  spawnDenraiCoinAction(host, player);
  coinZone = 'danger';
  player.hp = 10;
  fireDenraiShotAction(host, player, false);
  assert.equal(player.hp, 1);
  assert.equal(player.state, 'hit');
});

test('ChinD: radar angle bounds, spear piercing with Boss slow, safe petal & petal recall pull', () => {
  const minAngle = computeChindRadarAngle(-Math.PI / 2);
  const maxAngle = computeChindRadarAngle(Math.PI / 2);
  assert.ok(Math.abs(minAngle - -0.82) < 1e-6);
  assert.ok(Math.abs(maxAngle - 0.46) < 1e-6);

  const petals = [
    { id: 1, x: 1005, y: 450, vx: 0, vy: 15, rot: 0, vRot: 1, size: 6, swayPhase: 0 },
    { id: 2, x: 1180, y: 440, vx: 0, vy: 15, rot: 0, vRot: 1, size: 6, swayPhase: 0 },
    { id: 3, x: 2500, y: 240, vx: 0, vy: 15, rot: 0, vRot: 1, size: 6, swayPhase: 0 },
  ];
  assert.equal(countNearbySakuraPetalsFromList(petals, 1000), 2);
  const safe = findSafeSakuraPetalFromList(petals, 1000, [{ x: 1000, y: 500 }], 500);
  assert.equal(safe?.id, 2);

  const player = makeFighter({ id: 1, isPlayer: true, x: 1000, y: 500, facing: 1 });
  const minion = makeFighter({ id: 2, x: 1180, y: 500, isBoss: false });
  const boss = makeFighter({ id: 3, x: 1320, y: 500, isBoss: true });
  const damages = [];

  const host = {
    characterId: 'chind',
    phase: 'playing',
    player,
    enemies: [minion, boss],
    sakuraPetals: petals,
    arenaLeft: 0,
    arenaRight: 5000,
    groundY: 500,
    clock: 1,
    hasMousePos: false,
    effectiveDamageMult: 1,
    effectiveDurationMult: 1,
    effectiveCooldownMult: 1,
    vfxScale: 1,
    chindRadarPhase: Math.asin(0.18 / 0.64), // aims nearly horizontal (0 rad)
    chindAimTimer: 1,
    chindLockedAngle: 0,
    chindFireEndX: 0,
    chindFireEndY: 0,
    chindFireChainTimer: 0,
    chindSubstituteTimer: 0,
    chindPetalSlashPendingRetreat: false,
    chindPetalSlashHitAny: false,
    chindPetalRecallActive: false,
    chindBlossomDash: null,
    chindGrabCooldown: 0,
    chindGrabbedEnemy: null,
    dodgeCooldown: 0,
    shakeIntensity: 0,
    screenFlashColor: 0,
    screenFlashAlpha: 0,
    nextEntityId: () => 50,
    getMoveInput: () => 0,
    getMouseWorldPos: () => ({ x: 1200, y: 450 }),
    targetableEnemies: () => [minion, boss],
    findNearestEnemy: () => minion,
    fighterHead: headFor,
    isPlayerActionLocked: () => false,
    isFighterControlImmune: () => false,
    isEnemyHardControlImmune: () => false,
    stoneStopsBlink: () => false,
    recordPendingBlinkPath: noop,
    pathCrossesAnyEnemy: () => false,
    beginAttack: noop,
    applyDirectDamage: (_a, t, dmg) => damages.push({ id: t.id, dmg }),
    emitHud: noop,
    playFireSpear: noop,
    playSakuraBurst: noop,
    playBlink: noop,
    playDash: noop,
    spawnBlinkBeam: noop,
    spawnAuraRing: noop,
    spawnGroundExplosion: noop,
    spawnFloatingText: noop,
    pushEvent: noop,
  };

  fireChindSpearEAction(host);
  assert.equal(damages.length, 2, 'Spear pierces both minion and boss');
  assert.equal(minion.state, 'impaled');
  assert.equal(boss.state, 'idle');
  assert.ok(boss.bossControlSlowTimer >= 0.85);

  // Toggle petal recall [F] and verify distant petal moves toward combat anchor
  toggleChindPetalRecallAction(host);
  assert.equal(host.chindPetalRecallActive, true);
  const distantBefore = host.sakuraPetals[2].x;
  updateChindSakuraPetals(host, 0.25);
  assert.ok(host.sakuraPetals[2].x < distantBefore, 'Distant petal is pulled toward combat');
});

test('Aether: magic pouch detonation splash and storm strike Boss slow vs normal stun', () => {
  const player = makeFighter({ id: 1, isPlayer: true, x: 1000, y: 500, facing: 1 });
  const minion = makeFighter({ id: 2, x: 1060, y: 500, isBoss: false });
  const boss = makeFighter({ id: 3, x: 1090, y: 500, isBoss: true });
  const magicHits = [];

  const host = {
    player,
    magicPouches: [],
    stormStrikes: [
      {
        x: 1075,
        phase: 'telegraph',
        timer: 0.45,
        telegraphDuration: 0.5,
        strikeDuration: 0.3,
        hitIds: new Set(),
      },
    ],
    groundY: 500,
    effectiveDamageMult: 1,
    vfxScale: 1,
    shakeIntensity: 0,
    targetableEnemies: () => [minion, boss],
    fighterHead: headFor,
    applyMagicDamage: (_a, t, raw, _h, _ks, _pen, tag) => magicHits.push({ id: t.id, raw, tag }),
    playPouchThrow: noop,
    playThunderStrike: noop,
    spawnAuraRing: noop,
    spawnImpact: noop,
    spawnGroundExplosion: noop,
  };

  spawnAetherMagicPouchAction(host, player, false);
  assert.equal(host.magicPouches.length, 1);
  updateAetherMagicPouches(host, 0.06);
  assert.equal(host.magicPouches.length, 0, 'Pouch detonates on contact and is removed');
  assert.equal(magicHits.length, 2, 'Splash hits both nearby enemies');

  // Storm strike transitions telegraph -> strike
  magicHits.length = 0;
  updateAetherStormStrikes(host, 0.1);
  assert.equal(host.stormStrikes[0].phase, 'strike');
  assert.equal(minion.state, 'stunned');
  assert.equal(minion.stunTimer, AETHER_STORM_STUN_SEC);
  assert.equal(boss.state, 'idle');
  assert.equal(boss.slowTimer, AETHER_STORM_BOSS_SLOW_SEC);
  assert.ok(minion.electrifiedTimer > 0 && boss.electrifiedTimer > 0);
  assert.equal(magicHits.length, 2);
});
