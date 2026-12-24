import type { StickmanGameEngine } from '../../engine';
import type { Vec2 } from '../../types';
import { PLAYER_ATTACKS } from '../../attacks';
import { sound } from '../../audio';


import { isSonLam } from '../sonLamAttacks';


import { MUJINKAFU_BASIC_MANA_COST, MUJINKAFU_DASH_MANA_COST } from '../mujinkafu';
import { battleRandom } from '../../features/duelRandom';
import { TAKIIRO_CONFIG } from '../takiiro';
import { ENADER_CONFIG } from '../enader';
import { KOHANO_CONFIG } from '../kohano';
import { dispatchSupportBasicAttack } from '../supportHeroesRuntime';
import { dispatchLegendaryBasicAttack, fireRuanguangDiveF } from '../legendaryHeroes';


export function dispatchBasicAttackImpl(eng: StickmanGameEngine, clickWorld?: Vec2): void {
  if (eng.isPlayerTimeFrozen()) return;
  if (isSonLam(eng.characterId)) {
    eng.trySonLamAction(eng.characterId, 'basic', clickWorld);
    return;
  }
  const p = eng.player;

  // If ChinD is currently mid Blossom Dash-Through -> Left-Click right as ChinD touches enemy leaves a Blood Suture Cut & teleports to initial LMB destination!
  if (eng.characterId === 'chind' && eng.chindBlossomDash) {
    if (eng.stoneStopsBlink(p, eng.chindBlossomDash.destX, eng.chindBlossomDash.destY, true)) {
      eng.chindBlossomDash = null;
      return;
    }
    const cutLanded = eng.chindMarks.tryTriggerDashTouchCut(eng.buildChinDMarksCtx());
    if (cutLanded) {
      const dash = eng.chindBlossomDash;
      eng.chindBlossomDash = null;
      const oldX = p.x;
      const oldY = p.y - 48;
      p.x = dash.destX;
      p.y = dash.destY;
      p.vx = 0;
      p.vy = 0;
      p.state = p.y < eng.arena.groundY - 12 ? 'fall' : 'idle';
      p.invincibleTimer = Math.max(p.invincibleTimer, 0.14);
      eng.vfx.spawnBlinkBeam(oldX, oldY, p.x, p.y - 48, 0xf472b6, 0xfdf2f8);
      eng.vfx.spawnAuraRing(p.x, p.y - 48, 0xf472b6, 62);
      sound.playBlink();
      return;
    }
    return;
  }

  // If ChinD is currently aiming Skill E Radar -> clicking IMMEDIATELY locks & fires the 10m Fire Spear!
  if (eng.characterId === 'chind' && p.state === 'chindAimE') {
    eng.fireChindSpearE();
    return;
  }

  // If Ronin is currently hovering in Q (7s Manual Aim) -> clicking IMMEDIATELY launches all 15 swords straight at cursor!
  if (eng.characterId === 'ronin' && eng.roninAimingQTimer > 0 && !eng.roninQSwordsFired) {
    const aim = clickWorld ?? (eng.hasMousePos ? eng.getMouseWorldPos() : { x: p.x + p.facing * 420, y: eng.arena.groundY - 40 });
    eng.fireRoninAimedSwords(aim);
    return;
  }

  if (eng.characterId === 'ruanguang' && p?.ruanguangFState === 'leap') {
    fireRuanguangDiveF(eng, clickWorld);
    return;
  }

  if (eng.isPlayerActionLocked(p)) return;
  if (dispatchSupportBasicAttack(eng, clickWorld)) return;
  if (dispatchLegendaryBasicAttack(eng, clickWorld)) return;
  if (eng.characterId === 'centone' || eng.characterId === 'boeshoko') {
    let facing = eng.getPointFacing(p, clickWorld) ?? eng.getRadarAimFacing(p);
    if (eng.characterId === 'centone') {
      const aim = clickWorld ?? (eng.hasMousePos ? eng.getMouseWorldPos() : { x: p.x + p.facing * 420, y: p.y - 48 });
      eng.centone.setAimFromTarget(p.x, p.y - 48, aim.x, aim.y, p.facing);
      if (Math.abs(aim.x - p.x) > 8) facing = aim.x >= p.x ? 1 : -1;
    }
    if (p.currentAttack) {
      if (!p.currentAttack.nextCombo) return;
      if (p.stateTime >= p.currentAttack.cancelAfter / p.attackSpeedScale) {
        eng.beginAttack(p, PLAYER_ATTACKS[p.currentAttack.nextCombo], facing);
      } else {
        p.bufferedAttack = true;
        p.bufferedAttackFacing = facing;
      }
      return;
    }
    if (eng.attackCooldown > 0 || p.state === 'dodge') return;
    const air = eng.isAirborne(p);
    if (air && p.airComboUsed) return;
    if (air) p.airComboUsed = true;
    eng.beginAttack(p, PLAYER_ATTACKS[eng.characterId + (air ? 'Air' : 'Attack1')], facing);
    return;
  }
  if (eng.characterId === 'ronin' && p.currentAttack?.nextCombo) eng.combatFeel.clearBuffer();

  // --- MUJINKAFU INVISIBLE BLADE ASSASSIN (7★) KIT ---
  if (eng.characterId === 'mujinkafu') {
    if (eng.mujinkafu.drawingQ || eng.mujinkafu.isVoidDashing()) return;
    const facing = eng.getPointFacing(p, clickWorld, 10) ?? (eng.getMoveInput() || p.facing);

    if (p.currentAttack && p.currentAttack.nextCombo) {
      const cancelAt = p.currentAttack.cancelAfter / p.attackSpeedScale;
      if (p.stateTime >= cancelAt) {
        if (
          eng.mujinkafu.tryConsumeBasicMana(
            MUJINKAFU_BASIC_MANA_COST,
            p.x,
            p.y,
            (x, y, t, c, s) => eng.vfx.spawnFloatingText(x, y, t, c, s)
          )
        ) {
          eng.beginAttack(p, PLAYER_ATTACKS[p.currentAttack.nextCombo], facing);
        }
      } else {
        p.bufferedAttack = true;
        p.bufferedAttackFacing = facing;
      }
      return;
    }

    if (eng.attackCooldown > 0) return;
    if (p.state === 'dodge' && p.stateTime < 0.12) return;

    if (eng.isAirborne(p)) {
      if (p.airComboUsed) return;
      if (
        !eng.mujinkafu.tryConsumeBasicMana(
          MUJINKAFU_BASIC_MANA_COST,
          p.x,
          p.y,
          (x, y, t, c, s) => eng.vfx.spawnFloatingText(x, y, t, c, s)
        )
      ) {
        return;
      }
      p.airComboUsed = true;
      eng.beginAttack(p, PLAYER_ATTACKS.mujinkafuAirSlash, facing);
      return;
    }

    const moveDir = eng.getMoveInput();
    if (moveDir !== 0 && Math.abs(p.vx) > 220) {
      if (
        !eng.mujinkafu.tryConsumeBasicMana(
          MUJINKAFU_DASH_MANA_COST,
          p.x,
          p.y,
          (x, y, t, c, s) => eng.vfx.spawnFloatingText(x, y, t, c, s)
        )
      ) {
        return;
      }
      eng.beginAttack(p, PLAYER_ATTACKS.mujinkafuDashSlash, facing);
    } else {
      if (
        !eng.mujinkafu.tryConsumeBasicMana(
          MUJINKAFU_BASIC_MANA_COST,
          p.x,
          p.y,
          (x, y, t, c, s) => eng.vfx.spawnFloatingText(x, y, t, c, s)
        )
      ) {
        return;
      }
      eng.mujinkafu.onBasicChainStart();
      eng.beginAttack(p, PLAYER_ATTACKS.mujinkafuAtk1, facing);
    }
    return;
  }

  // --- JURAEN HYBRID GUNLANCE KIT ---
  if (eng.characterId === 'juraen') {
    // Pressing Click while Q Radar is sweeping -> FIRE SPEAR IMMEDIATELY!
    if (eng.juraen.aimingQ) {
      eng.fireJuraenAimedSpear((heavy) => sound.playGunshot(heavy));
      return;
    }

    // Pressing Click while E Pin-Aim is active -> LAUNCH PARABOLIC LEAP SLAM TO CLICKED X!
    if (eng.juraen.aimingE) {
      eng.confirmJuraenLeap(clickWorld?.x);
      return;
    }

    if (eng.juraen.isBusy() || p.state === 'juraenLeapLand') return;

    if (eng.juraen.form === 'cannon') {
      if (eng.attackCooldown > 0) return;
      if (p.currentAttack && p.stateTime < p.stateDuration * 0.72) return;
      if (eng.isAirborne(p)) {
        if (p.airComboUsed) return;
        p.airComboUsed = true;
        eng.fireJuraenCannonBasic(true, clickWorld);
      } else {
        eng.fireJuraenCannonBasic(false, clickWorld);
      }
      return;
    }

    // Melee Form: Lance 3-hit combo when holding Lance, OR fast Dagger 2-hit combo when Lance is thrown!
    const facing = eng.getPointFacing(p, clickWorld);
    if (p.currentAttack && p.currentAttack.nextCombo) {
      const cancelAt = p.currentAttack.cancelAfter / p.attackSpeedScale;
      if (p.stateTime >= cancelAt) {
        eng.beginAttack(p, PLAYER_ATTACKS[p.currentAttack.nextCombo], facing);
      } else {
        p.bufferedAttack = true;
        p.bufferedAttackFacing = facing;
      }
      return;
    }

    if (eng.attackCooldown > 0) return;
    if (p.state === 'dodge' && p.stateTime < 0.14) return;
    if (!eng.juraen.hasLance) {
      if (eng.isAirborne(p)) {
        if (p.airComboUsed) return;
        p.airComboUsed = true;
        eng.beginAttack(p, PLAYER_ATTACKS.juraenAirDagger, facing);
        return;
      }
      eng.beginAttack(p, PLAYER_ATTACKS.juraenDagger1, facing);
      return;
    }
    if (eng.isAirborne(p)) {
      if (p.airComboUsed) return;
      p.airComboUsed = true;
      eng.beginAttack(p, PLAYER_ATTACKS.juraenAirLance, facing);
      return;
    }
    eng.beginAttack(p, PLAYER_ATTACKS.juraenLance1, facing);
    return;
  }

  // --- TAKAYO MECHA TITAN FIGHTER KIT ---
  if (eng.characterId === 'takayo') {
    if (eng.takayo.isGrabDashing() || p.state === 'takayoRocketPunchE') return;
    if (p.currentAttack && p.currentAttack.nextCombo) {
      const cancelAt = p.currentAttack.cancelAfter / p.attackSpeedScale;
      if (p.stateTime >= cancelAt) {
        eng.beginAttack(p, PLAYER_ATTACKS[p.currentAttack.nextCombo]);
      } else {
        p.bufferedAttack = true;
      }
      return;
    }
    if (eng.attackCooldown > 0) return;
    if (p.state === 'dodge' && p.stateTime < 0.14) return;
    if (eng.isAirborne(p)) {
      if (p.airComboUsed) return;
      p.airComboUsed = true;
      eng.beginAttack(p, PLAYER_ATTACKS.takayoAir1);
      return;
    }
    const moveDir = eng.getMoveInput();
    if (moveDir !== 0 && Math.abs(p.vx) > 210) {
      eng.beginAttack(p, PLAYER_ATTACKS.takayoLunge);
    } else {
      eng.beginAttack(p, PLAYER_ATTACKS.takayoAttack1);
    }
    return;
  }

  // --- OCEANOR ABYSSAL TRIDENT SUMMONER KIT ---
  if (eng.characterId === 'oceanor') {
    if (p.currentAttack && p.currentAttack.nextCombo) {
      const cancelAt = p.currentAttack.cancelAfter / p.attackSpeedScale;
      if (p.stateTime >= cancelAt) {
        eng.beginAttack(p, PLAYER_ATTACKS[p.currentAttack.nextCombo]);
      } else {
        p.bufferedAttack = true;
      }
      return;
    }
    if (eng.attackCooldown > 0) return;
    if (p.state === 'dodge' && p.stateTime < 0.14) return;
    if (eng.isAirborne(p)) {
      if (p.airComboUsed) return;
      p.airComboUsed = true;
      eng.beginAttack(p, PLAYER_ATTACKS.oceanorAir1);
      return;
    }
    eng.beginAttack(p, PLAYER_ATTACKS.oceanorAttack1);
    return;
  }

  // --- HUYIYANG CHINESE FIRECRACKER MARKSMAN KIT ---
  if (eng.characterId === 'huyiyang') {
    if (eng.attackCooldown > 0) return;
    if (p.currentAttack && p.stateTime < p.stateDuration * 0.7) return;
    const aim = clickWorld ?? (eng.hasMousePos ? eng.getMouseWorldPos() : { x: p.x + p.facing * 320, y: p.y - 48 });
    if (Math.abs(aim.x - p.x) > 12) p.facing = aim.x >= p.x ? 1 : -1;
    const air = eng.isAirborne(p);
    if (air) {
      if (p.airComboUsed) return;
      p.airComboUsed = true;
      p.vx = -p.facing * 175;
      p.vy = Math.min(p.vy, -195);
    }
    eng.huyiyang.throwBasicFirecracker(eng.buildHuyiyangCtx(aim), air);
    eng.beginAttack(p, air ? PLAYER_ATTACKS.huyiyangAirThrow : PLAYER_ATTACKS.huyiyangThrow);
    eng.attackCooldown = 1.2 / eng.stats.attackSpeedMult;
    eng.attackMaxCooldown = eng.attackCooldown;
    return;
  }

  // --- KENSEI NODACHI PARRY FIGHTER (6★) KIT ---
  if (eng.characterId === 'kensei') {
    if (eng.kensei.isParryActive() || eng.kensei.isWhiffVulnerable() ||
      (eng.attackCooldown > 0 && !eng.kensei.isDomainActive())) return;
    if (p.currentAttack) {
      eng.combatFeel.queueInput('attack');
      return;
    }
    if (clickWorld && Math.abs(clickWorld.x - p.x) > 12) p.facing = clickWorld.x >= p.x ? 1 : -1;
    if (p.state === 'dodge' && p.stateTime < 0.14) return;
    if (eng.isAirborne(p)) {
      if (p.airComboUsed) return;
      p.airComboUsed = true;
      eng.beginAttack(p, PLAYER_ATTACKS.kenseiAir1);
    } else {
      const spec = PLAYER_ATTACKS[eng.kensei.nextGroundBasic(eng.clock)];
      eng.beginAttack(p, { ...spec, nextCombo: undefined });
    }
    eng.kensei.onBasicAttackSwing(eng.buildKenseiCtx(clickWorld ?? { x: p.x + p.facing * 260, y: p.y - 48 }));
    return;
  }

  // --- CHRONOS TIME-SPACE MAGE (5★) KIT ---
  if (eng.characterId === 'chronos') {
    if (eng.attackCooldown > 0) return;
    if (p.currentAttack && p.stateTime < p.stateDuration * 0.68) return;
    const aim = clickWorld ?? (eng.hasMousePos ? eng.getMouseWorldPos() : { x: p.x + p.facing * 360, y: p.y - 48 });
    if (Math.abs(aim.x - p.x) > 12) p.facing = aim.x >= p.x ? 1 : -1;
    const air = eng.isAirborne(p);
    if (air) {
      if (p.airComboUsed) return;
      p.airComboUsed = true;
      p.vx = -p.facing * 120;
      p.vy = Math.min(p.vy, -140);
    }
    eng.chronos.fireSandBolt(eng.buildChronosCtx(aim), air);
    eng.beginAttack(p, air ? PLAYER_ATTACKS.chronosAirCast : PLAYER_ATTACKS.chronosCast);
    eng.attackCooldown = 0.28 / eng.stats.attackSpeedMult;
    eng.attackMaxCooldown = eng.attackCooldown;
    return;
  }

  // --- NAGOZAE SHADOW CLONE ASSASSIN (5★) KIT ---
  if (eng.characterId === 'nagozae') {
    if (eng.nagozae.isUltActive()) return;
    const aim = clickWorld ?? (eng.hasMousePos ? eng.getMouseWorldPos() : { x: p.x + p.facing * 260, y: p.y - 48 });
    if (clickWorld && Math.abs(clickWorld.x - p.x) > 12) p.facing = clickWorld.x >= p.x ? 1 : -1;
    if (p.currentAttack && p.currentAttack.nextCombo) {
      const cancelAt = p.currentAttack.cancelAfter / p.attackSpeedScale;
      if (p.stateTime >= cancelAt) {
        const nextSpec = PLAYER_ATTACKS[p.currentAttack.nextCombo];
        eng.beginAttack(p, nextSpec);
        const step = nextSpec.state === 'nagozaeAttack4' ? 4 : nextSpec.state === 'nagozaeAttack3' ? 3 : 2;
        eng.nagozae.onPlayerBasicAttack(step, nextSpec.damage, eng.buildNagozaeCtx(aim));
      } else {
        p.bufferedAttack = true;
      }
      return;
    }
    if (eng.attackCooldown > 0) return;
    if (p.state === 'dodge' && p.stateTime < 0.12) return;
    if (eng.isAirborne(p)) {
      if (p.airComboUsed) return;
      p.airComboUsed = true;
      eng.beginAttack(p, PLAYER_ATTACKS.nagozaeAir1);
      eng.nagozae.onPlayerBasicAttack(1, PLAYER_ATTACKS.nagozaeAir1.damage, eng.buildNagozaeCtx(aim));
    } else {
      eng.beginAttack(p, PLAYER_ATTACKS.nagozaeAttack1);
      eng.nagozae.onPlayerBasicAttack(1, PLAYER_ATTACKS.nagozaeAttack1.damage, eng.buildNagozaeCtx(aim));
    }
    return;
  }

  // --- ZHIMING DRAGON WINE SWORD-MAGE (7★) KIT ---
  if (eng.characterId === 'zhiming') {
    if (eng.zhiming.drawingQ || eng.zhiming.breathTimer > 0) return;
    if (clickWorld && Math.abs(clickWorld.x - p.x) > 12) p.facing = clickWorld.x >= p.x ? 1 : -1;
    if (p.currentAttack && p.currentAttack.nextCombo) {
      const cancelAt = p.currentAttack.cancelAfter / p.attackSpeedScale;
      if (p.stateTime >= cancelAt) {
        eng.beginAttack(p, PLAYER_ATTACKS[p.currentAttack.nextCombo]);
      } else {
        p.bufferedAttack = true;
      }
      return;
    }
    if (eng.attackCooldown > 0) return;
    if (p.state === 'dodge' && p.stateTime < 0.14) return;
    if (eng.isAirborne(p)) {
      if (p.airComboUsed) return;
      p.airComboUsed = true;
      eng.beginAttack(p, PLAYER_ATTACKS.zhimingAir1);
    } else {
      eng.beginAttack(p, PLAYER_ATTACKS.zhimingAttack1);
    }
    return;
  }

  // --- TFUNEON SWAT TACTICAL HYBRID (5★) KIT ---
  if (eng.characterId === 'tfuneon') {
    if (eng.tfuneon.isBusy() || eng.tfuneon.smgActive || eng.tfuneon.isFortifying()) return;
    const aim = clickWorld ?? (eng.hasMousePos ? eng.getMouseWorldPos() : { x: p.x + p.facing * 360, y: p.y - 48 });
    const stance = eng.tfuneon.evaluateDistanceStance(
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

    if (stance === 'melee') {
      if (p.currentAttack && p.currentAttack.nextCombo) {
        const cancelAt = p.currentAttack.cancelAfter / p.attackSpeedScale;
        if (p.stateTime >= cancelAt) {
          eng.beginAttack(p, PLAYER_ATTACKS[p.currentAttack.nextCombo]);
        } else {
          p.bufferedAttack = true;
        }
        return;
      }
      if (eng.attackCooldown > 0) return;
      if (p.state === 'dodge' && p.stateTime < 0.14) return;
      if (eng.isAirborne(p)) {
        if (p.airComboUsed) return;
        p.airComboUsed = true;
        eng.beginAttack(p, PLAYER_ATTACKS.tfuneonAir1);
      } else {
        eng.beginAttack(p, PLAYER_ATTACKS.tfuneonBaton1);
      }
    } else {
      // Ranged (> 1.5m): High-damage Assault Rifle with recovery cooldown & reload!
      if (eng.attackCooldown > 0) return;
      if (p.currentAttack && p.stateTime < p.stateDuration * 0.72) return;
      if (Math.abs(aim.x - p.x) > 12) p.facing = aim.x >= p.x ? 1 : -1;
      const air = eng.isAirborne(p);
      if (air && p.airComboUsed) return;
      const fired = eng.tfuneon.fireRifleShot(eng.buildTFuneonCtx(aim));
      if (fired) {
        if (air) p.airComboUsed = true;
        eng.beginAttack(p, air ? PLAYER_ATTACKS.tfuneonAirRifle : PLAYER_ATTACKS.tfuneonRifleShot);
        eng.attackCooldown = 0.42 / eng.stats.attackSpeedMult;
        eng.attackMaxCooldown = eng.attackCooldown;
      }
    }
    return;
  }

  // --- VELDRIS ECLIPSE RAIL-CROSSBOW MARKSMAN (A · 5★) KIT ---
  if (eng.characterId === 'veldris') {
    if (eng.attackCooldown > 0) return;
    if (p.currentAttack && p.stateTime < p.stateDuration * 0.65) return;
    const aim =
      clickWorld ??
      (eng.hasMousePos
        ? eng.getMouseWorldPos()
        : { x: p.x + p.facing * 420, y: p.y - 54 });
    const muzzleX = p.x + p.facing * 26;
    const muzzleY = p.y - 54;
    if (Math.abs(aim.x - p.x) > 10) p.facing = aim.x >= p.x ? 1 : -1;
    const angle = Math.atan2(aim.y - muzzleY, aim.x - muzzleX);
    eng.veldrisAimAngle = angle;
    eng.veldrisAimHoldTimer = 0.52;
    const air = eng.isAirborne(p);
    if (air && p.airComboUsed) return;
    const { wasPierce } = eng.veldris.fireBasicShot(
      { x: muzzleX, y: muzzleY },
      angle,
      eng.buildVeldrisCtx(aim, angle)
    );
    if (air) p.airComboUsed = true;
    eng.beginAttack(
      p,
      wasPierce
        ? PLAYER_ATTACKS.veldrisPierceShot
        : air
        ? PLAYER_ATTACKS.veldrisAirShoot
        : PLAYER_ATTACKS.veldrisShoot
    );
    eng.attackCooldown = (wasPierce ? 0.4 : 0.31) / eng.stats.attackSpeedMult;
    eng.attackMaxCooldown = eng.attackCooldown;
    return;
  }

  // --- KOHANO (S+ PURE STREET ASSASSIN): 5-HIT IRON BAT COMBO (0.7s recovery, hit 5 = ×2 DMG) ---
  if (eng.characterId === 'kohano') {
    if (eng.kohano.choke && !eng.kohano.choke.resolved) return;
    if (p.currentAttack && p.currentAttack.nextCombo) {
      const cancelAt = p.currentAttack.cancelAfter / p.attackSpeedScale;
      if (p.stateTime >= cancelAt) {
        eng.beginAttack(p, PLAYER_ATTACKS[p.currentAttack.nextCombo]);
        if (p.currentAttack?.state === 'kohanoAttack5') {
          eng.attackCooldown = KOHANO_CONFIG.comboRecoverySeconds / eng.stats.attackSpeedMult;
          eng.attackMaxCooldown = eng.attackCooldown;
        }
      } else {
        p.bufferedAttack = true;
      }
      return;
    }
    if (eng.attackCooldown > 0) return;
    if (p.state === 'dodge' && p.stateTime < 0.14) return;
    if (eng.isAirborne(p)) {
      if (p.airComboUsed) return;
      p.airComboUsed = true;
      eng.beginAttack(p, PLAYER_ATTACKS.kohanoAir1);
      return;
    }
    eng.beginAttack(p, PLAYER_ATTACKS.kohanoAttack1);
    return;
  }

  // --- ENADER (SS MARKSMAN): 8-SHOT PISTOL (25m, 0.15s, 2.0s/1.7s reload) / SCOUTER SNIPER (2s) ---
  if (eng.characterId === 'enader') {
    const aim =
      clickWorld ??
      (eng.hasMousePos
        ? eng.getMouseWorldPos()
        : { x: p.x + p.facing * 480, y: p.y - 52 });
    const muzzleX = p.x + p.facing * 26;
    const muzzleY = p.y - 52;
    if (Math.abs(aim.x - p.x) > 10) p.facing = aim.x >= p.x ? 1 : -1;
    eng.enaderAimAngle = Math.atan2(aim.y - muzzleY, aim.x - muzzleX);
    const enaderLv = eng.stats.heroLevel;
    const cityAsMult = eng.enader.getCityAttackSpeedMult(enaderLv);
    if (eng.enader.sniperActive) {
      if (eng.enader.beginSniperShot(muzzleX, muzzleY, aim.x, aim.y, eng.arena.arenaRight - eng.arena.arenaLeft, enaderLv)) {
        eng.beginAttack(p, PLAYER_ATTACKS.enaderSniperFire);
        sound.playGunshot(true);
        eng.attackCooldown = ENADER_CONFIG.sniperFireInterval / cityAsMult;
        eng.attackMaxCooldown = eng.attackCooldown;
        eng.pushEvent('enader', 'KHÓA LASER ĐỎ — ĐẠN XUYÊN TOÀN BẢN ĐỒ!');
      }
      return;
    }
    if (eng.enader.reloadTimer > 0) {
      eng.vfx.spawnFloatingText(p.x, p.y - 108, 'ĐANG NẠP ĐẠN...', 0x22d3ee, 14);
      return;
    }
    const isCrit = battleRandom() < eng.stats.critRate;
    const dmg = Math.max(
      1,
      Math.round(eng.stats.baseAtk * 0.92 * eng.getEffectiveDamageMult() * (isCrit ? eng.stats.critDamage : 1))
    );
    if (eng.enader.firePistol(muzzleX, muzzleY, aim.x, aim.y, dmg, isCrit, enaderLv)) {
      eng.beginAttack(p, eng.isAirborne(p) ? PLAYER_ATTACKS.enaderAirPistol : PLAYER_ATTACKS.enaderPistol);
      sound.playGunshot(isCrit);
      eng.attackCooldown = ENADER_CONFIG.pistolFireInterval / cityAsMult;
      eng.attackMaxCooldown = eng.attackCooldown;
      if (eng.enader.reloadTimer > 0) {
        eng.pushEvent('enader', `HẾT ĐẠN — NẠP LẠI (${eng.enader.reloadTimer.toFixed(1)}s)`);
      }
    }
    return;
  }

  // --- TAKII-RO (SS GRAVITY LORD HYBRID): Base 15m Green Beam OR [R] 3-Hit Spatial Fist Melee ---
  if (eng.characterId === 'takiiro') {
    if (eng.takiiro.meteorQ) return;
    if (eng.takiiro.isSpatialRActive()) {
      // Spatial Strike Mode: fast 3-hit melee combo (+12% Atk Spd, enhanced Posture Break)
      if (p.currentAttack && p.currentAttack.nextCombo) {
        const cancelAt = p.currentAttack.cancelAfter / p.attackSpeedScale;
        if (p.stateTime >= cancelAt) {
          eng.beginAttack(p, PLAYER_ATTACKS[p.currentAttack.nextCombo]);
        } else {
          p.bufferedAttack = true;
        }
        return;
      }
      if (eng.attackCooldown > 0) return;
      if (p.state === 'dodge' && p.stateTime < 0.14) return;
      if (eng.isAirborne(p)) {
        if (p.airComboUsed) return;
        p.airComboUsed = true;
        eng.beginAttack(p, PLAYER_ATTACKS.takiiroAirFist);
        return;
      }
      eng.beginAttack(p, PLAYER_ATTACKS.takiiroFist1);
      return;
    }

    // Base form: rapid 15m (750px) luminous emerald energy beam toward cursor (screenToWorld)
    if (eng.attackCooldown > 0) return;
    const aim =
      clickWorld ??
      (eng.hasMousePos
        ? eng.getMouseWorldPos()
        : { x: p.x + p.facing * 480, y: p.y - 54 });
    if (Math.abs(aim.x - p.x) > 10) p.facing = aim.x >= p.x ? 1 : -1;
    const originX = p.x + p.facing * 24;
    const originY = p.y - 56;
    const isCrit = battleRandom() < eng.stats.critRate;
    const dmg = Math.max(
      1,
      Math.round(
        eng.stats.baseAtk *
          TAKIIRO_CONFIG.beamDamageScale *
          eng.getEffectiveDamageMult() *
          (isCrit ? eng.stats.critDamage : 1)
      )
    );
    eng.takiiro.fireBeam(originX, originY, aim.x, aim.y, dmg, isCrit, eng.stats.heroLevel);
    eng.beginAttack(p, eng.isAirborne(p) ? PLAYER_ATTACKS.takiiroAirBeam : PLAYER_ATTACKS.takiiroBeam);
    sound.playLightningBeam();
    eng.attackCooldown = TAKIIRO_CONFIG.beamFireInterval / eng.stats.attackSpeedMult;
    eng.attackMaxCooldown = eng.attackCooldown;
    return;
  }

  // --- G-NYX PUPPET SUMMONER KIT ---
  if (eng.characterId === 'gnyx') {
    if (p.currentAttack && p.currentAttack.nextCombo) {
      const cancelAt = p.currentAttack.cancelAfter / p.attackSpeedScale;
      if (p.stateTime >= cancelAt) {
        const nextSpec = PLAYER_ATTACKS[p.currentAttack.nextCombo];
        eng.beginAttack(p, nextSpec);
        eng.triggerGNyxPuppetSync(nextSpec);
      } else {
        p.bufferedAttack = true;
      }
      return;
    }

    if (eng.attackCooldown > 0) return;
    if (p.state === 'dodge' && p.stateTime < 0.14) return;

    if (eng.isAirborne(p)) {
      if (p.airComboUsed) return;
      p.airComboUsed = true;
      eng.beginAttack(p, PLAYER_ATTACKS.gnyxAirAttack);
      eng.triggerGNyxPuppetSync(PLAYER_ATTACKS.gnyxAirAttack);
      return;
    }

    eng.beginAttack(p, PLAYER_ATTACKS.gnyxAttack1);
    eng.triggerGNyxPuppetSync(PLAYER_ATTACKS.gnyxAttack1);
    return;
  }

  // --- KAZETSU WIND FIGHTER KIT ---
  if (eng.characterId === 'kazetsu') {
    if (p.currentAttack && p.currentAttack.nextCombo) {
      const cancelAt = p.currentAttack.cancelAfter / p.attackSpeedScale;
      if (p.stateTime >= cancelAt) {
        eng.beginAttack(p, PLAYER_ATTACKS[p.currentAttack.nextCombo]);
        if (eng.kazetsu.tryTriggerPrimedCyclone(p.x, p.y, p.facing, (x, y, t, c, s) => eng.vfx.spawnFloatingText(x, y, t, c, s))) {
          sound.playKazetsuWindSlash(true);
        }
      } else {
        p.bufferedAttack = true;
      }
      return;
    }

    if (eng.attackCooldown > 0) return;
    if (p.state === 'dodge' && p.stateTime < 0.14) return;

    if (eng.isAirborne(p)) {
      if (p.airComboUsed) return;
      p.airComboUsed = true;
      eng.beginAttack(p, PLAYER_ATTACKS.kazetsuAir1);
      eng.kazetsu.tryTriggerPrimedCyclone(p.x, p.y, p.facing, (x, y, t, c, s) => eng.vfx.spawnFloatingText(x, y, t, c, s));
      return;
    }

    const moveDir = eng.getMoveInput();
    if (moveDir !== 0) {
      p.facing = moveDir;
    }
    if (moveDir !== 0 && Math.abs(p.vx) > 200) {
      eng.beginAttack(p, PLAYER_ATTACKS.kazetsuLunge);
    } else {
      eng.beginAttack(p, PLAYER_ATTACKS.kazetsuAttack1);
    }
    if (eng.kazetsu.tryTriggerPrimedCyclone(p.x, p.y, p.facing, (x, y, t, c, s) => eng.vfx.spawnFloatingText(x, y, t, c, s))) {
      sound.playKazetsuWindSlash(true);
    }
    return;
  }

  // --- AETHER MAGE KIT (Magic Pouch Basic Throw — Magic Damage!) ---
  if (eng.characterId === 'aether') {
    if (eng.attackCooldown > 0) return;
    if (p.currentAttack && p.stateTime < p.stateDuration * 0.72) return;
    if (eng.isAirborne(p)) {
      if (p.airComboUsed) return;
      p.airComboUsed = true;
      eng.beginAttack(p, PLAYER_ATTACKS.aetherAirThrow);
    } else {
      eng.beginAttack(p, PLAYER_ATTACKS.aetherThrow);
    }
    return;
  }

  // --- CHIND CHAIN-SPEAR / SAKURA SWORD CURSOR-TARGETED BLINK KIT ---
  if (eng.characterId === 'chind') {
    // During Cherry Blossom Q Phase: blink straight to CLICKED position (air OR ground!) & slash!
    if (eng.sakuraPetals.length > 0) {
      if (eng.attackCooldown > 0 || p.state === 'chindPetalSlash') return;
      eng.performChindPetalBlinkSlash(clickWorld);
      return;
    }

    if (p.currentAttack && p.currentAttack.nextCombo) {
      const cancelAt = p.currentAttack.cancelAfter / p.attackSpeedScale;
      if (p.stateTime >= cancelAt) {
        eng.beginAttack(p, PLAYER_ATTACKS[p.currentAttack.nextCombo]);
      } else {
        p.bufferedAttack = true;
      }
      return;
    }

    if (eng.attackCooldown > 0) return;
    if (eng.isAirborne(p)) {
      if (p.airComboUsed) return;
      p.airComboUsed = true;
      eng.beginAttack(p, PLAYER_ATTACKS.chindAirAttack);
      return;
    }

    eng.beginAttack(p, PLAYER_ATTACKS.chindAttack1);
    return;
  }

  // --- DENRAI COWBOY GUNSLINGER KIT (Free-Aim 360° toward Mouse Click to Max Range!) ---
  if (eng.characterId === 'denrai') {
    if (eng.denraiReloadTimer > 0 || eng.attackCooldown > 0) return;
    if (p.currentAttack && p.stateTime < p.stateDuration * 0.72) return;
    if (eng.denraiAmmo <= 0) {
      eng.startDenraiReload();
      return;
    }
    // Compute free-aim vector toward clicked mouse cursor (still preserves Coin E priority inside fireDenraiShot!)
    const aimTarget =
      clickWorld ??
      (eng.hasMousePos ? eng.getMouseWorldPos() : { x: p.x + p.facing * 520, y: p.y - 56 });
    if (eng.tossedCoins.length === 0) {
      const originX = p.x;
      const originY = p.y - 56 * p.scale;
      if (Math.abs(aimTarget.x - originX) > 6) {
        p.facing = aimTarget.x >= originX ? 1 : -1;
      }
      eng.denraiAimAngle = Math.atan2(aimTarget.y - originY, aimTarget.x - originX);
      eng.denraiAimHoldTimer = 0.44;
    } else {
      const coin = eng.tossedCoins[0];
      if (Math.abs(coin.x - p.x) > 6) p.facing = coin.x >= p.x ? 1 : -1;
      eng.denraiAimAngle = Math.atan2(coin.y - (p.y - 56 * p.scale), coin.x - p.x);
      eng.denraiAimHoldTimer = 0.44;
    }

    if (eng.isAirborne(p)) {
      if (p.airComboUsed) return;
      p.airComboUsed = true;
      eng.beginAttack(p, PLAYER_ATTACKS.denraiAirShoot);
    } else {
      eng.beginAttack(p, PLAYER_ATTACKS.denraiShoot);
    }
    return;
  }

  // --- ALKONE KIT (Slower deliberate dagger stabs + 3s CD every 5 basic attacks!) ---
  if (eng.characterId === 'alkone') {
    // Empowered Stab right after touching a Triangle Dagger or pressing [R] Blink bypasses 3s CD!
    if (eng.alkonePrimedStabTimer > 0) {
      eng.alkonePrimedStabTimer = 0;
      eng.beginAttack(p, PLAYER_ATTACKS.alkoneEmpoweredStab);
      return;
    }

    if (eng.alkoneOverheatPending) return;

    if (p.currentAttack && p.currentAttack.nextCombo) {
      const cancelAt = p.currentAttack.cancelAfter / p.attackSpeedScale;
      if (p.stateTime >= cancelAt) {
        eng.beginAttack(p, PLAYER_ATTACKS[p.currentAttack.nextCombo]);
      } else {
        p.bufferedAttack = true;
      }
      return;
    }

    if (eng.attackCooldown > 0) return;
    if (eng.isAirborne(p)) {
      if (p.airComboUsed) return;
      p.airComboUsed = true;
      eng.beginAttack(p, PLAYER_ATTACKS.alkoneAirStab);
      return;
    }

    eng.beginAttack(p, PLAYER_ATTACKS.alkoneAttack1);
    return;
  }

  // --- RONIN KIT ---
  if (p.currentAttack && p.currentAttack.nextCombo) {
    const cancelAt = p.currentAttack.cancelAfter / p.attackSpeedScale;
    if (p.stateTime >= cancelAt) {
      eng.beginAttack(p, PLAYER_ATTACKS[p.currentAttack.nextCombo]);
    } else {
      p.bufferedAttack = true;
    }
    return;
  }

  if (eng.characterId === 'ronin' && p.currentAttack) return;
  if (eng.attackCooldown > 0) return;
  if (p.state === 'dodge' && p.stateTime < 0.14) return;

  if (eng.isAirborne(p)) {
    if (p.airComboUsed) return;
    p.airComboUsed = true;
    eng.beginAttack(p, PLAYER_ATTACKS.airAttack1);
    return;
  }

  const moveDir = eng.getMoveInput();
  const rearEnemy = eng.findRearEnemy(p, 165);
  if (
    (moveDir !== 0 && moveDir !== p.facing) ||
    (moveDir === 0 && rearEnemy && !eng.findFrontEnemy(p, 150))
  ) {
    eng.beginAttack(p, PLAYER_ATTACKS.backSpin);
    return;
  }

  if (moveDir === p.facing && Math.abs(p.vx) > 280) {
    eng.beginAttack(p, PLAYER_ATTACKS.lungeSlash);
    return;
  }

  eng.beginAttack(p, PLAYER_ATTACKS.attack1);
}
