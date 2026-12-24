import { applyGearAttackSlow } from './gearOnHitControl';
import type { StickmanGameEngine } from '../engine';
import { Fighter } from '../engineTypes';
import { AttackSpec } from '../attacks';
import { isPveEnemy, PVE_BALANCE, DUEL_BOT_BALANCE, getMapEnemyPowerMult } from './pveBalance';
import { HARDCORE_RULES, BALANCE_RULES } from '../../config/balanceRules';
import { CHARACTER_DEFINITIONS } from '../classes';
import { battleRandom } from './duelRandom';
import { inResonance, CENTONE_CONFIG } from '../heroes/centone';
import { sound } from '../audio';
import { BOESHOKO_SHOCK_HEAVY_DPS, BOESHOKO_SHOCK_BASIC_DPS, BOESHOKO_SHOCK_SECONDS } from '../heroes/boeshoko';
import { STAGGER_DAMAGE_MULT, computePostureCrackDamage } from './combatFeel';
import {
  resolveArmorPenetrationDamage,
  resolvePlayerIncomingMitigation,
  evaluateEnemyPoiseResistance,
  applyPlayerCritAndBurstMitigation,
  resolvePlayerStunResist,
  resolveTrueDamageProc,
} from './combatDamageResolver';
import type { EnemyTraitEntity } from './enemyTraits';
import { AODAWA_BASIC } from '../heroes/aodawa';
import { scaleCoopEnemyDamage } from './coopCombatSync';
import { roninStroke } from '../rig/roninPoses';
import { classifySkillBucket } from './matchSummary';
import { KENSEI_DOMAIN_STUN_CHANCE, KENSEI_DOMAIN_STUN_SECONDS } from '../heroes/kensei';
import { KOHANO_CONFIG } from '../heroes/kohano';
import { compareStyleGrades } from './styleAndFinisher';
import { enforceCampaignGateBounds } from './campaignJourneyRuntime';
import {
  MUTANT_COCOON_HEAVY_MULT,
  MUTANT_COCOON_LIGHT_MULT,
  applyPlayerFrostMark,
  tryTransformMutantCocoon,
} from './newEnemyMechanics';
import { resolveGuardianDamageRedirect } from '../heroes/supportTeamBus';
import { buildMsCapetankCallbacks } from '../heroes/supportHeroesRuntime';

export function cmbHit_applyHit(eng: StickmanGameEngine, attacker: Fighter, target: Fighter, spec: AttackSpec, fromGuardBreak: boolean) : void {
  if (eng.campaignCheckpointRestoring) return;
  enforceCampaignGateBounds(eng);
  if (eng.isDenraiStealthed(target)) return;
  if (attacker.isPlayer && spec.state === 'aodawaCleave') {
    eng.sonLam.onMeleeHit(spec.state, eng.buildSonLamContext());
  } else if (!attacker.isPlayer && eng.mode === 'duel' && spec.state === 'aodawaCleave') {
    eng.duelSonLam.onMeleeHit(spec.state, eng.buildDuelSonLamContext(attacker));
  }
  const hcAtkMult = eng.isClassicHardcoreActive() && isPveEnemy(attacker) ? HARDCORE_RULES.enemyStatMultiplier : 1;
  const mutRiskActive =
    eng.mode === 'expedition' &&
    Boolean(eng.mutationMods?.riskCatalyst) &&
    Boolean(eng.mapPhysics?.getHudAlert());
  const dmgMult = attacker.isPlayer
    ? eng.getEffectiveDamageMult() * (mutRiskActive ? 1.24 : 1)
    : eng.aodawaAttackMultiplier(attacker) * hcAtkMult *
    eng.mapPhysics.getEnemyDamageMult(attacker.id, attacker.isBoss) *
    (eng.squadAi?.getEliteAtkMult(attacker.id) ?? 1) *
    (target.isPlayer ? eng.mapPhysics.getPlayerIncomingDamageMult() : 1) *
    (isPveEnemy(attacker)
      ? PVE_BALANCE.damage * getMapEnemyPowerMult(eng.activeExpansionMap?.id ?? eng.arenaTheme) * (attacker.isBoss ? PVE_BALANCE.bossOverallPowerMult : 1)
      : attacker.archetype === 'duelist' && eng.mode === 'duel'
      ? DUEL_BOT_BALANCE.damage
      : 1);
  // Real CRIT System wired from Gear/Rune + Base Hero stats + Relic bonuses!
  const baseCharStats = CHARACTER_DEFINITIONS[eng.characterId].stats;
  const isChindDirectBlossom = attacker.isPlayer && spec.state === 'chindPetalSlash';
  const effCritRate = attacker.isPlayer
    ? Math.min(0.95, eng.stats.critRate + eng.relicMods.critRateBonus + (mutRiskActive ? 0.12 : 0))
    : 0;
  const kohanoShadowCrit =
    attacker.isPlayer && !target.isPlayer && eng.characterId === 'kohano'
      ? eng.kohano.consumeShadowCrit(eng.stats.heroLevel)
      : { guaranteedCrit: false, critDmgBonus: 0 };
  const effCritMult = attacker.isPlayer
    ? eng.stats.critDamage +
      (isChindDirectBlossom ? 0.75 : 0) +
      kohanoShadowCrit.critDmgBonus +
      eng.relicMods.critDmgBonus
    : 1.15;
  const isCounterCrit = attacker.isPlayer && !target.isPlayer && eng.combatFeel.consumeCounterCrit();
  const rolledCrit =
    isChindDirectBlossom ||
    isCounterCrit ||
    kohanoShadowCrit.guaranteedCrit ||
    (attacker.isPlayer && battleRandom() < effCritRate);
  const crit = rolledCrit || spec.heavy || fromGuardBreak;
  const critScale = rolledCrit ? effCritMult : crit ? 1.15 : 1;
  const isSkillHit =
    attacker.isPlayer &&
    (spec.heavy ||
      spec.state.includes('Skill') ||
      spec.state.endsWith('E') ||
      spec.state.endsWith('Q'));
  const levelSkillScale = isSkillHit ? eng.stats.skillDmgMult : 1;
  const resonance =
    attacker.stance === 'centone' &&
    spec.state.startsWith('centone') &&
    (attacker.isPlayer ? eng.centone.isInResonance(attacker.x, target.x) : inResonance(target.x - attacker.x));
  const resonanceMult = resonance
    ? 1 + (attacker.isPlayer ? eng.centone.getResonanceBonusPct(eng.stats.heroLevel) : CENTONE_CONFIG.resonanceBonusPct)
    : 1;
  if (resonance) {
    eng.vfx.spawnAuraRing(target.x, target.y - 48, attacker.palette.bladeEdge, 44 * target.scale);
    if (attacker.hitTargets.size === 1) sound.playSignature('centone', 'passive');
    if (attacker.isPlayer && attacker.hitTargets.size === 1) {
      const hs = eng.centone.addHarmonicStack(eng.stats.heroLevel, target.x, target.y - 48);
      if (hs.shattered) {
        const shatterDmg = Math.max(
          1,
          Math.round(
            eng.stats.baseAtk *
              hs.shatterDmgScale *
              dmgMult *
              (target.isBoss ? CENTONE_CONFIG.bossMarkScale : 1)
          )
        );
        eng.applyDirectDamage(attacker, target, shatterDmg, true, false);
        eng.skillECooldown = Math.max(0, eng.skillECooldown - hs.cdRefund);
        eng.vfx.spawnFloatingText(target.x, target.y - 122, 'VỠ ÂM! (-1s CD E)', 0x78fff4, 17);
        eng.pushEvent('centone', 'HÒA ÂM ĐỦ 3 — VỠ ÂM & GIẢM 1.0s HỒI [E]!');
      }
    }
  }
  if (attacker.stance === 'centone' && spec.state === 'centoneSkillE') {
    target.slowTimer = Math.max(
      target.slowTimer,
      attacker.isPlayer ? eng.centone.getESlowDuration(eng.stats.heroLevel) : CENTONE_CONFIG.eSlowDuration
    );
  }
  if (spec.state === 'boeshokoAttack3') eng.grantBoeshokoCharge(attacker);
  if (attacker.stance === 'boeshoko' && spec.state.startsWith('boeshoko') && !eng.isTakayoRobot(target)) {
    const isHeavyShock =
      spec.state === 'boeshokoAttack3' ||
      spec.state === 'boeshokoSkillE' ||
      spec.state === 'boeshokoSkillQ';
    const shockDps = isHeavyShock ? BOESHOKO_SHOCK_HEAVY_DPS : BOESHOKO_SHOCK_BASIC_DPS;
    target.shockTimer = Math.max(target.shockTimer ?? 0, BOESHOKO_SHOCK_SECONDS);
    target.shockDps = Math.max(target.shockDps ?? 0, shockDps);
    if (isHeavyShock) target.electrifiedTimer = Math.max(target.electrifiedTimer, 1.5);
    eng.vfx.spawnEmber(target.x, target.y - 48 * target.scale, 0xfef08a);
    eng.vfx.spawnEmber(target.x, target.y - 54 * target.scale, 0x38bdf8);
  }
  let dmg = Math.round(spec.damage * dmgMult * levelSkillScale * critScale *
    resonanceMult * (fromGuardBreak ? 0.85 : 1));
  if (
    attacker.isPlayer &&
    attacker.stance === 'centone' &&
    spec.state === 'centoneSkillQ' &&
    eng.centone.isOverdriveActive() &&
    eng.stats.heroLevel >= 5
  ) {
    dmg = Math.round(dmg * CENTONE_CONFIG.lv5OverdriveQBonusMult);
    if (attacker.hitTargets.size === 1) {
      eng.centone.extendOverdrive(CENTONE_CONFIG.lv5OverdriveQExtendSec, eng.stats.heroLevel);
      eng.vfx.spawnFloatingText(target.x, target.y - 134, 'TUYỆT ÂM QUÁ TẢI!', 0xfdf4ff, 20);
      eng.pushEvent('centone', 'TUYỆT ÂM QUÁ TẢI (+25% ST · +1.5s QUÁ TẢI)!');
    }
  }
  if (attacker.isPlayer && eng.characterId === 'kohano' && spec.state === 'kohanoAttack5') {
    const hitDir: 1 | -1 = target.x >= attacker.x ? 1 : -1;
    dmg = Math.round(dmg * eng.kohano.getHit5OrEDamageMult(eng.stats.heroLevel));
    eng.vfx.spawnKohanoHit5Shockwave(target.x, target.y - 44, hitDir, eng.stats.vfxScale);
  }
  if (kohanoShadowCrit.guaranteedCrit) {
    eng.vfx.spawnFloatingText(target.x, target.y - 134 * target.scale, 'BƯỚC HẺM ĐÊM CRIT!', 0x38bdf8, 18);
  }
  if (!target.isPlayer && target.staggerTimer > 0) {
    dmg = Math.round(dmg * STAGGER_DAMAGE_MULT);
  }
  // Expedition Run-Only Skill Mutations (zero leak outside Expedition)
  if (eng.mode === 'expedition' && attacker.isPlayer && !target.isPlayer && !target.isDummy) {
    if (eng.mutationMods?.aerialReaper && eng.isAirborne(attacker)) {
      dmg = Math.round(dmg * 1.35);
      eng.skillECooldown = Math.max(0, eng.skillECooldown * 0.92);
    }
    if (eng.mutationMods?.frostShatter && (target.slowTimer > 0 || target.electrifiedTimer > 0)) {
      dmg = Math.round(dmg * 1.28);
      const splash = Math.max(10, Math.round(eng.stats.baseAtk * 0.7));
      for (const en of eng.enemies) {
        if (en.id === target.id || en.killed || en.state === 'death' || en.isDummy) continue;
        if (Math.abs(en.x - target.x) <= 150) {
          eng.subtractFighterHp(en, splash);
          eng.vfx.spawnFloatingText(en.x, en.y - 98, `VỠ BĂNG -${splash}`, 0x67e8f9, 14);
        }
      }
    }
    if (eng.mutationMods?.voltBlade) {
      eng.mutationHitCount++;
      if (eng.mutationHitCount % 3 === 0) {
        const arcDmg = Math.max(12, Math.round(eng.stats.baseAtk * 0.95));
        for (const en of eng.enemies) {
          if (en.killed || en.state === 'death' || en.isDummy) continue;
          if (Math.abs(en.x - target.x) <= 180) {
            eng.subtractFighterHp(en, arcDmg);
            en.electrifiedTimer = Math.max(en.electrifiedTimer, 1.4);
            eng.vfx.spawnFloatingText(en.x, en.y - 104, `SÉT LAN -${arcDmg}`, 0x7dd3fc, 15);
          }
        }
      }
    }
    if (eng.mutationMods?.dominoLauncher && spec.heavy && !target.isBoss) {
      target.vx += (target.x >= attacker.x ? 1 : -1) * 180;
    }
  }
  if (isCounterCrit) {
    eng.vfx.spawnFloatingText(target.x, target.y - 132 * target.scale, 'PHẢN CÔNG CRIT!', 0xfef08a, 20);
  }
  // Takayo Hit 3 KNOCKOUT Uppercut deals 115% BaseAtk!
  if (attacker.isPlayer && eng.characterId === 'takayo' && spec.state === 'takayoAttack3') {
    dmg = Math.round(eng.stats.baseAtk * 1.15 * dmgMult * critScale * (fromGuardBreak ? 0.85 : 1));
  }
  if (isChindDirectBlossom) {
    dmg = Math.round(dmg * 1.18); // ChinD 7★ Skilled Direct Hit: massive Crit Damage surge!
  }
  if (!attacker.isPlayer && attacker.atkDebuffTimer > 0) {
    dmg = Math.max(1, Math.round(dmg * 0.8)); // Takayo E: -20% ATK for 10s!
  }
  if (!attacker.isPlayer && attacker.combatWeakenTimer > 0) {
    dmg = Math.max(1, Math.round(dmg * 0.7)); // ChinD 7★ 12-Mark Blood Rupture: -30% Combat Power for 24s!
  }
  if (attacker.isPlayer && !target.isPlayer && target.physVulnTimer > 0 && baseCharStats.damageType !== 'magic') {
    dmg = Math.round(dmg * 1.05); // Takayo E: +5% Physical Damage!
  }
  if (attacker.isPlayer && !target.isPlayer) {
    const takiiroShred =
      eng.characterId === 'takiiro' ? eng.takiiro.getTargetArmorShredPct(target.id) : 0;
    const totalPen =
      (baseCharStats.damageType === 'magic'
        ? eng.stats.magicPenPct + eng.relicMods.armorPenBonus * 0.5
        : eng.stats.armorPenPct + eng.relicMods.armorPenBonus) + takiiroShred;
    const relevantArmor = baseCharStats.damageType === 'magic' ? target.magicArmor : target.armor;
    dmg = resolveArmorPenetrationDamage(dmg, relevantArmor, totalPen);
  }
  if (rolledCrit && attacker.isPlayer && !target.isPlayer) {
    eng.vfx.spawnImpactFlareAsset(target.x, target.y - 52, isChindDirectBlossom ? 0xf472b6 : 0xfacc15, (isChindDirectBlossom ? 0.44 : 0.34) * eng.stats.vfxScale);
  }

  // Gear & Relic on-hit effects (Lifesteal, Slow, Burn, Plague Poison, Storm Conduit Chain Lightning!)
  if (attacker.isPlayer && !target.isPlayer) {
    applyGearAttackSlow(target, eng.stats, eng.isFighterControlImmune(target));
    const isIsolated =
      eng.characterId === 'kohano' &&
      !eng.enemies.some(
        (other) => other.id !== target.id && other.state !== 'death' && other.hp > 0 && Math.abs(other.x - target.x) <= 240
      );
    const kohanoIsoLs =
      eng.characterId === 'kohano' ? eng.kohano.getIsolatedLifesteal(eng.stats.heroLevel, isIsolated) : 0;
    const takiiroLs =
      eng.characterId === 'takiiro' ? eng.takiiro.getSpatialLifestealBonus(eng.stats.heroLevel) : 0;
    const totalLifesteal = eng.stats.lifestealPct + eng.relicMods.lifestealPct + kohanoIsoLs + takiiroLs;
    if (totalLifesteal > 0) {
      const heal = Math.max(1, Math.round(dmg * totalLifesteal * (eng.mapPhysics?.getPlayerHealMult() ?? 1)));
      eng.healFighter(attacker, heal);
    }
    if (eng.relicMods.hasFrostCore || eng.stats.onHitSlowSec > 0) {
      target.slowTimer = Math.max(target.slowTimer, Math.max(eng.relicMods.hasFrostCore ? 1.6 : 0, eng.stats.onHitSlowSec));
    }
    if (eng.stats.onHitBurnDps > 0) {
      target.burnTimer = Math.max(target.burnTimer, 2.5);
      if (eng.stats.onHitBurnDps >= target.burnDps) target.burnOwner = eng.characterId;
      target.burnDps = Math.max(target.burnDps, eng.stats.onHitBurnDps);
    }
    if (eng.relicMods.hasPlagueVial && (spec.heavy || fromGuardBreak)) {
      target.poisonOwner = eng.characterId;
      target.poisonTimer = Math.max(target.poisonTimer, 3.0);
    }
    if (eng.relicMods.hasStormConduit && eng.relicStormConduitCd <= 0) {
      const other = eng.enemies.find((en) => en.id !== target.id && en.state !== 'death' && Math.abs(en.x - target.x) <= 320);
      if (other) {
        eng.relicStormConduitCd = 1.1;
        const arcDmg = Math.round(16 * dmgMult);
        other.hp = Math.max(other.isDummy ? 1 : 0, other.hp - arcDmg);
        other.flashTimer = 0.1;
        eng.vfx.spawnBlinkBeam(target.x, target.y - 48, other.x, other.y - 48, 0x38bdf8, 0xe0f2fe);
        eng.vfx.spawnFloatingText(other.x, other.y - 84, `LÔI ${arcDmg}`, 0x7dd3fc, 15);
        if (other.hp <= 0 && !other.isDummy) {
          cmbHit_handleEnemyKilled(eng, attacker, other, attacker.facing);
        }
      }
    }
  }

  // Ronin 5-Stack Sword Intent passive -> Unleash Blazing Fire Wave + heal 8 HP!
  if (attacker.isPlayer && eng.characterId === 'ronin') {
    eng.roninSwordIntent++;
    if (eng.roninSwordIntent >= 5) {
      eng.roninSwordIntent = 0;
      eng.spawnRoninFireWave(attacker);
    }
  }
  if (attacker.isPlayer && eng.characterId === 'mujinkafu' && !target.isPlayer) {
    eng.mujinkafu.addMark(target.id, target.x, target.y, 1);
  }
  if (attacker.isPlayer && eng.characterId === 'juraen' && !target.isPlayer) {
    eng.juraen.onLanceHit(
      target.id,
      attacker.x,
      attacker.y,
      (x, y, t, c, s) => eng.vfx.spawnFloatingText(x, y, t, c, s),
      (label) => eng.pushEvent('juraen', label)
    );
    if (spec.state === 'juraenLance3') {
      // Hit 3 pierces 40% enemy armor -> bonus pierce punch!
      dmg = Math.round(dmg * 1.18);
    }
  }
  if (attacker.isPlayer && eng.characterId === 'kazetsu') {
    eng.kazetsu.onBasicHit();
  }
  if (attacker.isPlayer && eng.characterId === 'takayo' && !target.isPlayer) {
    if (eng.takayo.isRobotActive()) {
      eng.takayo.spawnRobotPunchShockwave(target.x, target.y - 52);
    }
    if (spec.state === 'takayoAttack3' && !target.isBoss && !eng.isFighterControlImmune(target) &&
      !eng.isEnemyHardControlImmune(target)) {
      // KNOCKOUT UPPERCUT launches target high into the air for Air Boxing juggles!
      target.vy = -565;
      eng.vfx.spawnAuraRing(target.x, target.y - 44, 0xfef08a, 110);
      eng.vfx.spawnFloatingText(target.x, target.y - 126, 'KNOCKOUT! HẤT TUNG!', 0xfef08a, 20);
      eng.pushEvent('takayo', 'KNOCKOUT UPPERCUT — NHẢY LÊN ĐÁNH TRÊN KHÔNG!');
    }
  }
  if (attacker.isPlayer && eng.characterId === 'oceanor' && !target.isPlayer) {
    const step = spec.state === 'oceanorAttack3' ? 3 : spec.state === 'oceanorAttack2' ? 2 : 1;
    eng.oceanor.onTridentHit(target.id, target.x, eng.arena.groundY, step, eng.buildOceanorCtx({ x: target.x, y: target.y }));
  }
  if (attacker.isPlayer && eng.characterId === 'kensei' && !target.isPlayer) {
    const qiMult = eng.kensei.consumeQiForAttack(
      (amt) => {
        eng.energy = Math.min(eng.maxEnergy, eng.energy + amt * eng.stats.energyGainMult * eng.relicMods.energyGainMult);
      },
      (x, y, t, c, s) => eng.vfx.spawnFloatingText(x, y, t, c, s),
      target.x,
      target.y
    );
    if (qiMult > 1) dmg = Math.round(dmg * qiMult);
  }
  if (attacker.isPlayer && eng.characterId === 'zhiming' && !target.isPlayer) {
    const fireMult = eng.zhiming.getFireDaoDamageMultiplier(target.id, target.isBoss);
    const drunkSwordMult = eng.zhiming.getSwordDamageMult();
    if (fireMult * drunkSwordMult > 1) dmg = Math.round(dmg * fireMult * drunkSwordMult);
    const step =
      spec.state === 'zhimingAttack4' ? 4 : spec.state === 'zhimingAttack3' ? 3 : spec.state === 'zhimingAttack2' ? 2 : 1;
    eng.zhiming.onSwordHit(
      {
        id: target.id,
        x: target.x,
        y: target.y,
        hp: target.hp,
        maxHp: target.maxHp,
        isBoss: target.isBoss,
        isDummy: target.isDummy,
        state: target.state,
      },
      step,
      eng.buildZhiMingCtx({ x: target.x, y: target.y - 48 })
    );
  }
  if (attacker.isPlayer && eng.characterId === 'gnyx' && !target.isPlayer) {
    const pinched = eng.gnyx.tryTriggerPinch(target.id, target.x, target.y, attacker.x, attacker.y);
    if (pinched) {
      dmg = Math.round(dmg * 1.55);
      if (!target.isBoss && !target.isDummy && !eng.isTakayoRobot(target)) {
        target.stunTimer = Math.max(target.stunTimer, 0.8);
        target.state = 'stunned';
        target.currentAttack = null;
      }
      eng.vfx.spawnFloatingText(target.x, target.y - 112, 'KẸP CHỈ! +55%', 0xe0f2fe, 19);
      eng.pushEvent('gnyx', 'KẸP CHỈ — +55% SÁT THƯƠNG & CHOÁNG 0.8s!');
    }
    if (spec.state === 'gnyxAttack3' && !target.isBoss && !target.isDummy &&
      !eng.isTakayoRobot(target) && eng.gnyx.isPuppetAlive()) {
      const midX = (attacker.x + eng.gnyx.puppetX) * 0.5;
      target.x += Math.sign(midX - target.x) * Math.min(85, Math.abs(midX - target.x));
    }
    eng.gnyx.propagateStageDamage(
      target.id,
      dmg,
      (enemyId, rawDmg, kbX, kbY, stunSec, heavy, isSpread) =>
        eng.applyGNyxDirectDamage(enemyId, rawDmg, kbX, kbY, stunSec, heavy, Boolean(isSpread)),
      (x, y, text, color, size) => eng.vfx.spawnFloatingText(x, y, text, color, size)
    );
  }
  if (attacker.isPlayer && eng.characterId === 'mscapetank' && !target.isPlayer && spec.state.startsWith('mscapetankHit')) {
    eng.mscapetank.onCapeBasicHit(buildMsCapetankCallbacks(eng));
  }
  if (attacker.isPlayer && eng.characterId === 'lortencha' && !target.isPlayer && spec.state.startsWith('lortencha')) {
    const resMult = eng.lortencha.getResonanceBonusMult(target.id, eng.stats.heroLevel, target.isBoss);
    if (resMult > 1) dmg = Math.round(dmg * resMult);
    const stacks = eng.lortencha.applyResonanceMark(target.id);
    if (stacks === 3) {
      eng.vfx.spawnFloatingText(target.x, target.y - 116, 'CỘNG HƯỞNG ×3!', 0x67e8f9, 15);
    }
  }
  if (!attacker.isPlayer && target.isPlayer && eng.teamSupportBuffs.guardianLinkTimer > 0 && eng.liveAlly?.alive && eng.liveAlly.tankModeTimer > 0) {
    const redir = resolveGuardianDamageRedirect(
      dmg,
      true,
      eng.teamSupportBuffs.guardianRedirectRatio || 0.35,
      eng.teamSupportBuffs.guardianMitigationPct
    );
    dmg = redir.allyDamage;
    if (redir.tankRedirectedDamage > 0 && eng.liveAlly.fighter.hp > 1) {
      let rem = redir.tankRedirectedDamage;
      if (eng.liveAlly.shield > 0) {
        const absorbed = Math.min(eng.liveAlly.shield, rem);
        eng.liveAlly.shield -= absorbed;
        rem -= absorbed;
      }
      if (rem > 0) {
        eng.liveAlly.fighter.hp = Math.max(1, eng.liveAlly.fighter.hp - rem);
      }
      eng.vfx.spawnFloatingText(eng.liveAlly.fighter.x, eng.liveAlly.fighter.y - 106, `GÁNH ST -${redir.tankRedirectedDamage}`, 0xf59e0b, 14);
    }
  }

  // Player armor includes gear, relics and Takayo's robot form.
  const effArmor = eng.getEffectivePlayerArmor();
  let tfuneonDmgMult = 1;
  let tfuneonReflectedDmg = 0;
  if (target.isPlayer && eng.characterId === 'tfuneon' && !spec.piercesArmor) {
    const preSwatMit = resolvePlayerIncomingMitigation({
      rawDamage: dmg,
      effectiveArmor: effArmor,
      piercesArmor: Boolean(spec.piercesArmor),
      roninDmgResistActive: false,
      alkoneBloodRageActive: false,
      kazetsuStormReduced: false,
      tfuneonDmgMult: 1,
      playingPhase: false,
      cursedIncomingMult: 1,
      activeModifier: null,
      currentShield: 0,
    });
    const swatRes = eng.tfuneon.processIncomingDamage(
      preSwatMit.mitigatedDamage,
      eng.tfuneon.stance === 'melee',
      attacker.x,
      target.x,
      target.y,
      (x, y, t, c, s) => eng.vfx.spawnFloatingText(x, y, t, c, s),
      (ev) => eng.pushEvent('tfuneon', ev)
    );
    tfuneonDmgMult = swatRes.dmgMult;
    tfuneonReflectedDmg = swatRes.reflectedDmg;
  }

  if (target.isPlayer) {
    const playerMit = resolvePlayerIncomingMitigation({
      rawDamage: dmg,
      effectiveArmor: effArmor,
      piercesArmor: Boolean(spec.piercesArmor),
      roninDmgResistActive: eng.characterId === 'ronin' && eng.roninDmgResistTimer > 0,
      alkoneBloodRageActive: eng.characterId === 'alkone' && eng.alkoneBloodRageTimer > 0,
      kazetsuStormReduced: eng.characterId === 'kazetsu' && eng.kazetsu.isStormDamageReduced(),
      tfuneonDmgMult,
      playingPhase: false,
      cursedIncomingMult: 1,
      activeModifier: null,
      currentShield: 0,
    });
    dmg = playerMit.mitigatedDamage;
    if (playerMit.alkoneReduced) {
      eng.vfx.spawnFloatingText(target.x, target.y - 108, 'HUYẾT NỘ -30% ST', 0xfda4af, 16);
    }
    if (tfuneonReflectedDmg > 0 && !attacker.isPlayer) {
      eng.applyNewHeroDirectDamage(attacker.id, tfuneonReflectedDmg, (attacker.x >= target.x ? 1 : -1) * 140, -40, 0, false, {
        tag: 'PHẢN 15%!',
      });
    }
  }

  const rageResult = eng.applyAlkoneBloodRageHitBonus(attacker, dmg);
  dmg = rageResult.dmg;

  if (target.isPlayer && eng.phase === 'playing') {
    dmg = resolvePlayerIncomingMitigation({
      rawDamage: dmg,
      effectiveArmor: 0,
      piercesArmor: true,
      roninDmgResistActive: false,
      alkoneBloodRageActive: false,
      kazetsuStormReduced: false,
      tfuneonDmgMult: 1,
      playingPhase: true,
      cursedIncomingMult: eng.cursedMods.incomingDamageMult,
      activeModifier: eng.activeModifier,
      currentShield: 0,
    }).mitigatedDamage;
  }
  if (target.isPlayer) {
    const mitRes = applyPlayerCritAndBurstMitigation({
      damage: dmg,
      maxHp: target.maxHp,
      isCrit: crit,
      critResistPct: eng.stats.critResistPct,
      burstMitigationPct: eng.stats.burstMitigationPct,
      piercesArmor: Boolean(spec.piercesArmor),
    });
    dmg = mitRes.damage;
    if (mitRes.burstReduced >= 10) {
      eng.vfx.spawnFloatingText(target.x, target.y - 126, `CHỐNG SỐC -${mitRes.burstReduced}`, 0x38bdf8, 15);
    }
    if (eng.characterId === 'mscapetank' && eng.mscapetank.isTankModeActive()) {
      const isPhysicalHit = !spec.state.toLowerCase().includes('magic') && !spec.state.toLowerCase().includes('beam') && !spec.piercesArmor;
      const tankFilter = eng.mscapetank.filterIncomingTankDamage(dmg, isPhysicalHit, crit, {
        ownerX: target.x,
        ownerY: target.y,
        spawnFloatingText: (x, y, text, color, size) => eng.vfx.spawnFloatingText(x, y, text, color, size),
        addShake: (a) => {
          eng.shakeIntensity = Math.max(eng.shakeIntensity, a);
        },
      });
      dmg = tankFilter.hpDamage;
    }
  }

  if (!target.isPlayer && target.archetype === 'mutant_cocoon' && (target.mutantForm ?? 'cocoon') === 'cocoon') {
    dmg = Math.round(dmg * (spec.heavy || fromGuardBreak ? MUTANT_COCOON_HEAVY_MULT : MUTANT_COCOON_LIGHT_MULT));
  }
  if (!target.isPlayer && eng.mode !== 'pvp_local') {
    dmg = eng.mitigateRobotBonus(dmg, target, baseCharStats.damageType !== 'magic');
    if (eng.enemyTraits.isEnemyInvulnerable(target.id)) {
      eng.enemyTraits.onEnemyHit(
        target as unknown as EnemyTraitEntity,
        0,
        spec.heavy || fromGuardBreak,
        false,
        eng.buildEnemyTraitContext()
      );
      return;
    }
    dmg = eng.enemyTraits.modifyIncomingEnemyDamage(target.id, dmg);
    if (eng.hazardManager.isActive() && eng.hazardManager.isEntityInsideToxicCloud(target.x, target.y)) {
      // -20% DEF inside TOXIC_TANK cloud increases damage taken smoothly
      dmg = Math.round(dmg * (1 + BALANCE_RULES.toxicTankDefPenalty));
    }
  }
  if (attacker.stance === 'aodawa' &&
      (spec.state === 'aodawaCut' || spec.state === 'aodawaCross' ||
       spec.state === 'aodawaCleave' || spec.state === 'aodawaAirCut') &&
      battleRandom() < AODAWA_BASIC.trueDamageChance) {
    const baseAttack = attacker.isPlayer ? eng.stats.baseAtk : CHARACTER_DEFINITIONS.aodawa.stats.baseAtk;
    const bonus = Math.max(1, Math.round(baseAttack * AODAWA_BASIC.trueDamagePower));
    dmg += bonus;
    if (attacker.isPlayer && eng.mode === 'pvp_local') eng.pvpAodawaTrueDamage += bonus;
    eng.vfx.spawnFloatingText(target.x, target.y - 122, `+${bonus} ST CHUẨN`, 0xffefc2, 16);
  }
  if (attacker.isPlayer && !target.isPlayer && eng.stats.trueDamageChance > 0) {
    const trueBonus = resolveTrueDamageProc({
      baseAtk: eng.stats.baseAtk,
      trueDamageChance: eng.stats.trueDamageChance,
      isBoss: target.isBoss,
      nextRandom: battleRandom,
    });
    if (trueBonus > 0) {
      dmg += trueBonus;
      eng.vfx.spawnFloatingText(target.x, target.y - 122, `+${trueBonus} ST CHUẨN`, 0xffefc2, 16);
    }
  }
  if (target.isPlayer && spec.piercesArmor && dmg > 0) eng.clearChindPetalsOnHit();
  const finalDmg = !target.isPlayer ? dmg : spec.piercesArmor
    ? eng.mitigateCombatResolveDamage(target, dmg)
    : eng.absorbPlayerDamageWithShield(dmg);
  if (eng.coopCombat?.isHostActive() && eng.coopAlly && target === eng.coopAlly && !attacker.isPlayer) {
    if ((eng.coopAlly.immortalTimer ?? 0) > 0 || eng.teamSupportBuffs.immortalTimer > 0) {
      eng.vfx.spawnFloatingText(eng.coopAlly.x, eng.coopAlly.y - 108, 'BẤT TỬ!', 0xfef08a, 17);
      return;
    }
    let allyDmg = scaleCoopEnemyDamage(Math.max(1, Math.round(dmg)));
    if (eng.teamSupportBuffs.guardianLinkTimer > 0 && eng.mscapetank.isTankModeActive() && eng.player && eng.player.hp > 1) {
      const redir = resolveGuardianDamageRedirect(
        allyDmg,
        true,
        eng.teamSupportBuffs.guardianRedirectRatio || 0.35,
        eng.teamSupportBuffs.guardianMitigationPct
      );
      allyDmg = redir.allyDamage;
      const tankTaken = eng.absorbPlayerDamageWithShield(redir.tankRedirectedDamage);
      if (tankTaken > 0) eng.player.hp = Math.max(1, eng.player.hp - tankTaken);
      eng.vfx.spawnFloatingText(eng.player.x, eng.player.y - 112, `GÁNH ĐÒN -${redir.tankRedirectedDamage}`, 0xf59e0b, 15);
    }
    if (eng.coopAllyShield > 0) {
      const absorbed = Math.min(eng.coopAllyShield, allyDmg);
      eng.coopAllyShield -= absorbed;
      allyDmg -= absorbed;
    }
    eng.coopAlly.hp = Math.max(0, eng.coopAlly.hp - allyDmg);
    eng.coopAlly.flashTimer = 0.12;
    eng.coopCombat.guestPendingFlash = true;
    eng.coopCombat.guestPendingKnockVx = (target.x >= attacker.x ? 1 : -1) * spec.knockbackX;
    eng.coopCombat.guestPendingKnockVy = spec.knockbackY;
    eng.vfx.spawnFloatingText(eng.coopAlly.x, eng.coopAlly.y - 108, `-${allyDmg}`, 0xf87171, 17);
    if (eng.coopAlly.hp <= 0) {
      const downRes = eng.coopCombat.tryEnterDownedState('partner');
      if (downRes === 'downed') {
        eng.coopAlly.hp = 1;
        eng.vfx.spawnFloatingText(
          eng.coopAlly.x,
          eng.coopAlly.y - 130,
          'ĐỒNG ĐỘI GỤC NGÃ! LẠI GẦN [F] HỒI SINH!',
          0xf59e0b,
          20
        );
        eng.emitHud(true);
      } else {
        eng.emitCoopCombatEndIfHost('defeat', 0, 'Cả 2 chiến binh đều gục ngã!');
        eng.player.state = 'death';
        eng.phase = 'gameover';
        sound.stopAllSkillAudio(0.12);
        eng.syncBgmScene();
        eng.emitHud(true);
      }
    }
    return;
  }
  const coopScaledDmg =
    eng.coopCombat?.isHostActive() && !attacker.isPlayer && target.isPlayer
      ? scaleCoopEnemyDamage(finalDmg)
      : finalDmg;
  if (attacker.isPlayer && eng.characterId === 'ronin' && attacker.currentAttack === spec &&
      roninStroke(spec.state) && coopScaledDmg > 0 && !eng.roninConnected) {
    eng.roninConnected = true;
    const tip = attacker.joints.bladeTipR;
    eng.vfx.spawnEmber(tip.x, tip.y, 0xffdb83);
    if (eng.roninEntry === 'riposte' || spec.state === 'attack5') {
      eng.vfx.spawnAuraRing(tip.x, tip.y, 0xffcf72, spec.state === 'attack5' ? 48 : 32);
    }
  }
  if (attacker.isPlayer) {
    eng.withDamageBucket(classifySkillBucket(spec.state), () => eng.subtractFighterHp(target, coopScaledDmg));
  } else {
    eng.subtractFighterHp(target, coopScaledDmg);
  }
  if (eng.coopCombat?.isHostActive() && attacker.isPlayer && !target.isPlayer && !target.isDummy) {
    eng.coopCombat.markEnemyHitBySlot(target.id, 'host', spec.heavy);
  }
  if (eng.coopCombat?.isGuestActive() && attacker.isPlayer && !target.isPlayer && !target.isDummy) {
    eng.coopCombat.queueGuestHit({
      attackSlowSec: eng.stats.onHitAttackSlowSec,
      gearSlowSec: eng.stats.onHitSlowSec,
      enemyId: target.id,
      dmg: coopScaledDmg,
      guardDmg: spec.heavy ? 24 : 10,
      knockbackX: (target.x >= attacker.x ? 1 : -1) * spec.knockbackX,
      knockbackY: spec.knockbackY,
      label: rolledCrit ? 'CRIT!' : undefined,
      color: rolledCrit ? 0xfacc15 : 0x34d399,
      crit: rolledCrit,
    });
  }
  if (!target.isPlayer && finalDmg > 0) {
    eng.enemyTraits.onEnemyHit(
      target as unknown as EnemyTraitEntity,
      finalDmg,
      spec.heavy || fromGuardBreak,
      false,
      eng.buildEnemyTraitContext()
    );
  }
  if (target.isPlayer && !attacker.isPlayer && finalDmg > 0) {
    if (attacker.archetype === 'frost_hunter') {
      applyPlayerFrostMark(eng, target);
    }
    eng.enemyTraits.onEnemyDealtDamageToPlayer(
      attacker as unknown as EnemyTraitEntity,
      finalDmg,
      Boolean(spec.heavy || fromGuardBreak || spec.state.includes('Skill') || spec.state.includes('Special') || spec.state.startsWith('boss')),
      eng.activeExpansionMap ? eng.activeExpansionMode : eng.runDifficulty,
      (x, y, t, c, s) => eng.vfx.spawnFloatingText(x, y, t, c, s),
      () => eng.emitHud(true)
    );
  }
  if (target.isPlayer) eng.reflectGearDamage(finalDmg, attacker);
  target.flashTimer = 0.12;

  if (!target.isPlayer) {
    target.consecutiveHitsTaken++;
  }

  // Enemy Poise (anti-stunlock): regular enemies resist flinching on light basic hits so players
  // must read enemy telegraphs, deflect, or break posture instead of stunlocking with basic spam.
  const rocketBoss = spec.state === 'takayoRocketPunchE' && target.isBoss;
  const enemyResistsFlinch = evaluateEnemyPoiseResistance({
    targetIsPlayer: target.isPlayer,
    targetIsDummy: target.isDummy,
    targetIsBoss: target.isBoss,
    targetArchetype: target.archetype,
    targetHp: target.hp,
    targetState: target.state,
    targetStaggerTimer: target.staggerTimer,
    consecutiveHitsTaken: target.consecutiveHitsTaken,
    isHeavy: spec.heavy,
    fromGuardBreak,
    isCounterCrit,
    isRocketPunchOnBoss: rocketBoss,
    isStageEnemy: eng.isStageEnemy(target),
    nextRandom: battleRandom,
  });

  const robot = eng.isTakayoRobot(target);
  const resistsJuraenChainHit = target.isPlayer && eng.characterId === 'juraen' && target.hp > 0 &&
    eng.juraen.resistsChainHit(battleRandom);
  const resistsTankStun =
    target.isPlayer &&
    eng.characterId === 'mscapetank' &&
    eng.mscapetank.isTankModeActive() &&
    eng.mscapetank.getIntegrityState() !== 'critical';
  const canFlinch =
    spec.state !== 'denraiHighNoon' &&
    !resistsJuraenChainHit &&
    !resistsTankStun &&
    !eng.resistsHitReaction(target);
  if (!enemyResistsFlinch && canFlinch) {
    target.currentAttack = null;
    target.pendingEnemyAttack = null;
    target.telegraphTimer = 0;
  }

  const dir: 1 | -1 = target.x >= attacker.x ? 1 : -1;
  const wasBehind = attacker.isPlayer && (attacker.x - target.x) * target.facing < -14;
  if (target.state !== 'stunned' && !enemyResistsFlinch && canFlinch) {
    target.facing = (dir * -1) as 1 | -1;
  }

  const vfxScale = attacker.isPlayer ? eng.stats.vfxScale : 1;
  const highNoon = spec.state === 'denraiHighNoon';
  const impactX = highNoon ? target.x : (attacker.x + target.x) * 0.5 + dir * 14;
  const impactY = target.y - 54 * target.scale;
  if (!highNoon || finalDmg > 0) {
    eng.vfx.spawnImpact(impactX, impactY, dir, attacker.palette, spec.heavy || fromGuardBreak || rageResult.isRageCrit, vfxScale, highNoon);
  }
  if (!fromGuardBreak) sound.playHit(spec.heavy || rageResult.isRageCrit);

  const isCritHit = rolledCrit || rageResult.isRageCrit;
  const dmgKind = !attacker.isPlayer
    ? 'playerHit'
    : baseCharStats.damageType === 'magic'
    ? 'magic'
    : 'physical';
  eng.spawnDamageNumber(target.x, target.y - 96 * target.scale, eng.mitigateCombatResolveDamage(target, dmg), {
    kind: dmgKind,
    isCrit: attacker.isPlayer && isCritHit,
    heavy: spec.heavy || fromGuardBreak || wasBehind,
  });

  if (!eng.isFighterControlImmune(target)) eng.hitstopTimer = Math.max(eng.hitstopTimer, spec.hitstop);
  eng.shakeIntensity = Math.max(eng.shakeIntensity, spec.shake * 0.45);
  eng.combatFeel.addDirectionalImpact(
    dir,
    spec.knockbackY < -100 ? -0.35 : 0.06,
    spec.shake,
    spec.heavy || fromGuardBreak || isCounterCrit ? 9 : 4
  );
  if (attacker.isPlayer && !target.isPlayer && target.hp > 0) {
    const postureSource = isCounterCrit
      ? 'counter_crit'
      : wasBehind
      ? 'backstab'
      : spec.heavy || fromGuardBreak
      ? 'heavy'
      : 'light';
    const heroPostureMult =
      eng.characterId === 'kohano' && spec.state === 'kohanoAttack5'
        ? eng.kohano.getHit5OrEPostureMult(eng.stats.heroLevel)
        : eng.characterId === 'enader'
        ? eng.enader.getCityPostureBreakMult(eng.stats.heroLevel)
        : eng.characterId === 'takiiro'
        ? eng.takiiro.getSpatialPostureMult()
        : 1;
    eng.applyEnemyPostureDamage(
      target,
      Math.round(
        computePostureCrackDamage(postureSource, target.maxGuardHp, target.isBoss) *
          eng.stats.guardBreakMult *
          heroPostureMult
      ),
      dir
    );
    tryTransformMutantCocoon(eng, target);
  }

  if (attacker.isPlayer) {
    eng.combo++;
    eng.comboTimer = 2.8;
    if (eng.combo > eng.maxCombo) eng.maxCombo = eng.combo;
    const styleEnergyMult = eng.styleFinisher.getEnergyGainMult() * eng.cursedMods.energyMult;
    eng.energy = Math.min(
      eng.maxEnergy,
      eng.energy +
        (spec.energyGain + eng.stats.energyOnHitBonus) *
          eng.stats.energyGainMult *
          eng.relicMods.energyGainMult *
          styleEnergyMult
    );
    if (eng.combo === 5 || eng.combo % 10 === 0) {
      eng.pushEvent('combo', `${eng.combo} HIT COMBO!`);
    }
    // Register move in Hardcore Style Rank + damage nearby pillars on heavy strikes!
    if (eng.phase === 'playing' && eng.mode !== 'pvp_local') {
      const isAir = eng.isAirborne(attacker);
      const pts = (fromGuardBreak ? 95 : spec.heavy ? 48 : 26) + (isAir ? 22 : 0) + (wasBehind ? 20 : 0);
      const label = fromGuardBreak
        ? 'PHÁ GIÁP!'
        : isAir
        ? 'KHÔNG CHIẾN'
        : spec.heavy
        ? 'TRỌNG KÍCH'
        : 'LIÊN HOÀN';
      const styleRes = eng.styleFinisher.registerMove(spec.state, pts, label, fromGuardBreak);
      if (styleRes.promoted) {
        sound.playStyleUp(eng.styleFinisher.getGradeIndex());
        if (styleRes.newGrade === 'S' || styleRes.newGrade === 'SS' || styleRes.newGrade === 'SSS') {
          eng.pushEvent('style', `STYLE RANK ${styleRes.newGrade}!`);
        }
      }
      if (fromGuardBreak) {
        eng.styleFinisher.triggerImpactFrame(0.085, true, -0.35, attacker.palette.outline);
      }
      // Blood Moon modifier: lifesteal +8% at Style >= S
      if (eng.activeModifier === 'blood_moon' && eng.styleFinisher.getGradeIndex() >= 4) {
        const bmHeal = Math.max(2, Math.round(dmg * 0.08 * eng.cursedMods.healMult));
        eng.healFighter(attacker, bmHeal);
      }
      // Heavy strikes / skills can directly shatter nearby arena pillars!
      if (eng.terrain.enabled && (spec.heavy || fromGuardBreak)) {
        eng.terrain.damagePillarsInRadius(target.x, target.y - 44, 78, 52, eng.buildTerrainCallbacks());
      }
    }
  } else {
    eng.combo = 0;
    eng.comboTimer = 0;
    if (target.isPlayer && eng.phase === 'playing' && eng.mode !== 'pvp_local' && finalDmg > 0) {
      const drop = eng.styleFinisher.onPlayerHit();
      if (drop.dropped) {
        eng.vfx.spawnFloatingText(target.x, target.y - 138, `STYLE → ${drop.newGrade}`, 0xf43f5e, 18);
      }
    }
  }

  if (target.isPlayer && canFlinch) {
    sound.stopAllSkillAudio(0.09);
    if (eng.characterId === 'juraen') {
      eng.juraen.cancelELeapAim();
      eng.juraen.cancelQAim();
    }
    if (eng.characterId === 'chind' && eng.chindAimTimer > 0) {
      eng.chindAimTimer = 0;
    }
  } else if (!target.isPlayer && canFlinch && !enemyResistsFlinch) {
    target.aiAnimTimer = 0;
  }

  if (!target.isPlayer && !robot && target.archetype === 'duelist') {
    eng.duelAi.onAiDamaged(dmg);
  }

  if (target.hp <= 0 && !target.isDummy) {
    if (!target.isPlayer) {
      cmbHit_handleEnemyKilled(eng, attacker, target, dir);
    } else if (eng.mode === 'duel') {
      target.vx = dir * Math.max(380, spec.knockbackX);
      target.vy = Math.min(-240, spec.knockbackY);
      target.state = 'knockback';
      target.stateTime = 0;
      target.stateDuration = 0.7;
      cmbHit_handleDuelRoundEnd(eng, 'ai');
    } else {
      target.vx = dir * Math.max(380, spec.knockbackX);
      target.vy = Math.min(-240, spec.knockbackY);
      target.state = 'knockback';
      target.stateTime = 0;
      target.stateDuration = 0.7;
      eng.handleCoopOrSoloPlayerDeath();
    }
  } else if (attacker.stance === 'kensei' &&
    (attacker.isPlayer ? eng.kensei.isDomainActive() : eng.duelAi.isBuffActive('kensei')) &&
    (spec.state.startsWith('kenseiAttack') || spec.state === 'kenseiAir1') &&
    !eng.isFighterControlImmune(target) && !eng.isEnemyHardControlImmune(target) &&
    battleRandom() < KENSEI_DOMAIN_STUN_CHANCE) {
    if (target.isBoss) {
      target.bossControlSlowTimer = Math.max(target.bossControlSlowTimer ?? 0, KENSEI_DOMAIN_STUN_SECONDS);
    } else if (target.isPlayer) {
      if (eng.characterId === 'mscapetank' && eng.mscapetank.isTankModeActive() && eng.mscapetank.getIntegrityState() !== 'critical') {
        eng.vfx.spawnFloatingText(target.x, target.y - 128, 'MIỄN CHOÁNG', 0x38bdf8, 15);
        return;
      }
      const stunRes = resolvePlayerStunResist(KENSEI_DOMAIN_STUN_SECONDS, eng.stats.stunResistPct, battleRandom);
      if (stunRes.resisted || stunRes.stunSec <= 0) {
        eng.vfx.spawnFloatingText(target.x, target.y - 118, 'KHÁNG CHOÁNG!', 0x34d399, 16);
      } else {
        target.currentAttack = null;
        target.pendingEnemyAttack = null;
        target.telegraphTimer = 0;
        target.state = 'stunned';
        target.stateTime = 0;
        target.stunTimer = Math.max(target.stunTimer, stunRes.stunSec);
      }
    } else {
      target.currentAttack = null;
      target.pendingEnemyAttack = null;
      target.telegraphTimer = 0;
      target.state = 'stunned';
      target.stateTime = 0;
      target.stunTimer = Math.max(target.stunTimer, KENSEI_DOMAIN_STUN_SECONDS);
    }
  } else if (!canFlinch) {
    return;
  } else if (target.state === 'stunned') {
    // Keep stunned enemy stunned while taking hits!
    const stunKb = eng.computePlayerEdgeAwareKnockback(target, dir * 95, 0);
    target.vx = stunKb.vx;
  } else if (fromGuardBreak) {
    target.state = 'hit';
    target.stateTime = 0;
    target.stateDuration = 0.72;
  } else if (enemyResistsFlinch) {
    // Enemy holds poise: subtle knockback nudge without interrupting attack/telegraph!
    if (!rocketBoss) target.vx += dir * spec.knockbackX * 0.28;
  } else if (spec.heavy) {
    const kb = eng.computePlayerEdgeAwareKnockback(target, dir * spec.knockbackX, spec.knockbackY);
    target.vx = kb.vx;
    target.vy = kb.vy;
    target.state = 'knockback';
    target.stateTime = 0;
    target.stateDuration = 0.65;
  } else {
    const kb = eng.computePlayerEdgeAwareKnockback(target, dir * spec.knockbackX, spec.knockbackY);
    target.vx = kb.vx;
    target.vy = Math.min(target.vy, kb.vy);
    target.state = 'hit';
    target.stateTime = 0;
    target.stateDuration = 0.24;
  }
}

export function cmbHit_handleEnemyKilled(eng: StickmanGameEngine, attacker: Fighter, target: Fighter, dir: 1 | -1) : void {
  if (eng.campaignCheckpointRestoring) return;
  if (eng.mode === 'pvp_local' || target.isDummy || target.isPlayer || target.killed) return;
  target.hp = 0;
  target.killed = true;
  eng.enemyTraits.onEnemyDeath(target as unknown as EnemyTraitEntity, eng.buildEnemyTraitContext());
  const alreadyDead = target.state === 'death';
  target.currentAttack = null;
  target.pendingEnemyAttack = null;
  target.aiAnimTimer = 0;
  if (!alreadyDead) {
    target.vx = dir * 440;
    target.vy = -260;
    target.state = 'knockback';
    target.stateTime = 0;
    target.stateDuration = 0.7;
  }

  eng.defeated++;
  if (eng.campaignJourney?.onEnemyKilled(target.campaignSpawnKey, target.x) === false) return;
  if (eng.hasTactic('p_1')) eng.energy = Math.min(eng.maxEnergy, eng.energy + 2);
  if (!target.isDummy) {
    eng.recordBestiaryKill(target.archetype);
  }
  if (eng.stats.killHealPct > 0 && eng.player && eng.player.hp > 0) {
    const kHeal = Math.max(1, Math.round(eng.player.maxHp * eng.stats.killHealPct * (eng.mapPhysics?.getPlayerHealMult() ?? 1)));
    eng.healFighter(eng.player, kHeal);
    eng.vfx.spawnFloatingText(eng.player.x, eng.player.y - 108, `+${kHeal} HP`, 0x4ade80, 17);
  }
  // ALKONE BUFF: Killing an enemy during Q Blood Rage instantly RESETS Skill E (Triangle Daggers)!
  if (eng.characterId === 'alkone' && eng.alkoneBloodRageTimer > 0) {
    eng.skillECooldown = 0;
    eng.vfx.spawnAuraRing(eng.player.x, eng.player.y - 46, 0xf43f5e, 110);
    eng.vfx.spawnFloatingText(eng.player.x, eng.player.y - 122, 'BLOOD RESET — E READY!', 0xfef08a, 19);
  }
  // KOHANO Lv.5: Finishing a target refunds 30% Energy!
  if (eng.characterId === 'kohano' && eng.stats.heroLevel >= 5 && eng.player) {
    const refund = Math.round(eng.maxEnergy * KOHANO_CONFIG.lv5EnergyRefundPct);
    eng.energy = Math.min(eng.maxEnergy, eng.energy + refund);
    eng.vfx.spawnFloatingText(eng.player.x, eng.player.y - 122, `+${refund} NL`, 0x38bdf8, 17);
  }
  const isEliteKill = Boolean(eng.squadAi?.isElite(target.id));
  if (isEliteKill) eng.squadAi?.removeEnemy(target.id);
  if (eng.mode === 'expedition' && eng.mutationMods?.emberExecution && eng.player && !target.isDummy) {
    const blastDmg = Math.max(14, Math.round(eng.stats.baseAtk * 1.2));
    eng.energy = Math.min(eng.maxEnergy, eng.energy + 15);
    eng.vfx.spawnAuraRing(target.x, target.y - 40, 0xfb7185, 260);
    for (const ally of eng.enemies) {
      if (ally.id === target.id || ally.killed || ally.state === 'death' || ally.isDummy) continue;
      if (Math.abs(ally.x - target.x) <= 260) {
        eng.subtractFighterHp(ally, blastDmg);
        eng.vfx.spawnFloatingText(ally.x, ally.y - 102, `HỎA ẤN -${blastDmg}`, 0xfb7185, 16);
      }
    }
  }
  const baseReward = target.isBoss ? 80 : 24;
  const stageReward = eng.isStageEnemy(target) ? PVE_BALANCE.stageSoulsMultiplier : 1;
  const eliteMult = isEliteKill ? 1.25 : 1;
  const reward = Math.round(
    baseReward *
      stageReward *
      eliteMult *
      eng.styleFinisher.getSoulsBonusMult() *
      eng.cursedMods.soulsMult *
      eng.getNonPvpSoulsMult()
  );
  eng.souls += reward;
  if (!target.isDummy) {
    eng.tryAwardCoopEmeraldDrop(target.isBoss, false, target.x, target.y);
  }
  eng.vfx.spawnFloatingText(
    target.x,
    target.y - 128,
    isEliteKill ? `HẠ TINH ANH! +${reward}` : `+${reward} XU VÀNG`,
    isEliteKill ? 0x38bdf8 : 0xfde047,
    17
  );
  eng.slowMoTimer = Math.max(eng.slowMoTimer, target.isBoss ? 0.55 : 0.16);
  eng.vfx.spawnGroundExplosion(target.x, eng.arena.groundY, dir, attacker.palette, target.isBoss, eng.stats.vfxScale);
  if (target.isBoss) {
    eng.styleFinisher.triggerImpactFrame(0.11, true, -0.25, attacker.palette.outline);
    if (compareStyleGrades(eng.styleFinisher.peakGrade, eng.highestStyleRank) > 0) {
      eng.highestStyleRank = eng.styleFinisher.peakGrade;
    }
    eng.pushEvent('ko', `${target.name} DEFEATED!`);
    eng.syncBgmScene();
  }
  if (eng.mode === 'duel' && target.archetype === 'duelist') {
    cmbHit_handleDuelRoundEnd(eng, 'player');
  }
}

export function cmbHit_handleDuelRoundEnd(eng: StickmanGameEngine, winner: 'player' | 'ai') : void {

  if (eng.duelAi.roundTransitionTimer > 0 || eng.duelAi.matchWinner) return;
  sound.stopAllSkillAudio(0.1);
  // Immediately clear any slow-mo aim/draw locks so round transition never stalls!
  eng.juraen.cancelELeapAim();
  eng.juraen.cancelQAim();
  eng.mujinkafu.drawingQ = false;
  eng.chindAimTimer = 0;
  eng.targetCamTilt = 0;
  if (winner === 'player') {
    eng.duelAi.playerRounds++;
    eng.souls += Math.round(40 * PVE_BALANCE.nonPvpSoulsMult);
  } else {
    eng.duelAi.aiRounds++;
  }
  eng.slowMoTimer = 0.55;
  eng.shakeIntensity = Math.max(eng.shakeIntensity, 22);
  sound.playUltimateBlast();

  const oppName = CHARACTER_DEFINITIONS[eng.duelOpponentId].name;
  if (eng.duelAi.playerRounds >= 2) {
    eng.duelAi.matchWinner = 'player';
    eng.duelAi.roundBanner = `CHIẾN THẮNG! (${eng.duelAi.playerRounds} - ${eng.duelAi.aiRounds})`;
    eng.duelAi.roundBannerTimer = 2.5;
    eng.duelAi.roundTransitionTimer = 1.9;
    eng.souls += 95;
    eng.pushEvent('ko', `THẮNG 1v1 DUEL VS ${oppName}! +95 XU VÀNG`);
  } else if (eng.duelAi.aiRounds >= 2) {
    eng.duelAi.matchWinner = 'ai';
    eng.duelAi.roundBanner = `THẤT BẠI! (${eng.duelAi.playerRounds} - ${eng.duelAi.aiRounds})`;
    eng.duelAi.roundBannerTimer = 2.5;
    eng.duelAi.roundTransitionTimer = 1.9;
    eng.pushEvent('ko', `${oppName} [AI] THẮNG TRẬN DUEL!`);
  } else {
    eng.duelAi.roundNumber++;
    eng.duelAi.roundBanner =
      winner === 'player'
        ? `K.O.! BẠN THẮNG HIỆP (${eng.duelAi.playerRounds} - ${eng.duelAi.aiRounds})`
        : `K.O.! ${oppName} THẮNG HIỆP (${eng.duelAi.playerRounds} - ${eng.duelAi.aiRounds})`;
    eng.duelAi.roundBannerTimer = 2.0;
    eng.duelAi.roundTransitionTimer = 1.85;
  }
  eng.emitHud(true);
}
