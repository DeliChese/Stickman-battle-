import type {
  CampaignProgressData,
  CharacterId,
  CoinZone,
  EmeraldGachaPityState,
  HeroGachaPityState,
  HeroStatusPill,
  SkillHintSnapshot,
} from '../types';
import type { ExpansionProgressState } from '../../types/mapExpansion';
import type { BestiaryProgressData } from './bestiaryCatalog';
import { createDefaultStoryProgress, type StoryProgressData } from './storyProgress';
import { createDefaultEliteProgress, type EliteProgressData } from './eliteBattle';
import type {
  GachaPityState,
  HeroLoadout,
  InventoryState,
  ShopRotationState,
} from './gearTypes';
import type { CircuitNodeId, HeroCircuitState } from './heroCircuitGrid';
import { buildHeroStatusPills, HeroStatusPillSource } from './heroStatusPills';
import { buildHeroSkillHint, HeroSkillHintSource } from './heroSkillHints';

/**
 * Low-frequency progression, economy, and meta-state fields that do not change
 * on ordinary 20Hz combat HUD ticks. Caching their object references avoids
 * per-tick shallow cloning in `engine.emitHud` and prevents unnecessary React
 * reconciliation across lobby/overlay subtrees during 60 FPS combat.
 */
export interface HudMetaSlice {
  metaRevision: number;
  heroLoadouts: Partial<Record<CharacterId, HeroLoadout>>;
  circuitLibrary: CircuitNodeId[];
  heroCircuits: Partial<Record<CharacterId, HeroCircuitState>>;
  heroLevels: Partial<Record<CharacterId, number>>;
  heroCopies: Partial<Record<CharacterId, number>>;
  heroShards: Partial<Record<CharacterId, number>>;
  heroGachaPity: HeroGachaPityState;
  emeraldGachaPity: EmeraldGachaPityState;
  inventory: InventoryState;
  gachaPity: GachaPityState;
  shopRotation: ShopRotationState;
  campaignProgress: CampaignProgressData;
  expansionProgress: ExpansionProgressState;
  bestiaryProgress: BestiaryProgressData;
  storyProgress: StoryProgressData;
  eliteProgress: EliteProgressData;
}

export interface HudMetaRawSource {
  heroLoadouts: Partial<Record<CharacterId, HeroLoadout>>;
  circuitLibrary: CircuitNodeId[];
  heroCircuits: Partial<Record<CharacterId, HeroCircuitState>>;
  heroLevels: Partial<Record<CharacterId, number>>;
  heroCopies: Partial<Record<CharacterId, number>>;
  heroShards: Partial<Record<CharacterId, number>>;
  heroGachaPity: HeroGachaPityState;
  emeraldGachaPity: EmeraldGachaPityState;
  inventory: InventoryState;
  gachaPity: GachaPityState;
  shopRotation: ShopRotationState;
  campaignProgress: CampaignProgressData;
  expansionProgress: ExpansionProgressState;
  bestiaryProgress: BestiaryProgressData;
  storyProgress?: StoryProgressData;
  eliteProgress?: EliteProgressData;
}

/**
 * Reference-stable cache for low-frequency meta HUD fields.
 * Call `markDirty()` whenever progression, economy, circuits, campaign, or
 * bestiary state mutates; otherwise `getSnapshot()` returns the exact cached
 * reference with zero allocations.
 */
export class HudMetaSliceCache {
  private dirty = true;
  private revision = 0;
  private cached: HudMetaSlice | null = null;

  public markDirty(): void {
    this.dirty = true;
  }

  public isDirty(): boolean {
    return this.dirty;
  }

  public getRevision(): number {
    return this.revision;
  }

  public getSnapshot(readRaw: () => HudMetaRawSource): HudMetaSlice {
    if (!this.dirty && this.cached) {
      return this.cached;
    }
    const raw = readRaw();
    this.revision += 1;
    this.cached = {
      metaRevision: this.revision,
      heroLoadouts: { ...raw.heroLoadouts },
      circuitLibrary: [...raw.circuitLibrary],
      heroCircuits: { ...raw.heroCircuits },
      heroLevels: { ...raw.heroLevels },
      heroCopies: { ...raw.heroCopies },
      heroShards: { ...raw.heroShards },
      heroGachaPity: { ...raw.heroGachaPity },
      emeraldGachaPity: { ...raw.emeraldGachaPity },
      inventory: {
        gear: { ...raw.inventory.gear },
        runes: { ...raw.inventory.runes },
      },
      gachaPity: { ...raw.gachaPity },
      shopRotation: {
        gearIds: [...raw.shopRotation.gearIds],
        runeIds: [...raw.shopRotation.runeIds],
        refreshCount: raw.shopRotation.refreshCount,
      },
      campaignProgress: raw.campaignProgress,
      expansionProgress: raw.expansionProgress,
      bestiaryProgress: raw.bestiaryProgress,
      storyProgress: raw.storyProgress ?? createDefaultStoryProgress(),
      eliteProgress: raw.eliteProgress ?? createDefaultEliteProgress(),
    };
    this.dirty = false;
    return this.cached;
  }
}

/** Shared per-frame inputs needed regardless of which hero is active. */
export interface HeroHudBaseFrame {
  characterId: CharacterId;
  accentHex: string;
  comboStep: number;
  isAirborne: boolean;
  attackCooldown: number;
  ultReady: boolean;
  legendaryCooldown?: number;
  legendaryEnergy?: number;
  combatResolveTimer: number;
  combatResolveCooldown: number;
  silencedByKohanoRemaining: number;
}

/**
 * Lazy per-hero readers. Only the single entry matching the active
 * `characterId` is invoked on each HUD emission — inactive heroes incur zero
 * enemy scans, zero array traversals, and zero rounding work.
 */
export interface HeroHudLazyReaders {
  ronin: () => Pick<
    HeroSkillHintSource,
    'roninDmgResistTimer' | 'roninSwordIntent' | 'roninAimingQTimer' | 'roninSpeedBoostTimer'
  >;
  alkone: () => Pick<
    HeroSkillHintSource,
    | 'alkoneBloodRageTimer'
    | 'alkoneRageStacks'
    | 'alkoneActiveDaggers'
    | 'alkoneDaggersCollected'
    | 'alkoneDaggerTimer'
    | 'alkoneEmpoweredStabReady'
    | 'alkoneBasicStrikes'
    | 'alkoneBlinkCooldown'
    | 'alkoneBloodEdgeTimer'
  >;
  denrai: () => Pick<
    HeroSkillHintSource,
    | 'denraiAmmo'
    | 'denraiMaxAmmo'
    | 'denraiReloading'
    | 'denraiReloadProgress'
    | 'denraiStealthTimer'
    | 'denraiFocusTimer'
    | 'denraiCoinActive'
    | 'denraiCoinAngleDeg'
    | 'denraiCoinZone'
  >;
  chind: () => Pick<
    HeroSkillHintSource,
    | 'chindAberrationActive'
    | 'chindAimingE'
    | 'chindAimTimer'
    | 'chindSubstituteTimer'
    | 'chindBlossomPetals'
    | 'chindNearbyPetals'
    | 'chindPetalRecallActive'
    | 'chindSwordMode'
    | 'chindGrabCooldown'
    | 'chindBleedMarksMax'
    | 'chindWeakenedEnemies'
  >;
  aether: () => Pick<
    HeroSkillHintSource,
    'aetherBeamTimer' | 'aetherStormTimer' | 'aetherAltitudeMeters'
  >;
  kazetsu: () => Pick<
    HeroSkillHintSource,
    'kazetsuWind' | 'kazetsuWindPrimedTimer' | 'kazetsuStormActive' | 'kazetsuPostQSpeedTimer'
  >;
  gnyx: () => Pick<
    HeroSkillHintSource,
    | 'gnyxPuppetHp'
    | 'gnyxPuppetMaxHp'
    | 'gnyxPuppetRespawnTimer'
    | 'gnyxPuppetMode'
    | 'gnyxChainPullTimer'
    | 'gnyxStageTimer'
    | 'gnyxLinkedCount'
  >;
  juraen: () => Pick<
    HeroSkillHintSource,
    | 'juraenForm'
    | 'juraenHasLance'
    | 'juraenAimingE'
    | 'juraenAimingQ'
    | 'juraenAimQTimer'
    | 'juraenAmmo'
    | 'juraenMaxAmmo'
    | 'juraenHeat'
    | 'juraenOverheatTimer'
    | 'juraenLeapAttackSpeedTimer'
    | 'juraenTransformCooldown'
    | 'juraenSprintTimer'
    | 'juraenSprintCooldown'
  >;
  mujinkafu: () => Pick<
    HeroSkillHintSource,
    | 'mujinkafuMana'
    | 'mujinkafuMaxMana'
    | 'mujinkafuTotalMarks'
    | 'mujinkafuPerfectSheatheReady'
    | 'mujinkafuAfterimageTimer'
    | 'mujinkafuDrawingQ'
    | 'mujinkafuDrawTimer'
    | 'mujinkafuDrawStrokes'
  >;
  takayo: () => Pick<
    HeroSkillHintSource,
    'takayoRobotTimer' | 'takayoVisionTimer' | 'takayoDebuffedEnemies'
  >;
  oceanor: () => Pick<
    HeroSkillHintSource,
    'oceanorSharkActive' | 'oceanorSharkPhase' | 'oceanorSoakedCount'
  >;
  huyiyang: () => Pick<
    HeroSkillHintSource,
    | 'huyiyangThrowCount'
    | 'huyiyangPowderTargets'
    | 'huyiyangUltActive'
    | 'huyiyangUltMode'
    | 'huyiyangChargingQ'
    | 'huyiyangChargePower'
    | 'huyiyangChargeMode'
  >;
  kensei: () => Pick<
    HeroSkillHintSource,
    'kenseiQiStacks' | 'kenseiParryActive' | 'kenseiDomainTimer'
  >;
  chronos: () => Pick<
    HeroSkillHintSource,
    | 'chronosGhostReady'
    | 'chronosRewindHealPreview'
    | 'chronosTimeStopTimer'
    | 'chronosStoredDamageTotal'
  >;
  nagozae: () => Pick<
    HeroSkillHintSource,
    'nagozaeCloneCount' | 'nagozaeSwapReady' | 'nagozaeUltActive'
  >;
  zhiming: () => Pick<
    HeroSkillHintSource,
    | 'zhimingWineTargets'
    | 'zhimingMaxFireStacks'
    | 'zhimingBreathActive'
    | 'zhimingBreathEmpowered'
    | 'zhimingDrunkTimer'
    | 'zhimingHangoverTimer'
    | 'zhimingDrawingQ'
    | 'zhimingDrawTimer'
    | 'zhimingDrawBonusPct'
    | 'zhimingDragonActive'
  >;
  tfuneon: () => Pick<
    HeroSkillHintSource,
    | 'tfuneonStance'
    | 'tfuneonAmmo'
    | 'tfuneonMaxAmmo'
    | 'tfuneonReloading'
    | 'tfuneonFortifying'
    | 'tfuneonRage'
    | 'tfuneonEmpoweredTimer'
    | 'tfuneonArmorBuffTimer'
    | 'tfuneonSmgHeat'
    | 'tfuneonSmgActive'
  >;
  veldris: () => Pick<
    HeroSkillHintSource,
    | 'veldrisShotCount'
    | 'veldrisEmpowered'
    | 'veldrisMaxMarks'
    | 'veldrisMarkedCount'
    | 'veldrisSatelliteActive'
  >;
  kohano: () => Pick<
    HeroSkillHintSource,
    | 'kohanoEscapeReady'
    | 'kohanoEscapeWindowTimer'
    | 'kohanoBlinkCooldown'
    | 'kohanoUltTimer'
    | 'kohanoChoking'
    | 'kohanoChokeChargePct'
    | 'kohanoChokeResistPct'
    | 'kohanoSilenceRemaining'
    | 'kohanoShadowCritTimer'
  >;
  enader: () => Pick<
    HeroSkillHintSource,
    | 'enaderAmmo'
    | 'enaderMaxAmmo'
    | 'enaderReloading'
    | 'enaderReloadTimer'
    | 'enaderCityActive'
    | 'enaderNpcAlive'
    | 'enaderNpcTotal'
    | 'enaderStealthTimer'
    | 'enaderSniperActive'
    | 'enaderSniperUnlocked'
    | 'enaderSniperFireCd'
    | 'enaderNpcSpeedTimer'
  >;
  takiiro: () => Pick<
    HeroSkillHintSource,
    | 'takiiroPassiveStacks'
    | 'takiiroShredRemaining'
    | 'takiiroShredPct'
    | 'takiiroPullWarning'
    | 'takiiroRBuffRemaining'
    | 'takiiroRCooldown'
    | 'takiiroSphereIcd'
    | 'takiiroSphereUses'
    | 'takiiroSphereMaxUses'
    | 'takiiroQActive'
    | 'takiiroQRemaining'
    | 'takiiroQShield'
  >;
  centone: () => Pick<
    HeroSkillHintSource,
    | 'centoneResonance'
    | 'centoneHarmonicStacks'
    | 'centoneOverdriveRemaining'
    | 'centoneRCooldown'
  >;
  boeshoko: () => Pick<HeroSkillHintSource, 'boeshokoCharge'>;
  moutte: () => {
    aiming: boolean;
    aimRemaining: number;
    lockRemaining: number;
  };
  futugo: () => { pill: HeroStatusPill };
  aodawa: () => { pill: HeroStatusPill; aodawaAimingQ: boolean };
  achiko: () => { pill: HeroStatusPill; achikoAimingQ: boolean };
  pilera: () => Pick<HeroSkillHintSource, 'pileraPylonRemaining' | 'pileraObeliskRemaining' | 'supportHasteRemaining'>;
  mscapetank: () => Pick<
    HeroSkillHintSource,
    | 'mscapetankTankRemaining'
    | 'mscapetankTankMaxTimer'
    | 'mscapetankTankCooldown'
    | 'mscapetankTankArmorPct'
    | 'mscapetankTankIntegrity'
    | 'mscapetankOverloadTimer'
    | 'mscapetankCanDeployTank'
    | 'mscapetankWallRemaining'
    | 'mscapetankShieldCharges'
    | 'supportHasteRemaining'
  >;
  lortencha: () => Pick<
    HeroSkillHintSource,
    'lortenchaLanternRemaining' | 'lortenchaMarkedCount' | 'supportHasteRemaining'
  >;
  ruanguang: () => Pick<HeroSkillHintSource, 'ruanguangSolarShield' | 'ruanguangFCooldown' | 'ruanguangFState' | 'ruanguangComboStep'>;
  onukatome: () => Pick<HeroSkillHintSource, 'eclipsePinnedCount' | 'onuAmmo' | 'onuReloadTimer'>;
  shurunji: () => Pick<HeroSkillHintSource, 'shurunjiStealthTimer'>;
  mogolle: () => Pick<HeroSkillHintSource, 'astralBlazeCount'>;
}

export interface ActiveHeroHudResult {
  statusPills: HeroStatusPill[];
  skillHint: SkillHintSnapshot;
}

export type HeroHudAdapter = (
  base: HeroHudBaseFrame,
  readers: HeroHudLazyReaders
) => ActiveHeroHudResult;

const NEUTRAL_HERO_HUD_DEFAULTS: Omit<
  HeroSkillHintSource,
  | 'characterId'
  | 'accentHex'
  | 'comboStep'
  | 'isAirborne'
  | 'attackCooldown'
  | 'ultReady'
  | 'combatResolveTimer'
  | 'combatResolveCooldown'
  | 'silencedByKohanoRemaining'
> = {
  roninDmgResistTimer: 0,
  roninSwordIntent: 0,
  roninAimingQTimer: 0,
  roninSpeedBoostTimer: 0,
  alkoneBloodRageTimer: 0,
  alkoneRageStacks: 0,
  alkoneActiveDaggers: 0,
  alkoneDaggersCollected: 0,
  alkoneDaggerTimer: 0,
  alkoneEmpoweredStabReady: false,
  alkoneBasicStrikes: 0,
  alkoneBlinkCooldown: 0,
  alkoneBloodEdgeTimer: 0,
  denraiAmmo: 6,
  denraiMaxAmmo: 6,
  denraiReloading: false,
  denraiStealthTimer: 0,
  denraiFocusTimer: 0,
  denraiCoinActive: false,
  denraiCoinAngleDeg: 90,
  denraiCoinZone: 'deflect' as CoinZone,
  chindAberrationActive: false,
  chindAimingE: false,
  chindAimTimer: 0,
  chindSubstituteTimer: 0,
  chindBlossomPetals: 0,
  chindNearbyPetals: 0,
  chindPetalRecallActive: false,
  chindSwordMode: false,
  chindGrabCooldown: 0,
  chindBleedMarksMax: 0,
  chindWeakenedEnemies: 0,
  aetherBeamTimer: 0,
  aetherStormTimer: 0,
  aetherAltitudeMeters: 0,
  kazetsuWind: 0,
  kazetsuWindPrimedTimer: 0,
  kazetsuStormActive: false,
  kazetsuPostQSpeedTimer: 0,
  gnyxPuppetHp: 0,
  gnyxPuppetMaxHp: 1,
  gnyxPuppetRespawnTimer: 0,
  gnyxPuppetMode: 'follow',
  gnyxChainPullTimer: 0,
  gnyxStageTimer: 0,
  gnyxLinkedCount: 0,
  juraenForm: 'lance',
  juraenHasLance: true,
  juraenAimingE: false,
  juraenAimingQ: false,
  juraenAimQTimer: 0,
  juraenAmmo: 0,
  juraenMaxAmmo: 0,
  juraenHeat: 0,
  juraenOverheatTimer: 0,
  juraenLeapAttackSpeedTimer: 0,
  juraenTransformCooldown: 0,
  juraenSprintTimer: 0,
  juraenSprintCooldown: 0,
  mujinkafuMana: 0,
  mujinkafuMaxMana: 100,
  mujinkafuTotalMarks: 0,
  mujinkafuPerfectSheatheReady: false,
  mujinkafuAfterimageTimer: 0,
  mujinkafuDrawingQ: false,
  mujinkafuDrawTimer: 0,
  mujinkafuDrawStrokes: 0,
  takayoRobotTimer: 0,
  takayoVisionTimer: 0,
  takayoDebuffedEnemies: 0,
  oceanorSharkActive: false,
  oceanorSharkPhase: 'none',
  oceanorSoakedCount: 0,
  huyiyangThrowCount: 0,
  huyiyangPowderTargets: 0,
  huyiyangUltActive: false,
  huyiyangUltMode: 'none',
  huyiyangChargingQ: false,
  huyiyangChargePower: 0,
  huyiyangChargeMode: 'sky',
  kenseiQiStacks: 0,
  kenseiParryActive: false,
  kenseiDomainTimer: 0,
  chronosGhostReady: false,
  chronosRewindHealPreview: 0,
  chronosTimeStopTimer: 0,
  chronosStoredDamageTotal: 0,
  nagozaeCloneCount: 0,
  nagozaeSwapReady: false,
  nagozaeUltActive: false,
  zhimingWineTargets: 0,
  zhimingMaxFireStacks: 0,
  zhimingBreathActive: false,
  zhimingBreathEmpowered: false,
  zhimingDrunkTimer: 0,
  zhimingHangoverTimer: 0,
  zhimingDrawingQ: false,
  zhimingDrawTimer: 0,
  zhimingDrawBonusPct: 0,
  zhimingDragonActive: false,
  tfuneonStance: 'melee',
  tfuneonAmmo: 0,
  tfuneonMaxAmmo: 0,
  tfuneonReloading: false,
  tfuneonFortifying: false,
  tfuneonRage: 0,
  tfuneonEmpoweredTimer: 0,
  tfuneonArmorBuffTimer: 0,
  tfuneonSmgHeat: 0,
  tfuneonSmgActive: false,
  veldrisShotCount: 0,
  veldrisEmpowered: false,
  veldrisMaxMarks: 0,
  veldrisMarkedCount: 0,
  veldrisSatelliteActive: false,
};

function composeSource(
  base: HeroHudBaseFrame,
  patch: Partial<HeroSkillHintSource>
): HeroSkillHintSource {
  return {
    ...NEUTRAL_HERO_HUD_DEFAULTS,
    ...base,
    ...patch,
  };
}

function makeStandardAdapter(
  readPatch: (readers: HeroHudLazyReaders) => Partial<HeroSkillHintSource>,
  extraPills?: (readers: HeroHudLazyReaders) => HeroStatusPill[]
): HeroHudAdapter {
  return (base, readers) => {
    const source = composeSource(base, readPatch(readers));
    const leadPills = extraPills ? extraPills(readers) : [];
    const standardPills = buildHeroStatusPills(source as HeroStatusPillSource);
    return {
      statusPills: leadPills.length > 0 ? [...leadPills, ...standardPills] : standardPills,
      skillHint: buildHeroSkillHint(source),
    };
  };
}

/**
 * Compile-time exhaustive adapter registry for all playable heroes.
 * Adding a new hero to `CharacterId` requires registering its lazy HUD adapter here.
 */
export const HERO_HUD_ADAPTERS: Record<CharacterId, HeroHudAdapter> = {
  ronin: makeStandardAdapter((r) => r.ronin()),
  alkone: makeStandardAdapter((r) => r.alkone()),
  denrai: makeStandardAdapter((r) => r.denrai()),
  chind: makeStandardAdapter((r) => r.chind()),
  aether: makeStandardAdapter((r) => r.aether()),
  kazetsu: makeStandardAdapter((r) => r.kazetsu()),
  gnyx: makeStandardAdapter((r) => r.gnyx()),
  juraen: makeStandardAdapter((r) => r.juraen()),
  mujinkafu: makeStandardAdapter((r) => r.mujinkafu()),
  takayo: makeStandardAdapter((r) => r.takayo()),
  oceanor: makeStandardAdapter((r) => r.oceanor()),
  huyiyang: makeStandardAdapter((r) => r.huyiyang()),
  kensei: makeStandardAdapter((r) => r.kensei()),
  chronos: makeStandardAdapter((r) => r.chronos()),
  nagozae: makeStandardAdapter((r) => r.nagozae()),
  zhiming: makeStandardAdapter((r) => r.zhiming()),
  tfuneon: makeStandardAdapter((r) => r.tfuneon()),
  veldris: makeStandardAdapter((r) => r.veldris()),
  kohano: makeStandardAdapter((r) => r.kohano()),
  enader: makeStandardAdapter((r) => r.enader()),
  takiiro: makeStandardAdapter((r) => r.takiiro()),
  centone: makeStandardAdapter((r) => r.centone()),
  boeshoko: makeStandardAdapter((r) => r.boeshoko()),
  moutte: (base, readers) => {
    const m = readers.moutte();
    const source = composeSource(base, { moutteLockRemaining: m.lockRemaining });
    const leadPills: HeroStatusPill[] =
      m.aiming || m.lockRemaining > 0
        ? [
            {
              id: 'moutte.aim',
              characterId: 'moutte',
              kind: 'text',
              label: 'Sư Điểu Lôi Quang',
              value:
                m.lockRemaining > 0
                  ? `Q / click để bắn · ${m.lockRemaining.toFixed(1)}s`
                  : `Chọn địch · ${m.aimRemaining.toFixed(1)}s · Q hủy`,
              tone: 'buff',
              icon: 'sparkle',
              priority: 40,
            },
          ]
        : [];
    return {
      statusPills: [...leadPills, ...buildHeroStatusPills(source)],
      skillHint: buildHeroSkillHint(source),
    };
  },
  futugo: (base, readers) => {
    const f = readers.futugo();
    const source = composeSource(base, {});
    return {
      statusPills: [f.pill, ...buildHeroStatusPills(source)],
      skillHint: buildHeroSkillHint(source),
    };
  },
  aodawa: (base, readers) => {
    const a = readers.aodawa();
    const source = composeSource(base, { aodawaAimingQ: a.aodawaAimingQ });
    return {
      statusPills: [a.pill, ...buildHeroStatusPills(source)],
      skillHint: buildHeroSkillHint(source),
    };
  },
  achiko: (base, readers) => {
    const a = readers.achiko();
    const source = composeSource(base, { achikoAimingQ: a.achikoAimingQ });
    return {
      statusPills: [a.pill, ...buildHeroStatusPills(source)],
      skillHint: buildHeroSkillHint(source),
    };
  },
  pilera: makeStandardAdapter((r) => r.pilera()),
  mscapetank: makeStandardAdapter((r) => r.mscapetank()),
  lortencha: makeStandardAdapter((r) => r.lortencha()),
  ruanguang: makeStandardAdapter((r) => r.ruanguang?.() ?? {}),
  onukatome: makeStandardAdapter((r) => r.onukatome?.() ?? {}),
  shurunji: makeStandardAdapter((r) => r.shurunji?.() ?? {}),
  mogolle: makeStandardAdapter((r) => r.mogolle?.() ?? {}),
};

export const REGISTERED_HERO_HUD_IDS = Object.keys(HERO_HUD_ADAPTERS) as CharacterId[];

/**
 * Evaluates HUD status pills and skill hints strictly for the active hero.
 */
export function buildActiveHeroHud(
  base: HeroHudBaseFrame,
  readers: HeroHudLazyReaders
): ActiveHeroHudResult {
  const adapter = HERO_HUD_ADAPTERS[base.characterId];
  return adapter(base, readers);
}
