import { CharacterId, HeroStatusPill } from '../types';

export interface HeroStatusPillSource {
  characterId: CharacterId;
  boeshokoCharge?: number;
  centoneResonance?: boolean;
  centoneHarmonicStacks?: number;
  centoneOverdriveRemaining?: number;
  centoneRCooldown?: number;
  // Ronin
  roninSwordIntent: number;
  roninDmgResistTimer: number;
  roninAimingQTimer: number;
  roninSpeedBoostTimer: number;
  // Alkone
  alkoneBloodRageTimer: number;
  alkoneRageStacks: number;
  alkoneBasicStrikes: number;
  alkoneActiveDaggers: number;
  alkoneDaggersCollected: number;
  alkoneDaggerTimer: number;
  alkoneEmpoweredStabReady: boolean;
  alkoneBloodEdgeTimer: number;
  // Denrai
  denraiStealthTimer: number;
  denraiFocusTimer: number;
  // ChinD
  chindAberrationActive: boolean;
  chindAimingE: boolean;
  chindAimTimer: number;
  chindSubstituteTimer: number;
  chindSwordMode: boolean;
  chindBlossomPetals: number;
  chindPetalRecallActive: boolean;
  chindBleedMarksMax: number;
  chindWeakenedEnemies: number;
  // Aether
  aetherBeamTimer: number;
  aetherStormTimer: number;
  aetherAltitudeMeters: number;
  // Kazetsu
  kazetsuWind: number;
  kazetsuWindPrimedTimer: number;
  kazetsuStormActive: boolean;
  kazetsuPostQSpeedTimer: number;
  // G-Nyx
  gnyxPuppetHp: number;
  gnyxPuppetMaxHp: number;
  gnyxPuppetRespawnTimer: number;
  gnyxPuppetMode: 'follow' | 'hold';
  gnyxChainPullTimer: number;
  gnyxStageTimer: number;
  gnyxLinkedCount: number;
  // Juraen
  juraenForm: 'lance' | 'cannon';
  juraenHasLance: boolean;
  juraenAmmo: number;
  juraenMaxAmmo: number;
  juraenHeat: number;
  juraenOverheatTimer: number;
  juraenLeapAttackSpeedTimer: number;
  juraenAimingE: boolean;
  juraenAimingQ: boolean;
  juraenAimQTimer: number;
  // Mujinkafu
  mujinkafuMana: number;
  mujinkafuMaxMana: number;
  mujinkafuTotalMarks: number;
  mujinkafuPerfectSheatheReady: boolean;
  mujinkafuAfterimageTimer: number;
  mujinkafuDrawingQ: boolean;
  mujinkafuDrawTimer: number;
  mujinkafuDrawStrokes: number;
  // Takayo
  takayoRobotTimer: number;
  takayoVisionTimer: number;
  takayoDebuffedEnemies: number;
  // Oceanor
  oceanorSharkActive: boolean;
  oceanorSharkPhase: 'none' | 'outbound' | 'returning';
  oceanorSoakedCount: number;
  // Huyiyang
  huyiyangChargingQ: boolean;
  huyiyangChargePower: number;
  huyiyangChargeMode: 'sky' | 'direct';
  huyiyangThrowCount: number;
  huyiyangPowderTargets: number;
  huyiyangUltActive: boolean;
  huyiyangUltMode: 'none' | 'sky' | 'direct';
  // Kensei
  kenseiDomainTimer: number;
  kenseiQiStacks: number;
  kenseiParryActive: boolean;
  // Chronos
  chronosTimeStopTimer: number;
  chronosStoredDamageTotal: number;
  chronosGhostReady: boolean;
  chronosRewindHealPreview: number;
  // Nagozae
  nagozaeCloneCount: number;
  nagozaeSwapReady: boolean;
  nagozaeUltActive: boolean;
  // ZhiMing
  zhimingDrawingQ: boolean;
  zhimingDrawTimer: number;
  zhimingDrawBonusPct: number;
  zhimingDragonActive: boolean;
  zhimingDrunkTimer: number;
  zhimingHangoverTimer: number;
  zhimingBreathActive: boolean;
  zhimingBreathEmpowered: boolean;
  zhimingWineTargets: number;
  zhimingMaxFireStacks: number;
  // TFuneon
  tfuneonSmgActive: boolean;
  tfuneonSmgHeat: number;
  tfuneonFortifying: boolean;
  tfuneonRage: number;
  tfuneonEmpoweredTimer: number;
  tfuneonArmorBuffTimer: number;
  tfuneonStance: 'melee' | 'ranged';
  tfuneonReloading: boolean;
  tfuneonAmmo: number;
  tfuneonMaxAmmo: number;
  // Veldris
  veldrisShotCount: number;
  veldrisEmpowered: boolean;
  veldrisMaxMarks: number;
  veldrisMarkedCount: number;
  veldrisSatelliteActive: boolean;
  // Kohano
  kohanoEscapeReady?: boolean;
  kohanoEscapeWindowTimer?: number;
  kohanoBlinkCooldown?: number;
  kohanoUltTimer?: number;
  kohanoChoking?: boolean;
  kohanoChokeChargePct?: number;
  kohanoChokeResistPct?: number;
  kohanoSilenceRemaining?: number;
  kohanoShadowCritTimer?: number;
  /** Shared debuff: local player's Ult [Q] locked out by rival Kohano [E] (2.8s) */
  silencedByKohanoRemaining?: number;
  // Enader
  enaderAmmo?: number;
  enaderMaxAmmo?: number;
  enaderReloading?: boolean;
  enaderReloadTimer?: number;
  enaderCityActive?: boolean;
  enaderNpcAlive?: number;
  enaderNpcTotal?: number;
  enaderStealthTimer?: number;
  enaderSniperActive?: boolean;
  enaderSniperUnlocked?: boolean;
  enaderSniperFireCd?: number;
  enaderNpcSpeedTimer?: number;
  // Takii-ro
  takiiroPassiveStacks?: number;
  takiiroShredRemaining?: number;
  takiiroShredPct?: number;
  takiiroPullWarning?: boolean;
  takiiroRBuffRemaining?: number;
  takiiroRCooldown?: number;
  takiiroSphereIcd?: number;
  takiiroSphereUses?: number;
  takiiroSphereMaxUses?: number;
  takiiroQActive?: boolean;
  takiiroQRemaining?: number;
  takiiroQShield?: number;
  // Support Heroes: Pilera, MS-Capetank, Lortencha
  pileraPylonRemaining?: number;
  pileraObeliskRemaining?: number;
  mscapetankTankRemaining?: number;
  mscapetankTankMaxTimer?: number;
  mscapetankTankCooldown?: number;
  mscapetankTankArmorPct?: number;
  mscapetankTankIntegrity?: 'normal' | 'damaged' | 'critical';
  mscapetankOverloadTimer?: number;
  mscapetankCanDeployTank?: boolean;
  mscapetankWallRemaining?: number;
  mscapetankShieldCharges?: number;
  lortenchaLanternRemaining?: number;
  lortenchaMarkedCount?: number;
  supportHasteRemaining?: number;
  // 4 Legendary Rescue Heroes
  ruanguangSolarShield?: number;
  ruanguangFCooldown?: number;
  ruanguangFState?: 'leap' | 'diving' | null;
  ruanguangComboStep?: number;
  eclipsePinnedCount?: number;
  onuAmmo?: number;
  onuReloadTimer?: number;
  shurunjiStealthTimer?: number;
  astralBlazeCount?: number;
}

/**
 * Builds the polymorphic HUD status pills for the active hero.
 * Preserves exact labels, tones, cssClasses, icons, and display order from legacy HUD JSX.
 */
export function buildHeroStatusPills(s: HeroStatusPillSource): HeroStatusPill[] {
  const pills: HeroStatusPill[] = [];

  switch (s.characterId) {
    case 'centone':
      pills.push({
        id: 'centone.resonance', characterId: 'centone', kind: 'stack',
        label: 'CỘNG HƯỞNG', value: s.centoneResonance ? '+28%' : '4–8 m',
        tone: s.centoneResonance ? 'empowered' : 'default',
        cssClass: s.centoneResonance ? 'empowered' : 'resist', icon: 'sparkle', priority: 10,
      });
      if ((s.centoneHarmonicStacks ?? 0) > 0) {
        pills.push({
          id: 'centone.harmonic', characterId: 'centone', kind: 'stack',
          label: 'HÒA ÂM', value: `${s.centoneHarmonicStacks}/3`, detail: '· VỠ ÂM -1s E',
          tone: (s.centoneHarmonicStacks ?? 0) >= 2 ? 'empowered' : 'default',
          cssClass: (s.centoneHarmonicStacks ?? 0) >= 2 ? 'empowered' : 'resist',
          icon: 'zap', priority: 11,
        });
      }
      if ((s.centoneOverdriveRemaining ?? 0) > 0) {
        pills.push({
          id: 'centone.overdrive', characterId: 'centone', kind: 'timer',
          label: 'QUÁ TẢI [R]', value: `(${s.centoneOverdriveRemaining}s)`, detail: '· +18% TỐC · CỘNG HƯỞNG TOÀN TẦM',
          tone: 'empowered', cssClass: 'aberration', icon: 'sparkle', priority: 12,
        });
      } else if ((s.centoneRCooldown ?? 0) > 0) {
        pills.push({
          id: 'centone.rCd', characterId: 'centone', kind: 'timer',
          label: 'HỒI [R]', value: `(${s.centoneRCooldown}s)`,
          tone: 'default', cssClass: 'resist', icon: 'clock', priority: 12,
        });
      }
      break;
    case 'boeshoko':
      if (s.boeshokoCharge) pills.push({
        id: 'boeshoko.charge', characterId: 'boeshoko', kind: 'timer',
        label: 'TÁ LỰC', value: s.boeshokoCharge.toFixed(1) + 's', detail: 'E/Q +30%',
        tone: 'empowered', cssClass: 'empowered', icon: 'flame', priority: 10,
      });
      break;
    case 'ronin': {
      if (s.roninSwordIntent > 0) {
        pills.push({
          id: 'ronin.swordIntent',
          characterId: 'ronin',
          kind: 'stack',
          label: 'KIẾM Ý',
          value: `${s.roninSwordIntent}/5`,
          tone: 'default',
          cssClass: 'sword-intent',
          icon: 'flame',
          priority: 10,
        });
      }
      if (s.roninDmgResistTimer > 0) {
        pills.push({
          id: 'ronin.dmgResist',
          characterId: 'ronin',
          kind: 'timer',
          label: '-20% ST NHẬN',
          value: `(${s.roninDmgResistTimer}s)`,
          tone: 'default',
          cssClass: 'resist',
          icon: 'shield',
          priority: 11,
        });
      }
      if (s.roninAimingQTimer > 0) {
        pills.push({
          id: 'ronin.aimingQ',
          characterId: 'ronin',
          kind: 'timer',
          label: 'VẠN KIẾM',
          value: `(${s.roninAimingQTimer}s)`,
          detail: '· CLICK/Q PHÓNG 15 KIẾM',
          tone: 'aberration',
          cssClass: 'aberration',
          icon: 'sword',
          priority: 12,
        });
      }
      if (s.roninSpeedBoostTimer > 0) {
        pills.push({
          id: 'ronin.speedBoost',
          characterId: 'ronin',
          kind: 'timer',
          label: 'SONG KIẾM Ý · +15% TỐC',
          value: `(${s.roninSpeedBoostTimer}s)`,
          tone: 'default',
          cssClass: 'resist',
          icon: 'sparkle',
          priority: 13,
        });
      }
      break;
    }

    case 'alkone': {
      if (s.alkoneBloodRageTimer > 0) {
        pills.push({
          id: 'alkone.bloodRage',
          characterId: 'alkone',
          kind: 'timer',
          label: 'HUYẾT NỘ',
          value: `(${s.alkoneBloodRageTimer}s)`,
          detail: `· NỘ ${s.alkoneRageStacks}${s.alkoneRageStacks >= 6 ? ' 🔥 100% CRIT' : '/6'}`,
          tone: 'empowered',
          cssClass: 'blood-rage',
          icon: 'flame',
          priority: 20,
        });
      }
      if (s.alkoneBasicStrikes > 0 && s.alkoneBloodRageTimer <= 0) {
        pills.push({
          id: 'alkone.basicStrikes',
          characterId: 'alkone',
          kind: 'stack',
          label: 'NHỊP DAO',
          value: `${s.alkoneBasicStrikes}/5`,
          tone: 'default',
          cssClass: 'daggers',
          icon: 'sword',
          priority: 21,
        });
      }
      if (s.alkoneActiveDaggers > 0) {
        pills.push({
          id: 'alkone.daggers',
          characterId: 'alkone',
          kind: 'stack',
          label: 'PHI ĐAO',
          value: `${s.alkoneDaggersCollected}/3`,
          detail: `(${s.alkoneDaggerTimer}s) · [R] TỐC BIẾN`,
          tone: 'default',
          cssClass: 'daggers',
          icon: 'zap',
          priority: 22,
        });
      }
      if (s.alkoneEmpoweredStabReady) {
        pills.push({
          id: 'alkone.stabReady',
          characterId: 'alkone',
          kind: 'toggle',
          label: 'CLICK / J · CHÍCH CƯỜNG HÓA',
          tone: 'empowered',
          cssClass: 'stab-ready',
          icon: 'sword',
          priority: 23,
        });
      }
      if (s.alkoneBloodEdgeTimer > 0) {
        pills.push({
          id: 'alkone.bloodEdge',
          characterId: 'alkone',
          kind: 'timer',
          label: 'HUYẾT NHÃN',
          value: `(${s.alkoneBloodEdgeTimer}s)`,
          detail: '· +20% ST VẬT LÝ',
          tone: 'empowered',
          cssClass: 'empowered',
          icon: 'flame',
          priority: 24,
        });
      }
      break;
    }

    case 'denrai': {
      if (s.denraiStealthTimer > 0) {
        pills.push({
          id: 'denrai.stealth',
          characterId: 'denrai',
          kind: 'timer',
          label: 'TÀNG HÌNH',
          value: `(${s.denraiStealthTimer}s)`,
          tone: 'stealth',
          cssClass: 'stealth',
          icon: 'eye',
          priority: 30,
        });
      }
      if (s.denraiFocusTimer > 0) {
        pills.push({
          id: 'denrai.focus',
          characterId: 'denrai',
          kind: 'timer',
          label: 'TIÊU ĐIỂM',
          value: `(${s.denraiFocusTimer}s)`,
          detail: '· BẮN XUYÊN KHIÊN',
          tone: 'empowered',
          cssClass: 'empowered',
          icon: 'sparkle',
          priority: 31,
        });
      }
      break;
    }

    case 'chind': {
      if (s.chindAberrationActive) {
        pills.push({
          id: 'chind.aberrant',
          characterId: 'chind',
          kind: 'toggle',
          label: 'DỊ THỂ · +15% ST · -10% CD',
          tone: 'aberration',
          cssClass: 'aberration',
          icon: 'sparkle',
          priority: 40,
        });
      }
      if (s.chindAimingE) {
        pills.push({
          id: 'chind.aimE',
          characterId: 'chind',
          kind: 'timer',
          label: 'RADAR',
          value: `(${s.chindAimTimer}s)`,
          detail: '· CLICK/E PHÓNG XÍCH',
          tone: 'aberration',
          cssClass: 'chind-radar',
          icon: 'crosshair',
          priority: 41,
        });
      }
      if (s.chindSubstituteTimer > 0) {
        pills.push({
          id: 'chind.substitute',
          characterId: 'chind',
          kind: 'timer',
          label: 'THẾ THÂN',
          value: `(${s.chindSubstituteTimer}s)`,
          tone: 'default',
          cssClass: 'sakura-sub',
          icon: 'shield',
          priority: 42,
        });
      }
      if (s.chindSwordMode) {
        pills.push({
          id: 'chind.swordMode',
          characterId: 'chind',
          kind: 'stack',
          label: 'HOA ANH ĐÀO',
          value: `(${s.chindBlossomPetals})`,
          detail: `· [LMB] CRIT | [RMB] BIẾN HOA${s.chindPetalRecallActive ? ' · [F] GỌI HOA' : ''}`,
          tone: 'default',
          cssClass: 'sakura-sword',
          icon: 'sword',
          priority: 43,
        });
      }
      if (s.chindBleedMarksMax > 0 || s.chindWeakenedEnemies > 0) {
        const parts: string[] = [];
        if (s.chindBleedMarksMax > 0) parts.push(`VẾT CẮT ${s.chindBleedMarksMax}/7`);
        if (s.chindWeakenedEnemies > 0) parts.push(`${s.chindWeakenedEnemies} ĐỊCH SUY YẾU -30%`);
        const highBleed = s.chindBleedMarksMax >= 5;
        pills.push({
          id: 'chind.bleed',
          characterId: 'chind',
          kind: 'stack',
          label: parts.join(' · '),
          tone: highBleed ? 'empowered' : 'danger',
          cssClass: highBleed ? 'empowered' : 'venom-danger',
          icon: 'flame',
          priority: 44,
        });
      }
      break;
    }

    case 'aether': {
      if (s.aetherBeamTimer > 0) {
        pills.push({
          id: 'aether.beam',
          characterId: 'aether',
          kind: 'timer',
          label: 'LÔI QUANG 360°',
          value: `(${s.aetherBeamTimer}s)`,
          detail: '· GIỮ LMB XOAY',
          tone: 'aberration',
          cssClass: 'aberration',
          icon: 'zap',
          priority: 50,
        });
      }
      if (s.aetherStormTimer > 0) {
        pills.push({
          id: 'aether.storm',
          characterId: 'aether',
          kind: 'timer',
          label: 'BÃO SÉT',
          value: `(${s.aetherStormTimer}s)`,
          detail: `· ${s.aetherAltitudeMeters}m · [W/S] BAY`,
          tone: 'aberration',
          cssClass: 'aberration',
          icon: 'sparkle',
          priority: 51,
        });
      }
      break;
    }

    case 'kazetsu': {
      const primed = s.kazetsuWindPrimedTimer > 0;
      const midWind = s.kazetsuWind >= 50;
      pills.push({
        id: 'kazetsu.wind',
        characterId: 'kazetsu',
        kind: primed ? 'timer' : 'gauge',
        label: primed ? 'PHONG KHAI' : 'PHONG LỰC',
        value: primed ? `(${s.kazetsuWindPrimedTimer}s)` : `${s.kazetsuWind}/100`,
        detail: primed ? '· ĐÁNH PHÓNG LỐC' : midWind ? '(+8% TỐC)' : undefined,
        tone: primed ? 'empowered' : midWind ? 'buff' : 'default',
        cssClass: primed ? 'empowered' : midWind ? 'resist' : undefined,
        icon: 'wind',
        priority: 60,
      });
      if (s.kazetsuStormActive) {
        pills.push({
          id: 'kazetsu.storm',
          characterId: 'kazetsu',
          kind: 'toggle',
          label: 'CUỒNG PHONG CỬU THIÊN',
          tone: 'empowered',
          cssClass: 'empowered',
          icon: 'sparkle',
          priority: 61,
        });
      }
      if (s.kazetsuPostQSpeedTimer > 0) {
        pills.push({
          id: 'kazetsu.postQ',
          characterId: 'kazetsu',
          kind: 'timer',
          label: 'HẬU PHONG · +15% TỐC',
          value: `(${s.kazetsuPostQSpeedTimer}s)`,
          tone: 'default',
          cssClass: 'resist',
          icon: 'wind',
          priority: 62,
        });
      }
      break;
    }

    case 'gnyx': {
      const respawning = s.gnyxPuppetRespawnTimer > 0;
      const holding = s.gnyxPuppetMode === 'hold';
      pills.push({
        id: 'gnyx.puppet',
        characterId: 'gnyx',
        kind: respawning ? 'timer' : 'gauge',
        label: respawning ? 'RỐI TÁI SINH' : 'RỐI',
        value: respawning
          ? `${s.gnyxPuppetRespawnTimer}s`
          : `${s.gnyxPuppetHp}/${s.gnyxPuppetMaxHp} HP`,
        detail: respawning ? undefined : `· ${holding ? 'GIỮ CHỖ' : 'THEO'} [R]`,
        tone: respawning ? 'danger' : holding ? 'empowered' : 'default',
        cssClass: respawning ? 'venom-danger' : holding ? 'empowered' : 'resist',
        icon: 'users',
        priority: 70,
      });
      if (s.gnyxChainPullTimer > 0) {
        pills.push({
          id: 'gnyx.chain',
          characterId: 'gnyx',
          kind: 'timer',
          label: 'CHUYỀN CHỈ',
          value: `(${s.gnyxChainPullTimer}s)`,
          detail: '· [E] MIỄN CD (+30%)',
          tone: 'empowered',
          cssClass: 'empowered',
          icon: 'zap',
          priority: 71,
        });
      }
      if (s.gnyxStageTimer > 0) {
        pills.push({
          id: 'gnyx.stage',
          characterId: 'gnyx',
          kind: 'timer',
          label: 'SÂN KHẤU RỐI',
          value: `(${s.gnyxStageTimer}s)`,
          detail: `· ${s.gnyxLinkedCount} ĐỊCH (LAN 62%)`,
          tone: 'aberration',
          cssClass: 'aberration',
          icon: 'sparkle',
          priority: 72,
        });
      }
      break;
    }

    case 'juraen': {
      const formLabel =
        s.juraenForm === 'cannon'
          ? 'PHÁO'
          : s.juraenHasLance
          ? 'THƯƠNG'
          : 'DAO (MẤT GIÁO)';
      const suffix = !s.juraenHasLance
        ? ' · NHẶT GIÁO / [R]'
        : s.juraenOverheatTimer > 0
        ? ` (QUÁ NHIỆT ${s.juraenOverheatTimer}s)`
        : s.juraenHeat >= 60
        ? ' (+15% PHÁO)'
        : '';
      const danger = !s.juraenHasLance || s.juraenOverheatTimer > 0;
      const hot = s.juraenHeat >= 60;
      pills.push({
        id: 'juraen.form',
        characterId: 'juraen',
        kind: 'gauge',
        label: formLabel,
        detail: `· ĐẠN ${s.juraenAmmo}/${s.juraenMaxAmmo} · NHIỆT ${s.juraenHeat}%${suffix}`,
        tone: danger ? 'danger' : hot ? 'empowered' : 'default',
        cssClass: danger ? 'venom-danger' : hot ? 'empowered' : 'resist',
        icon: 'crosshair',
        priority: 80,
      });
      if (s.juraenAimingE) {
        pills.push({
          id: 'juraen.aimE',
          characterId: 'juraen',
          kind: 'toggle',
          label: 'E / ĐÁNH ĐỂ BỔ · +50% TẦM NHÌN',
          detail: '· ĐỠ / NÉ ĐỂ HỦY',
          tone: 'empowered',
          cssClass: 'empowered',
          icon: 'crosshair',
          priority: 81,
        });
      }
      if (s.juraenLeapAttackSpeedTimer > 0) {
        pills.push({
          id: 'juraen.leap-haste',
          characterId: 'juraen',
          kind: 'timer',
          label: '+25% TỐC ĐÁNH',
          value: `(${s.juraenLeapAttackSpeedTimer}s)`,
          tone: 'empowered',
          cssClass: 'empowered',
          icon: 'flame',
          priority: 82,
        });
      }
      if (s.juraenAimingQ) {
        pills.push({
          id: 'juraen.aimQ',
          characterId: 'juraen',
          kind: 'timer',
          label: 'PHI GIÁO',
          value: `(${s.juraenAimQTimer}s)`,
          detail: '· ĐÁNH ĐỂ PHI · Q ĐỂ HỦY',
          tone: 'aberration',
          cssClass: 'aberration',
          icon: 'flame',
          priority: 82,
        });
      }
      break;
    }

    case 'mujinkafu': {
      const lowMana = s.mujinkafuMana < 14;
      pills.push({
        id: 'mujinkafu.mana',
        characterId: 'mujinkafu',
        kind: 'gauge',
        label: lowMana ? 'HẾT KIẾM KHÍ' : 'KIẾM KHÍ',
        value: lowMana
          ? `(${s.mujinkafuMana}/${s.mujinkafuMaxMana})`
          : `${s.mujinkafuMana}/${s.mujinkafuMaxMana}`,
        detail: lowMana ? '· [R] TRA KIẾM' : undefined,
        tone: lowMana ? 'danger' : 'default',
        cssClass: lowMana ? 'venom-danger' : 'resist',
        icon: 'zap',
        priority: 90,
      });
      if (s.mujinkafuTotalMarks > 0) {
        const perfect = s.mujinkafuPerfectSheatheReady;
        pills.push({
          id: 'mujinkafu.marks',
          characterId: 'mujinkafu',
          kind: 'stack',
          label: perfect
            ? `NHẤT THIỂM · [R] NGAY (${s.mujinkafuTotalMarks} VẾT · +25%)`
            : `VẾT TRẢM ${s.mujinkafuTotalMarks} · [R] KÍCH NỔ`,
          tone: perfect ? 'empowered' : 'default',
          cssClass: perfect ? 'empowered' : 'resist',
          icon: 'sword',
          priority: 91,
        });
      }
      if (s.mujinkafuAfterimageTimer > 0) {
        pills.push({
          id: 'mujinkafu.afterimage',
          characterId: 'mujinkafu',
          kind: 'timer',
          label: 'ẢNH KIẾM',
          value: `(${s.mujinkafuAfterimageTimer}s)`,
          detail: '· [E] CẮT VỀ',
          tone: 'empowered',
          cssClass: 'empowered',
          icon: 'zap',
          priority: 92,
        });
      }
      if (s.mujinkafuDrawingQ) {
        pills.push({
          id: 'mujinkafu.drawQ',
          characterId: 'mujinkafu',
          kind: 'timer',
          label: 'VÔ HÌNH TRẢM',
          value: `(${s.mujinkafuDrawTimer}s)`,
          detail: `· ${s.mujinkafuDrawStrokes}/9 NÉT · [R/RMB] CHÉM`,
          tone: 'aberration',
          cssClass: 'aberration',
          icon: 'sparkle',
          priority: 93,
        });
      }
      break;
    }

    case 'takayo': {
      if (s.takayoRobotTimer > 0) {
        pills.push({
          id: 'takayo.robot',
          characterId: 'takayo',
          kind: 'timer',
          label: 'ROBOT',
          value: `(${s.takayoRobotTimer}s)`,
          detail: '· +60 GIÁP · +55% ST · [E] TÊN LỬA',
          tone: 'aberration',
          cssClass: 'aberration',
          icon: 'shield',
          priority: 100,
        });
      }
      if (s.takayoVisionTimer > 0 && s.takayoRobotTimer <= 0) {
        pills.push({
          id: 'takayo.vision',
          characterId: 'takayo',
          kind: 'timer',
          label: 'TẦM NHÌN +20%',
          value: `(${s.takayoVisionTimer}s)`,
          detail: `· ${s.takayoDebuffedEnemies} ĐỊCH GIẢM ATK`,
          tone: 'default',
          cssClass: 'resist',
          icon: 'sparkle',
          priority: 102,
        });
      }
      break;
    }

    case 'oceanor': {
      if (s.oceanorSharkActive) {
        pills.push({
          id: 'oceanor.shark',
          characterId: 'oceanor',
          kind: 'toggle',
          label:
            s.oceanorSharkPhase === 'outbound'
              ? 'CÁ MẬP TRẮNG LAO TỚI (250% ATK)'
              : 'KÉO ĐỊCH → ĐINH BA & SÉT',
          tone: 'empowered',
          cssClass: 'empowered',
          icon: 'flame',
          priority: 110,
        });
      }
      if (s.oceanorSoakedCount > 0) {
        pills.push({
          id: 'oceanor.soaked',
          characterId: 'oceanor',
          kind: 'stack',
          label: `THỦY ẤN: ${s.oceanorSoakedCount} ĐỊCH (+15% ST E)`,
          tone: 'default',
          cssClass: 'resist',
          icon: 'zap',
          priority: 111,
        });
      }
      break;
    }

    case 'huyiyang': {
      if (s.huyiyangChargingQ) {
        pills.push({
          id: 'huyiyang.charge',
          characterId: 'huyiyang',
          kind: 'gauge',
          label: 'CĂN LỰC',
          value: `${s.huyiyangChargePower}%`,
          detail: `(${s.huyiyangChargeMode === 'sky' ? 'TRỜI' : 'NGANG'}) · THẢ NÉM | RMB/ESC HỦY`,
          tone: 'aberration',
          cssClass: 'aberration',
          icon: 'flame',
          priority: 120,
        });
      } else {
        const tripleReady = s.huyiyangThrowCount >= 2;
        pills.push({
          id: 'huyiyang.throw',
          characterId: 'huyiyang',
          kind: 'stack',
          label: tripleReady
            ? 'TAM LIÊN PHÁO SẴN SÀNG (3 PHÁO)'
            : `PHÁO ĐỎ ${s.huyiyangThrowCount}/2 · NGÒI NỔ: ${s.huyiyangPowderTargets} ĐỊCH`,
          tone: tripleReady ? 'empowered' : 'default',
          cssClass: tripleReady ? 'empowered' : 'resist',
          icon: 'flame',
          priority: 121,
        });
      }
      if (s.huyiyangUltActive) {
        pills.push({
          id: 'huyiyang.ult',
          characterId: 'huyiyang',
          kind: 'toggle',
          label: s.huyiyangUltMode === 'direct' ? 'LONG PHÁO CÔNG PHÁ' : 'PHÁO HOA CỬU THIÊN',
          tone: 'aberration',
          cssClass: 'aberration',
          icon: 'sparkle',
          priority: 122,
        });
      }
      break;
    }

    case 'kensei': {
      if (s.kenseiDomainTimer > 0) {
        pills.push({
          id: 'kensei.domain',
          characterId: 'kensei',
          kind: 'timer',
          label: 'KIẾM VỰC',
          value: `(${s.kenseiDomainTimer}s)`,
          detail: '· PARRY 0.4s · ẢO ẢNH KIẾM',
          tone: 'aberration',
          cssClass: 'aberration',
          icon: 'sword',
          priority: 130,
        });
      }
      if (s.kenseiQiStacks > 0 || s.kenseiParryActive) {
        pills.push({
          id: 'kensei.qi',
          characterId: 'kensei',
          kind: s.kenseiParryActive ? 'toggle' : 'stack',
          label: s.kenseiParryActive
            ? 'TUYỆT PHẢN · CHẶN 100% ST'
            : `KIẾM KHÍ ${s.kenseiQiStacks}/3 (+35% ST)`,
          tone: s.kenseiParryActive ? 'empowered' : 'default',
          cssClass: s.kenseiParryActive ? 'empowered' : 'resist',
          icon: 'shield',
          priority: 131,
        });
      }
      break;
    }

    case 'chronos': {
      if (s.chronosTimeStopTimer > 0) {
        pills.push({
          id: 'chronos.timestop',
          characterId: 'chronos',
          kind: 'timer',
          label: 'ĐÓNG BĂNG',
          value: `(${s.chronosTimeStopTimer}s)`,
          detail: `· TÍCH TRỮ ${s.chronosStoredDamageTotal} ST (+25%)`,
          tone: 'aberration',
          cssClass: 'aberration',
          icon: 'clock',
          priority: 140,
        });
      }
      if (s.chronosGhostReady && s.chronosTimeStopTimer <= 0) {
        const hasHeal = s.chronosRewindHealPreview > 0;
        pills.push({
          id: 'chronos.ghost',
          characterId: 'chronos',
          kind: 'toggle',
          label: 'BÓNG 3.5s · [E] TUA VỀ',
          detail: hasHeal ? `(+${s.chronosRewindHealPreview} HP)` : undefined,
          tone: hasHeal ? 'empowered' : 'default',
          cssClass: hasHeal ? 'empowered' : 'resist',
          icon: 'clock',
          priority: 141,
        });
      }
      break;
    }

    case 'nagozae': {
      pills.push({
        id: 'nagozae.clone',
        characterId: 'nagozae',
        kind: 'stack',
        label: s.nagozaeSwapReady
          ? `BÓNG ${s.nagozaeCloneCount}/3 · [E] HOÁN VỊ NỔ`
          : `PHÂN THÂN ${s.nagozaeCloneCount}/3 (45% ST)`,
        tone: s.nagozaeSwapReady ? 'empowered' : 'default',
        cssClass: s.nagozaeSwapReady ? 'empowered' : 'resist',
        icon: 'ghost',
        priority: 150,
      });
      if (s.nagozaeUltActive) {
        pills.push({
          id: 'nagozae.ult',
          characterId: 'nagozae',
          kind: 'toggle',
          label: 'BÁCH ẢNH LOẠN TRẢM (6 NHÁT X)',
          tone: 'aberration',
          cssClass: 'aberration',
          icon: 'sparkle',
          priority: 151,
        });
      }
      break;
    }

    case 'zhiming': {
      if (s.zhimingDrawingQ) {
        pills.push({
          id: 'zhiming.drawQ',
          characterId: 'zhiming',
          kind: 'timer',
          label: 'VẼ RỒNG',
          value: `(${s.zhimingDrawTimer}s)`,
          detail: `· +${s.zhimingDrawBonusPct}% · [R/RMB] PHÓNG`,
          tone: 'aberration',
          cssClass: 'aberration',
          icon: 'flame',
          priority: 160,
        });
      }
      if (s.zhimingDragonActive) {
        pills.push({
          id: 'zhiming.dragon',
          characterId: 'zhiming',
          kind: 'toggle',
          label: 'LONG ĐẠO CỬU THIÊN',
          tone: 'aberration',
          cssClass: 'aberration',
          icon: 'flame',
          priority: 161,
        });
      }
      if (s.zhimingDrunkTimer > 0) {
        pills.push({
          id: 'zhiming.drunk',
          characterId: 'zhiming',
          kind: 'timer',
          label: 'TÚY KIẾM',
          value: `(${s.zhimingDrunkTimer}s)`,
          detail: '· +28% TĐ · [E] THỔI LỬA',
          tone: 'empowered',
          cssClass: 'empowered',
          icon: 'flame',
          priority: 162,
        });
      }
      if (s.zhimingHangoverTimer > 0) {
        pills.push({
          id: 'zhiming.hangover',
          characterId: 'zhiming',
          kind: 'timer',
          label: 'NGẤM RƯỢU',
          value: `(${s.zhimingHangoverTimer}s)`,
          detail: '· -30% TỐC',
          tone: 'danger',
          cssClass: 'venom-danger',
          icon: 'sparkle',
          priority: 163,
        });
      }
      if (!s.zhimingDrawingQ) {
        const empowered = s.zhimingMaxFireStacks >= 4 || s.zhimingBreathActive;
        const label = s.zhimingBreathActive
          ? s.zhimingBreathEmpowered
            ? 'TỬU HỎA CỰC ĐẠI (+65% ST)'
            : 'PHUN LỬA ĐẠO · QUÉT CHUỘT'
          : `TỬU ĐỘC ${s.zhimingWineTargets} · HỎA ĐẠO ${s.zhimingMaxFireStacks}/6 (+${s.zhimingMaxFireStacks * 12}%) · [NHẢY+E]`;
        pills.push({
          id: 'zhiming.fireWine',
          characterId: 'zhiming',
          kind: s.zhimingBreathActive ? 'toggle' : 'stack',
          label,
          tone: empowered ? 'empowered' : 'default',
          cssClass: empowered ? 'empowered' : 'resist',
          icon: 'flame',
          priority: 164,
        });
      }
      break;
    }

    case 'tfuneon': {
      if (s.tfuneonSmgActive) {
        pills.push({
          id: 'tfuneon.smg',
          characterId: 'tfuneon',
          kind: 'gauge',
          label: `TIỂU LIÊN Q · NHIỆT ${s.tfuneonSmgHeat}% (+20% XUYÊN GIÁP)`,
          tone: 'aberration',
          cssClass: 'aberration',
          icon: 'flame',
          priority: 170,
        });
      }
      if (s.tfuneonFortifying) {
        pills.push({
          id: 'tfuneon.fortify',
          characterId: 'tfuneon',
          kind: 'toggle',
          label: `THỦ SWAT (-55% ST · PHẢN 15%) · ỨC CHẾ ${s.tfuneonRage}/100`,
          tone: 'empowered',
          cssClass: 'empowered',
          icon: 'shield',
          priority: 171,
        });
      }
      if (s.tfuneonEmpoweredTimer > 0) {
        pills.push({
          id: 'tfuneon.empowered',
          characterId: 'tfuneon',
          kind: 'timer',
          label: 'ỨC CHẾ',
          value: `(${s.tfuneonEmpoweredTimer}s)`,
          detail: '· +30% ST E/Q',
          tone: 'aberration',
          cssClass: 'aberration',
          icon: 'zap',
          priority: 172,
        });
      }
      if (s.tfuneonArmorBuffTimer > 0) {
        pills.push({
          id: 'tfuneon.armor',
          characterId: 'tfuneon',
          kind: 'timer',
          label: '+25% GIÁP',
          value: `(${s.tfuneonArmorBuffTimer}s)`,
          tone: 'default',
          cssClass: 'resist',
          icon: 'shield',
          priority: 173,
        });
      }
      if (!s.tfuneonSmgActive) {
        const melee = s.tfuneonStance === 'melee';
        const label = melee
          ? `CẬN CHIẾN (-22% ST) · ỨC CHẾ ${s.tfuneonRage}/100 · [GIỮ E/R]`
          : `SÚNG TRƯỜNG ${s.tfuneonReloading ? 'NẠP...' : `${s.tfuneonAmmo}/${s.tfuneonMaxAmmo}`} · ỨC CHẾ ${s.tfuneonRage}/100 · [GIỮ E/R]`;
        pills.push({
          id: 'tfuneon.stance',
          characterId: 'tfuneon',
          kind: 'gauge',
          label,
          tone: melee ? 'default' : 'empowered',
          cssClass: melee ? 'resist' : 'empowered',
          icon: 'shield',
          priority: 174,
        });
      }
      break;
    }

    case 'veldris': {
      if (s.veldrisSatelliteActive) {
        pills.push({
          id: 'veldris.satellite',
          characterId: 'veldris',
          kind: 'toggle',
          label: 'VỆ TINH NHẬT THỰC ĐANG KHÓA',
          tone: 'aberration',
          cssClass: 'aberration',
          icon: 'crosshair',
          priority: 180,
        });
      }
      pills.push({
        id: 'veldris.shot',
        characterId: 'veldris',
        kind: s.veldrisEmpowered ? 'toggle' : 'stack',
        label: s.veldrisEmpowered
          ? 'MŨI TÊN XUYÊN GIÁP SẴN SÀNG'
          : `ĐẾM TIÊU ĐIỂM ${s.veldrisShotCount}/2 · >5M (+ST)`,
        tone: s.veldrisEmpowered ? 'empowered' : 'default',
        cssClass: s.veldrisEmpowered ? 'empowered' : 'resist',
        icon: 'crosshair',
        priority: 181,
      });
      if (s.veldrisMaxMarks > 0) {
        pills.push({
          id: 'veldris.marks',
          characterId: 'veldris',
          kind: 'stack',
          label: `TIÊU ĐIỂM ${s.veldrisMaxMarks}/3`,
          detail: `· ${s.veldrisMarkedCount} MỤC TIÊU`,
          tone: s.veldrisMaxMarks >= 2 ? 'empowered' : 'default',
          cssClass: s.veldrisMaxMarks >= 2 ? 'empowered' : 'resist',
          icon: 'sparkle',
          priority: 182,
        });
      }
      break;
    }

    case 'kohano': {
      if ((s.kohanoUltTimer ?? 0) > 0) {
        pills.push({
          id: 'kohano.ult',
          characterId: 'kohano',
          kind: 'timer',
          label: 'SĂN LẺ 1v1',
          value: `(${s.kohanoUltTimer}s)`,
          detail: '· +25% TỐC · +20% KHÁNG CC',
          tone: 'empowered',
          cssClass: 'aberration',
          icon: 'zap',
          priority: 190,
        });
      }
      if (s.kohanoChoking) {
        pills.push({
          id: 'kohano.choke',
          characterId: 'kohano',
          kind: 'gauge',
          label: `SIẾT CỔ 1v1 · LỰC ${s.kohanoChokeChargePct ?? 0}%`,
          detail: `· KHÁNG ${s.kohanoChokeResistPct ?? 0}%`,
          tone: 'danger',
          cssClass: 'empowered',
          icon: 'flame',
          priority: 191,
        });
      }
      if ((s.kohanoShadowCritTimer ?? 0) > 0) {
        pills.push({
          id: 'kohano.shadowCrit',
          characterId: 'kohano',
          kind: 'timer',
          label: 'BƯỚC HẺM ĐÊM · 100% CRIT',
          value: `(${s.kohanoShadowCritTimer}s)`,
          tone: 'empowered',
          cssClass: 'stab-ready',
          icon: 'sparkle',
          priority: 192,
        });
      }
      if (s.kohanoEscapeReady) {
        pills.push({
          id: 'kohano.escape',
          characterId: 'kohano',
          kind: 'timer',
          label: '[R] THOÁT THÂN',
          value: `(${s.kohanoEscapeWindowTimer ?? 0}s)`,
          tone: 'empowered',
          cssClass: 'stab-ready',
          icon: 'sparkle',
          priority: 193,
        });
      }
      if ((s.kohanoSilenceRemaining ?? 0) > 0) {
        pills.push({
          id: 'kohano.silence',
          characterId: 'kohano',
          kind: 'timer',
          label: 'KHÓA ULTI ĐỊCH [Q]',
          value: `(${s.kohanoSilenceRemaining}s)`,
          tone: 'danger',
          cssClass: 'venom-danger',
          icon: 'shield',
          priority: 194,
        });
      }
      break;
    }

    case 'enader': {
      if (s.enaderCityActive) {
        pills.push({
          id: 'enader.city',
          characterId: 'enader',
          kind: 'stack',
          label: 'ẢO ẢNH THÀNH PHỐ',
          value: `${s.enaderNpcAlive ?? 0}/${s.enaderNpcTotal ?? 10} NPC`,
          detail: `· +14% TỐC · NẠP -30% · +40% TẦM NHÌN${s.enaderSniperUnlocked ? ' · [R] ĐỔI SÚNG' : ''}`,
          tone: 'empowered',
          cssClass: 'aberration',
          icon: 'shield',
          priority: 200,
        });
      }
      if ((s.enaderNpcSpeedTimer ?? 0) > 0) {
        pills.push({
          id: 'enader.npcSpeed',
          characterId: 'enader',
          kind: 'timer',
          label: 'BÓNG ĐÔ THỊ · +12% TỐC',
          value: `(${s.enaderNpcSpeedTimer}s)`,
          tone: 'empowered',
          cssClass: 'resist',
          icon: 'sparkle',
          priority: 201,
        });
      }
      if (s.enaderSniperActive) {
        pills.push({
          id: 'enader.sniper',
          characterId: 'enader',
          kind: 'toggle',
          label: 'SCOUTER SNIPER',
          value: (s.enaderSniperFireCd ?? 0) > 0 ? `(${s.enaderSniperFireCd}s)` : 'SẴN SÀNG',
          tone: 'empowered',
          cssClass: 'empowered',
          icon: 'crosshair',
          priority: 202,
        });
      } else {
        pills.push({
          id: 'enader.ammo',
          characterId: 'enader',
          kind: 'gauge',
          label: s.enaderReloading ? `NẠP ĐẠN (${s.enaderReloadTimer ?? 0}s)` : `SÚNG LỤC ${s.enaderAmmo ?? 8}/${s.enaderMaxAmmo ?? 8}`,
          tone: s.enaderReloading ? 'danger' : 'default',
          cssClass: 'resist',
          icon: 'crosshair',
          priority: 203,
        });
      }
      break;
    }

    case 'takiiro': {
      if (s.takiiroQActive) {
        pills.push({
          id: 'takiiro.meteorQ',
          characterId: 'takiiro',
          kind: 'timer',
          label: 'THIÊN THẠCH [Q] · +55% TẦM NHÌN',
          value: `(${s.takiiroQRemaining ?? 0}s)`,
          detail: (s.takiiroQShield ?? 0) > 0 ? `· KHIÊN ${s.takiiroQShield} HP` : '· KHÔNG BẤT TỬ',
          tone: 'empowered',
          cssClass: 'aberration',
          icon: 'sparkle',
          priority: 205,
        });
      }
      if ((s.takiiroRBuffRemaining ?? 0) > 0) {
        pills.push({
          id: 'takiiro.spatialR',
          characterId: 'takiiro',
          kind: 'timer',
          label: 'LỰC TRƯỜNG [R] · QUYỀN KHÔNG GIAN',
          value: `(${s.takiiroRBuffRemaining}s)`,
          detail: '· +12% TỐC ĐÁNH',
          tone: 'empowered',
          cssClass: 'empowered',
          icon: 'zap',
          priority: 206,
        });
        const uses = s.takiiroSphereUses ?? 0;
        const maxUses = s.takiiroSphereMaxUses ?? 2;
        const icd = s.takiiroSphereIcd ?? 0;
        pills.push({
          id: 'takiiro.sphereIcd',
          characterId: 'takiiro',
          kind: icd > 0 ? 'timer' : 'stack',
          label: 'QUẢ CẦU ĐÁ [R]',
          value: uses >= maxUses ? `${uses}/${maxUses} HẾT` : icd > 0 ? `(${icd}s)` : `SẴN SÀNG ${uses}/${maxUses}`,
          tone: uses < maxUses && icd <= 0 ? 'empowered' : 'default',
          cssClass: uses < maxUses && icd <= 0 ? 'stab-ready' : 'resist',
          icon: 'flame',
          priority: 207,
        });
      } else if ((s.takiiroRCooldown ?? 0) > 0) {
        pills.push({
          id: 'takiiro.rCooldown',
          characterId: 'takiiro',
          kind: 'timer',
          label: 'HỒI LỰC TRƯỜNG [R]',
          value: `(${s.takiiroRCooldown}s)`,
          tone: 'default',
          cssClass: 'resist',
          icon: 'clock',
          priority: 207,
        });
      }
      if (s.takiiroPullWarning) {
        pills.push({
          id: 'takiiro.pullWarn',
          characterId: 'takiiro',
          kind: 'toggle',
          label: 'ẤN KÉO [E] · GHIM CRIT 100%',
          tone: 'empowered',
          cssClass: 'stab-ready',
          icon: 'crosshair',
          priority: 208,
        });
      }
      if ((s.takiiroShredRemaining ?? 0) > 0) {
        const pct = Math.round((s.takiiroShredPct ?? 0.12) * 100);
        pills.push({
          id: 'takiiro.shred',
          characterId: 'takiiro',
          kind: 'timer',
          label: `PHÁ GIÁP & KHÁNG -${pct}%`,
          value: `(${s.takiiroShredRemaining}s)`,
          tone: 'danger',
          cssClass: 'venom-danger',
          icon: 'shield',
          priority: 209,
        });
      }
      if ((s.takiiroPassiveStacks ?? 0) > 0) {
        pills.push({
          id: 'takiiro.stacks',
          characterId: 'takiiro',
          kind: 'stack',
          label: 'XIỀNG TRỌNG LỰC',
          value: `${s.takiiroPassiveStacks}/6`,
          tone: (s.takiiroPassiveStacks ?? 0) >= 4 ? 'empowered' : 'default',
          cssClass: (s.takiiroPassiveStacks ?? 0) >= 4 ? 'empowered' : 'resist',
          icon: 'sparkle',
          priority: 210,
        });
      }
      break;
    }

    case 'pilera': {
      if ((s.pileraPylonRemaining ?? 0) > 0) {
        pills.push({
          id: 'pilera.pylon',
          characterId: 'pilera',
          kind: 'timer',
          label: 'TRỤ HỘ MỆNH [E]',
          value: `(${s.pileraPylonRemaining}s)`,
          detail: '· HỒI MÁU & KHIÊN ĐỒNG ĐỘI',
          tone: 'buff',
          cssClass: 'empowered',
          icon: 'sparkle',
          priority: 211,
        });
      }
      if ((s.pileraObeliskRemaining ?? 0) > 0) {
        pills.push({
          id: 'pilera.obelisk',
          characterId: 'pilera',
          kind: 'timer',
          label: 'ĐÀI THÁNH TƯỢNG [Q]',
          value: `(${s.pileraObeliskRemaining}s)`,
          detail: '· THANH TẨY & BẢO HỘ',
          tone: 'empowered',
          cssClass: 'aberration',
          icon: 'shield',
          priority: 210,
        });
      }
      break;
    }

    case 'mscapetank': {
      const inTank = (s.mscapetankTankRemaining ?? 0) > 0;
      const armorPct = Math.round(s.mscapetankTankArmorPct ?? 100);
      const integrity = s.mscapetankTankIntegrity ?? 'normal';
      const overload = s.mscapetankOverloadTimer ?? 0;
      const tankCd = s.mscapetankTankCooldown ?? 0;
      if (inTank) {
        if (overload > 0) {
          pills.push({
            id: 'mscapetank.overload',
            characterId: 'mscapetank',
            kind: 'timer',
            label: 'SẮP PHÁT NỔ!',
            value: `(${overload.toFixed(1)}s)`,
            detail: '· BẤM [R] THOÁT NGAY',
            tone: 'danger',
            cssClass: 'venom-danger',
            icon: 'flame',
            priority: 205,
          });
        } else if (integrity === 'damaged') {
          pills.push({
            id: 'mscapetank.damaged',
            characterId: 'mscapetank',
            kind: 'gauge',
            label: `HƯ HẠI NẶNG · GIÁP ${armorPct}%`,
            value: `(${s.mscapetankTankRemaining}s)`,
            detail: '· GIẢM TỐC & LỌT ST · [R] THOÁT',
            tone: 'danger',
            cssClass: 'venom-danger',
            icon: 'shield',
            priority: 206,
          });
        } else {
          pills.push({
            id: 'mscapetank.tank',
            characterId: 'mscapetank',
            kind: 'timer',
            label: 'XE TĂNG [Q]',
            value: `(${s.mscapetankTankRemaining}s)`,
            detail: '· MIỄN ST VL/CRIT/CHOÁNG · +60% TẦM NHÌN · [R] THOÁT',
            tone: 'empowered',
            cssClass: 'aberration',
            icon: 'shield',
            priority: 210,
          });
        }
      } else if (tankCd > 0) {
        pills.push({
          id: 'mscapetank.tankCd',
          characterId: 'mscapetank',
          kind: 'timer',
          label: 'HỒI XE TĂNG [Q]',
          value: `(${tankCd.toFixed(1)}s)`,
          detail: `· GIÁP ${armorPct}%`,
          tone: 'default',
          cssClass: 'resist',
          icon: 'clock',
          priority: 210,
        });
      }
      if ((s.mscapetankWallRemaining ?? 0) > 0) {
        pills.push({
          id: 'mscapetank.wall',
          characterId: 'mscapetank',
          kind: 'timer',
          label: 'KHIÊN LỤC GIÁC [E]',
          value: `(${s.mscapetankWallRemaining}s)`,
          detail: '· XOAY THEO CHUỘT',
          tone: 'buff',
          cssClass: 'empowered',
          icon: 'shield',
          priority: 211,
        });
      }
      if ((s.mscapetankShieldCharges ?? 0) > 0) {
        pills.push({
          id: 'mscapetank.charge',
          characterId: 'mscapetank',
          kind: 'stack',
          label: 'TÍCH KHIÊN',
          value: `${s.mscapetankShieldCharges}/3`,
          tone: 'default',
          cssClass: 'resist',
          icon: 'sparkle',
          priority: 212,
        });
      }
      break;
    }

    case 'lortencha': {
      if ((s.lortenchaLanternRemaining ?? 0) > 0) {
        pills.push({
          id: 'lortencha.lanternQ',
          characterId: 'lortencha',
          kind: 'timer',
          label: 'ĐẢO ĐÈN HỒN [Q]',
          value: `(${s.lortenchaLanternRemaining}s)`,
          detail: '· 5 LỒNG ĐÈN SUY YẾU & HỒI NL',
          tone: 'empowered',
          cssClass: 'aberration',
          icon: 'sparkle',
          priority: 210,
        });
      }
      if ((s.lortenchaMarkedCount ?? 0) > 0) {
        pills.push({
          id: 'lortencha.marks',
          characterId: 'lortencha',
          kind: 'stack',
          label: 'ẤN CỘNG HƯỞNG',
          value: `${s.lortenchaMarkedCount} MỤC TIÊU`,
          tone: 'buff',
          cssClass: 'empowered',
          icon: 'zap',
          priority: 211,
        });
      }
      break;
    }

    case 'ruanguang': {
      if (s.ruanguangFState === 'leap') {
        pills.push({
          id: 'ruanguang.leapF',
          characterId: 'ruanguang',
          kind: 'text',
          label: 'NHẬT DƯƠNG THĂNG',
          value: '+30% TẦM NHÌN',
          detail: '· BẤM LAO 5M · HẾT 7s CHOÁNG 5M & HOÀN 50% CD',
          tone: 'empowered',
          cssClass: 'empowered',
          icon: 'flame',
          priority: 225,
        });
      }
      if ((s.ruanguangSolarShield ?? 0) > 0) {
        pills.push({
          id: 'ruanguang.shield',
          characterId: 'ruanguang',
          kind: 'gauge',
          label: 'KHIÊN THÁI DƯƠNG',
          value: `${s.ruanguangSolarShield} HP`,
          detail: '· CẬN CHIẾN 5 NHỊP · ĐÒN 5 +15% PHÁ GIÁP',
          tone: 'empowered',
          cssClass: 'empowered',
          icon: 'shield',
          priority: 220,
        });
      }
      break;
    }

    case 'onukatome': {
      if ((s.onuReloadTimer ?? 0) > 0) {
        pills.push({
          id: 'onukatome.reload',
          characterId: 'onukatome',
          kind: 'timer',
          label: 'NẠP TIỄN',
          value: `${(s.onuReloadTimer ?? 0).toFixed(1)}s`,
          detail: '· ĐỦ 15 MŨI TÊN',
          tone: 'danger',
          cssClass: 'danger',
          icon: 'crosshair',
          priority: 225,
        });
      } else if (typeof s.onuAmmo === 'number') {
        pills.push({
          id: 'onukatome.ammo',
          characterId: 'onukatome',
          kind: 'stack',
          label: 'TINH TIỄN',
          value: `${s.onuAmmo}/15`,
          detail: '· HẾT 15 TIỄN NẠP 3s',
          tone: 'default',
          cssClass: '',
          icon: 'crosshair',
          priority: 215,
        });
      }
      if ((s.eclipsePinnedCount ?? 0) > 0) {
        pills.push({
          id: 'onukatome.pin',
          characterId: 'onukatome',
          kind: 'stack',
          label: 'GHIM NHẬT THỰC',
          value: `${s.eclipsePinnedCount} MỤC TIÊU`,
          detail: '· [Q] TRÚNG ĐÍCH +32% ST NỔ',
          tone: 'empowered',
          cssClass: 'aberration',
          icon: 'crosshair',
          priority: 220,
        });
      }
      break;
    }

    case 'shurunji': {
      if ((s.shurunjiStealthTimer ?? 0) > 0) {
        pills.push({
          id: 'shurunji.stealth',
          characterId: 'shurunji',
          kind: 'timer',
          label: 'TÀNG HÌNH ĐOẠN KHÔNG',
          value: `(${s.shurunjiStealthTimer}s)`,
          detail: '· ẨN BẢN ĐỒ · +25% ÁM SÁT CHOÁNG',
          tone: 'stealth',
          cssClass: 'stealth',
          icon: 'eye',
          priority: 220,
        });
      }
      break;
    }

    case 'mogolle': {
      if ((s.astralBlazeCount ?? 0) > 0) {
        pills.push({
          id: 'mogolle.blaze',
          characterId: 'mogolle',
          kind: 'stack',
          label: 'ẤN HỎA TINH',
          value: `${s.astralBlazeCount} MỤC TIÊU`,
          detail: '· THIÊU ĐỐT · [Q] +30% ST NỔ',
          tone: 'empowered',
          cssClass: 'aberration',
          icon: 'flame',
          priority: 220,
        });
      }
      break;
    }
  }

  if ((s.supportHasteRemaining ?? 0) > 0) {
    pills.push({
      id: 'support.haste',
      characterId: s.characterId,
      kind: 'timer',
      label: 'TĂNG NHỊP ĐỒNG MINH',
      value: `(${s.supportHasteRemaining}s)`,
      detail: '· +TỐC ĐÁNH & TỐC CHẠY',
      tone: 'buff',
      cssClass: 'empowered',
      icon: 'wind',
      priority: 18,
    });
  }

  // Visible to the silenced target in PvP / duel so BOTH players see the exact 2.8s Ult lockout countdown!
  if ((s.silencedByKohanoRemaining ?? 0) > 0) {
    pills.push({
      id: 'debuff.kohanoLockout',
      characterId: s.characterId,
      kind: 'timer',
      label: 'BỊ KHÓA ULTI [Q]',
      value: `(${s.silencedByKohanoRemaining}s)`,
      tone: 'danger',
      cssClass: 'venom-danger',
      icon: 'shield',
      priority: 5,
    });
  }

  return pills.sort((a, b) => a.priority - b.priority);
}
