import type { StickmanGameEngine } from '../../engine';
import { PLAYER_ATTACKS } from '../../attacks';
import { sound } from '../../audio';
import { CHARACTER_DEFINITIONS } from '../../classes';

import { isSonLam } from '../sonLamAttacks';
import { castRoninSkillE } from '../sharedSkills';


import { TAKAYO_ROBOT_E_CD } from '../takayo';
import { type TakiiroTargetView } from '../takiiro';
import { ENADER_CONFIG } from '../enader';
import { KOHANO_CONFIG } from '../kohano';
import { DENRAI_E } from '../denrai';
import { dispatchSupportSkillE } from '../supportHeroesRuntime';
import { dispatchLegendarySkillE } from '../legendaryHeroes';


export function dispatchSkillEImpl(eng: StickmanGameEngine): void {
  if ((eng.characterId === 'centone' || eng.characterId === 'boeshoko') &&
      (eng.player.currentAttack || eng.player.state === 'dodge' || eng.isPlayerActionLocked(eng.player))) return;
  if (eng.isPlayerTimeFrozen()) return;
  if (eng.duelPartner?.kohano.choke && !eng.duelPartner.kohano.choke.resolved) {
    eng.duelPartner.kohano.mashResist();
    if (eng.player) {
      eng.vfx.spawnFloatingText(eng.player.x, eng.player.y - 114, 'KHÁNG CỰ [E]!', 0x38bdf8, 15);
    }
    return;
  }
  if (eng.enemyTraits.isSkillLocked('E')) return;
  if (eng.mode === 'pvp_local' && eng.player.state === 'impaled') return;
  if (isSonLam(eng.characterId)) {
    eng.trySonLamAction(eng.characterId, 'e');
    return;
  }
  const p = eng.player;
  if (p.state === 'kazetsuStormSlash') return;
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
  // If ChinD is ALREADY aiming Skill E Radar -> pressing E again locks & fires the 20m Fire Spear!
  if (eng.characterId === 'chind' && p.state === 'chindAimE') {
    eng.fireChindSpearE();
    return;
  }

  // If Mujinkafu has an active E Afterimage Blade -> pressing E again IMMEDIATELY cuts back (no extra CD)!
  if (eng.characterId === 'mujinkafu' && eng.mujinkafu.afterimage.active) {
    if (eng.mujinkafu.triggerVoidReturnE(eng.buildMujinkafuCtx())) {
      eng.beginAttack(p, PLAYER_ATTACKS.mujinkafuVoidReturn);
    }
    return;
  }

  // If Juraen is already pinning his E Parabolic Leap -> pressing E again confirms at cursor X!
  if (eng.characterId === 'juraen' && eng.juraen.aimingE) {
    eng.confirmJuraenLeap();
    return;
  }

  if (eng.skillECooldown > 0 && eng.phase === 'playing') return;
  if (dispatchLegendarySkillE(eng)) return;
  if (eng.waitForRoninRecovery('skillE')) return;

  if (eng.characterId === 'takayo' && eng.takayo.isRobotActive()) {
    if (p.currentAttack) return;
    eng.skillECooldown = TAKAYO_ROBOT_E_CD * eng.getEffectiveCooldownMult();
    const target = eng.hasMousePos && eng.phase === 'playing'
      ? eng.getMouseWorldPos() : { x: p.x + p.facing * 240, y: p.y - 64 * p.scale };
    eng.startTakayoRocketPunch(p, target);
    eng.pushEvent('takayo', 'ĐẤM TÊN LỬA!');
    return;
  }

  // Juraen Lance E Pin-Aim enters aiming BEFORE starting CD (and requires Lance in hand!)
  if (eng.characterId === 'juraen' && eng.juraen.form === 'lance') {
    if (eng.juraen.isBusy() || p.currentAttack || eng.isPlayerActionLocked(p)) return;
    if (!eng.juraen.hasLance) {
      eng.vfx.spawnFloatingText(p.x, p.y - 114, 'MẤT GIÁO! CHẠY NHẶT HOẶC [R] SANG PHÁO!', 0xfb923c, 16);
      return;
    }
    const mouseX = eng.hasMousePos ? eng.getMouseWorldPos().x : p.x + p.facing * 360;
    eng.juraen.startELeapAim(mouseX, eng.arena.arenaLeft, eng.arena.arenaRight);
    return;
  }

  // Enader E enters City Illusion (CD starts AFTER all 10 NPCs die!)
  if (eng.characterId === 'enader') {
    if (eng.enader.cityActive) {
      eng.vfx.spawnFloatingText(p.x, p.y - 114, `ẢO ẢNH ĐANG HOẠT ĐỘNG (${eng.enader.npcs.length}/10 NPC)`, 0x22d3ee, 14);
      return;
    }
    eng.enader.activateCityIllusion(p.x, eng.arena.groundY, eng.arena.arenaRight - eng.arena.arenaLeft);
    eng.arena.setOverrideScene('enader_city');
    eng.cinematicMotion.setEnaderCityVision(true, ENADER_CONFIG.cityVisionZoomDivisor);
    eng.beginAttack(p, PLAYER_ATTACKS.enaderCityE);
    eng.vfx.spawnAuraRing(p.x, p.y - 44, 0x06b6d4, 220);
    eng.pushEvent('enader', `ẢO ẢNH THÀNH PHỐ: 10 NPC (${ENADER_CONFIG.npcMaxHp} HP) · +40% TẦM NHÌN!`);
    return;
  }

  // Takii-ro [E] Invisible Pull: check valid target within 14m BEFORE consuming cooldown!
  if (eng.characterId === 'takiiro') {
    if (eng.takiiro.meteorQ || eng.takiiro.pullE) return;
    const mw =
      eng.phase === 'playing' && eng.hasMousePos
        ? eng.getMouseWorldPos()
        : { x: p.x + p.facing * 320, y: p.y - 48 };
    const targets: TakiiroTargetView[] = eng.targetableEnemies().map((e) => ({
      id: e.id,
      x: e.x,
      y: e.y,
      hp: e.hp,
      maxHp: e.maxHp,
      isBoss: e.isBoss,
      isDummy: e.isDummy,
      state: e.state,
    }));
    const started = eng.takiiro.beginPullE(
      p.x,
      p.y,
      p.facing,
      mw,
      targets,
      eng.arena.arenaLeft,
      eng.arena.arenaRight,
      eng.stats.heroLevel
    );
    if (!started) {
      eng.vfx.spawnFloatingText(p.x, p.y - 116, 'KHÔNG CÓ ĐỊCH TRONG 14M!', 0x4ade80, 14);
      return;
    }
    p.facing = started.facing;
    const baseE = CHARACTER_DEFINITIONS.takiiro.stats.baseCdE;
    eng.skillECooldown = baseE * eng.getEffectiveCooldownMult();
    eng.applySkillHpCost();
    eng.beginAttack(p, PLAYER_ATTACKS.takiiroPullE);
    sound.playSkillE();
    eng.vfx.spawnAuraRing(started.targetX, started.targetY - 46, 0x4ade80, 74);
    eng.pushEvent(
      'takiiro',
      started.targetIsBoss
        ? 'E: NÉN TRỌNG LỰC CRIT!'
        : 'E: ẤN KÉO VÔ HÌNH!'
    );
    return;
  }

  if (dispatchSupportSkillE(eng)) return;

  const baseE = CHARACTER_DEFINITIONS[eng.characterId].stats.baseCdE;
  const cd = baseE * eng.getEffectiveCooldownMult();
  eng.skillECooldown = cd;
  eng.applySkillHpCost();
  if (eng.characterId === 'centone' || eng.characterId === 'boeshoko') {
    let facing = eng.getRadarAimFacing(p);
    if (eng.characterId === 'centone') {
      const aim = eng.hasMousePos && eng.phase === 'playing'
        ? eng.getMouseWorldPos()
        : { x: p.x + p.facing * 420, y: p.y - 48 };
      eng.centone.setAimFromTarget(p.x, p.y - 48, aim.x, aim.y, p.facing);
      if (Math.abs(aim.x - p.x) > 8) facing = aim.x >= p.x ? 1 : -1;
    }
    eng.beginAttack(p, PLAYER_ATTACKS[eng.characterId + 'SkillE'], facing);
    return;
  }

  if (eng.characterId === 'kohano') {
    const mw =
      eng.phase === 'playing' && eng.hasMousePos
        ? eng.getMouseWorldPos()
        : { x: p.x + p.facing * 320, y: p.y - 48 };
    if (Math.abs(mw.x - p.x) > 12) p.facing = mw.x >= p.x ? 1 : -1;
    p.invincibleTimer = Math.max(p.invincibleTimer, KOHANO_CONFIG.eBackflipDuration + 0.06);
    p.vx = -p.facing * KOHANO_CONFIG.eBackflipSpeed;
    p.vy = -210;
    eng.kohano.beginE(p.x, p.y, p.facing, mw);
    eng.beginAttack(p, PLAYER_ATTACKS.kohanoSkillE);
    sound.playDash();
    eng.pushEvent('kohano', 'E: LỘN NÉ → LAO CHÉM KHÓA Q (2.8s) · [R] THOÁT!');
    return;
  }

  if (eng.characterId === 'takayo') {
    const mw = eng.phase === 'playing' && eng.hasMousePos ? eng.getMouseWorldPos() : null;
    if (mw && Math.abs(mw.x - p.x) > 12) p.facing = mw.x >= p.x ? 1 : -1;
    p.invincibleTimer = 0.24;
    eng.takayo.startGrabDashE(p.x, p.facing);
    eng.beginAttack(p, PLAYER_ATTACKS.takayoSkillE);
    sound.playTakayoGrabSlam();
    return;
  }

  if (eng.characterId === 'oceanor') {
    const mw = eng.phase === 'playing' && eng.hasMousePos ? eng.getMouseWorldPos() : { x: p.x + p.facing * 420, y: p.y - 48 };
    if (Math.abs(mw.x - p.x) > 12) p.facing = mw.x >= p.x ? 1 : -1;
    eng.beginAttack(p, PLAYER_ATTACKS.oceanorSkillE, p.facing);
    eng.oceanor.fireOceanLightningE(eng.buildOceanorCtx(mw));
    return;
  }

  if (eng.characterId === 'huyiyang') {
    const mw = eng.phase === 'playing' && eng.hasMousePos ? eng.getMouseWorldPos() : { x: p.x + p.facing * 420, y: p.y - 48 };
    if (Math.abs(mw.x - p.x) > 12) p.facing = mw.x >= p.x ? 1 : -1;
    eng.huyiyang.launchFirecrackerStringE(eng.buildHuyiyangCtx(mw));
    eng.beginAttack(p, PLAYER_ATTACKS.huyiyangSkillE);
    return;
  }

  if (eng.characterId === 'kensei') {
    const mw = eng.phase === 'playing' && eng.hasMousePos ? eng.getMouseWorldPos() : { x: p.x + p.facing * 260, y: p.y - 48 };
    if (Math.abs(mw.x - p.x) > 12) p.facing = mw.x >= p.x ? 1 : -1;
    eng.kensei.startParryE(eng.buildKenseiCtx(mw));
    const dur = (eng.kensei.isDomainActive() ? 0.4 : 0.24) + 0.18;
    eng.beginAttack(p, { ...PLAYER_ATTACKS.kenseiParryE, duration: dur });
    return;
  }

  if (eng.characterId === 'chronos') {
    const mw = eng.phase === 'playing' && eng.hasMousePos ? eng.getMouseWorldPos() : { x: p.x + p.facing * 320, y: p.y - 48 };
    p.invincibleTimer = 0.3;
    eng.chronos.triggerRewindE(eng.buildChronosCtx(mw));
    eng.beginAttack(p, PLAYER_ATTACKS.chronosRewindE);
    return;
  }

  if (eng.characterId === 'nagozae') {
    const mw = eng.phase === 'playing' && eng.hasMousePos ? eng.getMouseWorldPos() : { x: p.x + p.facing * 320, y: p.y - 48 };
    p.invincibleTimer = 0.24;
    eng.nagozae.castSkillE(eng.buildNagozaeCtx(mw));
    eng.beginAttack(p, PLAYER_ATTACKS.nagozaeSkillE);
    return;
  }

  if (eng.characterId === 'zhiming') {
    if (eng.zhiming.drawingQ) return;
    const mw = eng.phase === 'playing' && eng.hasMousePos ? eng.getMouseWorldPos() : { x: p.x + p.facing * 340, y: p.y - 52 };
    if (eng.isAirborne(p)) {
      // Air E: Mid-Air Wine Drink -> Drunken Sword (5.5s) + short 1.2s CD to combo into Ground E Wine-Flared Fire!
      eng.skillECooldown = 1.2 * eng.getEffectiveCooldownMult();
      p.vy = Math.min(p.vy, -110);
      eng.zhiming.startAirDrinkE(eng.buildZhiMingCtx(mw));
      eng.beginAttack(p, PLAYER_ATTACKS.zhimingAirDrinkE);
      return;
    }
    if (Math.abs(mw.x - p.x) > 12) p.facing = mw.x >= p.x ? 1 : -1;
    const res = eng.zhiming.startBreathE(eng.buildZhiMingCtx(mw));
    eng.beginAttack(p, { ...PLAYER_ATTACKS.zhimingBreathE, duration: res.duration + 0.04 });
    return;
  }

  if (eng.characterId === 'tfuneon') {
    if (eng.tfuneon.isBusy() || eng.tfuneon.smgActive) return;
    const mw = eng.phase === 'playing' && eng.hasMousePos ? eng.getMouseWorldPos() : { x: p.x + p.facing * 320, y: p.y - 48 };
    if (Math.abs(mw.x - p.x) > 12) p.facing = mw.x >= p.x ? 1 : -1;
    if (eng.isAirborne(p)) {
      p.invincibleTimer = 0.3;
      eng.tfuneon.startAirHeadbashE(p.x, p.y, p.facing);
      eng.beginAttack(p, PLAYER_ATTACKS.tfuneonAirHeadbashE);
    } else {
      eng.tfuneon.triggerShockShoveE(eng.buildTFuneonCtx(mw));
      eng.beginAttack(p, PLAYER_ATTACKS.tfuneonShockE);
    }
    return;
  }

  if (eng.characterId === 'veldris') {
    const mw =
      eng.phase === 'playing' && eng.hasMousePos
        ? eng.getMouseWorldPos()
        : { x: p.x + p.facing * 380, y: p.y - 52 };
    if (Math.abs(mw.x - p.x) > 10) p.facing = mw.x >= p.x ? 1 : -1;
    const muzzle = { x: p.x + p.facing * 24, y: p.y - 52 };
    const angle = Math.atan2(mw.y - muzzle.y, mw.x - muzzle.x);
    eng.veldrisAimAngle = angle;
    eng.veldrisAimHoldTimer = 0.65;
    p.invincibleTimer = Math.max(p.invincibleTimer, 0.34);
    // Vaulting backflip away from aim direction to keep >5m sniper distance!
    p.vx = -p.facing * 520;
    p.vy = -310;
    eng.veldris.fireTetherE(muzzle, angle, eng.buildVeldrisCtx(mw, angle));
    eng.beginAttack(p, PLAYER_ATTACKS.veldrisSkillE);
    return;
  }

  if (eng.characterId === 'mujinkafu') {
    if (eng.mujinkafu.drawingQ) return;
    const targetMouseX =
      eng.phase === 'playing' && eng.hasMousePos
        ? eng.getMouseWorldPos().x
        : p.x + p.facing * 260;
    p.facing = targetMouseX >= p.x ? 1 : -1;
    p.invincibleTimer = 0.2;
    eng.mujinkafu.startVoidStepE(
      p.x,
      eng.arena.groundY,
      targetMouseX,
      eng.arena.arenaLeft,
      eng.arena.arenaRight,
      () => sound.playMujinkafuVoidStep(),
      (label) => eng.pushEvent('mujinkafu', label)
    );
    eng.beginAttack(p, PLAYER_ATTACKS.mujinkafuVoidStep, p.facing);
    return;
  }

  if (eng.characterId === 'juraen') {
    if (eng.juraen.isBusy()) return;
    const moveDir = eng.getMoveInput();
    if (moveDir !== 0) p.facing = moveDir;
    // E in Cannon Form -> Hook Chain pull into enemy (50% Armor Pen), switch to melee & +1 Ammo!
    p.invincibleTimer = 0.28;
    eng.beginAttack(p, PLAYER_ATTACKS.juraenSkillEHook);
    eng.juraen.triggerEHook(p.x, p.y, p.facing, eng.getJuraenEnemyTargets(), () => sound.playJuraenHookBlast());
    return;
  }

  if (eng.characterId === 'gnyx') {
    // UI click / lobby preview fallback for G-Nyx E -> quick Pull (or Throw if puppet is close)
    const gnyxMaxE = 6.0 * eng.getEffectiveCooldownMult();
    eng.gnyx.beginHoldE(0, 'lobby');
    eng.gnyx.holdETimer = Math.abs(eng.gnyx.puppetX - p.x) < 120 ? 0.35 : 0.05;
    const didCast = eng.gnyx.releaseHoldE(
      p.x,
      p.y,
      { x: p.x + p.facing * 320, y: eng.arena.groundY - 10 },
      eng.arena.groundY,
      eng.arena.arenaLeft,
      eng.arena.arenaRight,
      gnyxMaxE,
      {
        setSkillECooldown: (val) => {
          eng.skillECooldown = val;
        },
        spawnAuraRing: (x, y, color, radius) => eng.vfx.spawnAuraRing(x, y, color, radius),
        spawnFloatingText: (x, y, text, color, size) => eng.vfx.spawnFloatingText(x, y, text, color, size),
        pushEvent: (label) => eng.pushEvent('gnyx', label),
        playDash: () => sound.playGNyxPuppetYank(),
      }
    );
    if (didCast) {
      eng.beginAttack(p, PLAYER_ATTACKS.gnyxSkillE);
    }
    return;
  }

  if (eng.characterId === 'kazetsu') {
    // KAZETSU E: Ngự Phong Bộ — 4.4m dash (45° diagonal on air, 1x/jump), 0.18s i-frame, +25 Gió!
    const moveDir = eng.getMoveInput();
    if (moveDir !== 0) p.facing = moveDir;
    if (eng.isAirborne(p)) {
      if (p.airSkillUsed) return;
      p.airSkillUsed = true;
      p.invincibleTimer = 0.18;
      p.vy = -460; // 45° upward-forward wind dash!
      eng.kazetsu.onSkillEStart();
      eng.beginAttack(p, PLAYER_ATTACKS.kazetsuAirSkillE);
      eng.vfx.spawnAerialVortex(p.x, p.y - 44, p.palette, eng.stats.vfxScale * 1.1);
    } else {
      p.invincibleTimer = 0.18;
      eng.kazetsu.onSkillEStart();
      eng.beginAttack(p, PLAYER_ATTACKS.kazetsuSkillE);
      eng.vfx.spawnAuraRing(p.x, p.y - 42, 0xbef264, 112 * eng.stats.vfxScale);
    }
    sound.playKazetsuWindDash();
    return;
  }

  if (eng.characterId === 'aether') {
    // AETHER E: 180° Slow Sweeping Lightning Beam (40% Slow 2s, +15% Magic Pen, 110% Burst!)
    const moveDir = eng.getMoveInput();
    if (moveDir !== 0) p.facing = moveDir;
    eng.aetherBeamAngle = p.facing === 1 ? 0 : Math.PI;
    eng.aetherBeamTimer = PLAYER_ATTACKS.aetherBeamE.duration;
    eng.aetherBeamTickAcc = 0;
    eng.aetherBeamHitIds.clear();
    eng.aetherBeamBurstDone = false;
    eng.beginAttack(p, PLAYER_ATTACKS.aetherBeamE);
    sound.playLightningBeam();
    eng.vfx.spawnAuraRing(p.x, p.y - 52, 0x38bdf8, 110);
    eng.pushEvent('aether', 'LÔI QUANG 180° — XUYÊN 15% GIÁP PHÉP!');
    return;
  }

  if (eng.characterId === 'chind') {
    // CHIND E: Step back, bow head looking up, 3.0s (+5% in Aberration) Slow-Mo Conical Radar (NO auto-aim!)
    eng.chindAimTimer = 3.0 * eng.getEffectiveDurationMult();
    eng.chindRadarPhase = 0;
    eng.chindLobbyAutoFireE = false;
    eng.beginAttack(p, PLAYER_ATTACKS.chindAimE, eng.getRadarAimFacing(p));
    p.vx = -p.facing * 260;
    sound.playChainWhip(false);
    eng.pushEvent('chind', 'RADAR QUÉT 3s — CLICK / E BẮN XÍCH LỬA 10M!');
    return;
  }

  if (eng.characterId === 'denrai') {
    eng.denraiStealthTimer = DENRAI_E.stealthSeconds;
    eng.clearFighterControl(p);
    eng.beginAttack(p, PLAYER_ATTACKS.denraiTossCoin);
    sound.playCoinToss();
    if (!eng.isDenraiHiddenFromViewer(p)) eng.vfx.spawnAuraRing(p.x, p.y - 46, 0x34d399, 88);
    eng.pushEvent('venom', 'TÀNG HÌNH: MIỄN SÁT THƯƠNG, TĂNG 50% TỐC CHẠY!');
    return;
  }

  if (eng.characterId === 'alkone') {
    // ALKONE E: Swing arm back & throw 1 piercing dagger!
    eng.beginAttack(p, PLAYER_ATTACKS.alkoneThrowE);
    sound.playDaggerThrow();
    return;
  }

  // RONIN E: Ground Blazing Pierce / Aerial Meteor Dive (SHARED KIT — AI Duel gọi cùng hàm này)
  castRoninSkillE(p, eng.buildSharedSkillEnv(p, false));
}
