import { Container } from 'pixi.js';
import { Fighter } from '../engineTypes';
import { CharacterId, Vec2 } from '../types';
import { ChronosController } from '../heroes/chronos';
import { GNyxController } from '../heroes/gnyx';
import { HuyiyangController } from '../heroes/huyiyang';
import { JuraenController } from '../heroes/juraen';
import { KazetsuController } from '../heroes/kazetsu';
import { KenseiController } from '../heroes/kensei';
import { MujinkafuController } from '../heroes/mujinkafu';
import { NagozaeController } from '../heroes/nagozae';
import { OceanorController } from '../heroes/oceanor';
import { TakayoController } from '../heroes/takayo';
import { TFuneonController } from '../heroes/tfuneon';
import { ZhiMingController } from '../heroes/zhiming';
import { PvpActionPacket } from './localPvpTypes';

export interface PvpBridgeVfxCallbacks {
  spawnAuraRing: (x: number, y: number, color: number, radius: number) => void;
  spawnFloatingText: (x: number, y: number, text: string, color: number, size: number) => void;
  spawnGroundExplosion: (x: number, groundY: number, facing: 1 | -1, mega: boolean) => void;
  spawnBlinkBeam: (x1: number, y1: number, x2: number, y2: number, color: number, coreColor?: number) => void;
  addShake: (amount: number) => void;
}

const NOOP = () => {};

/**
 * ONE-FILE GRAPHICS BRIDGE FOR LOCAL PVP!
 * Instantiates the ACTUAL, REAL hero controllers (`KazetsuController`, `ZhiMingController`,
 * `OceanorController`, `TakayoController`, `HuyiyangController`, `KenseiController`,
 * `ChronosController`, `NagozaeController`, `TFuneonController`, `GNyxController`,
 * `JuraenController`, `MujinkafuController`) for the opponent in visual-only mirror mode!
 *
 * ZERO fake drawings — BOTH devices run the EXACT same PixiJS hero controller rendering code!
 */
export class PvpHeroBridge {
  public readonly container = new Container();

  private activeHero: CharacterId | null = null;
  private lastAimWorld: Vec2 = { x: 2500, y: 500 };

  private readonly kazetsu = new KazetsuController();
  private readonly gnyx = new GNyxController();
  private readonly juraen = new JuraenController();
  private readonly mujinkafu = new MujinkafuController();
  private readonly takayo = new TakayoController();
  private readonly oceanor = new OceanorController();
  private readonly huyiyang = new HuyiyangController();
  private readonly kensei = new KenseiController();
  private readonly chronos = new ChronosController();
  private readonly nagozae = new NagozaeController();
  private readonly zhiming = new ZhiMingController();
  private readonly tfuneon = new TFuneonController();

  constructor() {
    this.container.addChild(
      this.kazetsu.container,
      this.gnyx.container,
      this.juraen.container,
      this.mujinkafu.container,
      this.takayo.container,
      this.oceanor.container,
      this.huyiyang.container,
      this.kensei.container,
      this.chronos.container,
      this.nagozae.container,
      this.zhiming.container,
      this.tfuneon.container
    );
    this.hideAll();
  }

  public isModularHero(id: CharacterId): boolean {
    return (
      id === 'kazetsu' ||
      id === 'gnyx' ||
      id === 'juraen' ||
      id === 'mujinkafu' ||
      id === 'takayo' ||
      id === 'oceanor' ||
      id === 'huyiyang' ||
      id === 'kensei' ||
      id === 'chronos' ||
      id === 'nagozae' ||
      id === 'zhiming' ||
      id === 'tfuneon'
    );
  }

  private hideAll(): void {
    this.kazetsu.container.visible = false;
    this.gnyx.container.visible = false;
    this.juraen.container.visible = false;
    this.mujinkafu.container.visible = false;
    this.takayo.container.visible = false;
    this.oceanor.container.visible = false;
    this.huyiyang.container.visible = false;
    this.kensei.container.visible = false;
    this.chronos.container.visible = false;
    this.nagozae.container.visible = false;
    this.zhiming.container.visible = false;
    this.tfuneon.container.visible = false;
  }

  public clear(): void {
    this.activeHero = null;
    this.hideAll();
    this.kazetsu.reset();
    this.gnyx.reset();
    this.juraen.reset();
    this.mujinkafu.reset();
    this.takayo.reset();
    this.oceanor.reset();
    this.huyiyang.reset();
    this.kensei.reset();
    this.chronos.reset();
    this.nagozae.reset();
    this.zhiming.reset();
    this.tfuneon.reset();
  }

  public setupOpponent(heroId: CharacterId, startX: number, groundY: number, maxHp: number): void {
    this.clear();
    this.activeHero = heroId;
    this.lastAimWorld = { x: startX, y: groundY - 50 };

    switch (heroId) {
      case 'kazetsu':
        this.kazetsu.container.visible = true;
        break;
      case 'gnyx':
        this.gnyx.reset(startX, groundY, 0);
        this.gnyx.container.visible = true;
        break;
      case 'juraen':
        this.juraen.container.visible = true;
        break;
      case 'mujinkafu':
        this.mujinkafu.container.visible = true;
        break;
      case 'takayo':
        this.takayo.container.visible = true;
        break;
      case 'oceanor':
        this.oceanor.container.visible = true;
        break;
      case 'huyiyang':
        this.huyiyang.container.visible = true;
        break;
      case 'kensei':
        this.kensei.container.visible = true;
        break;
      case 'chronos':
        this.chronos.reset(startX, groundY, maxHp);
        this.chronos.container.visible = true;
        break;
      case 'nagozae':
        this.nagozae.container.visible = true;
        break;
      case 'zhiming':
        this.zhiming.reset(startX, groundY);
        this.zhiming.container.visible = true;
        break;
      case 'tfuneon':
        this.tfuneon.container.visible = true;
        break;
    }
  }

  /**
   * Builds a universal visual-only mirror context for any real hero controller:
   * - Provides 100% real live spatial & joint coordinates (rival position, hands, muzzle, tridentTip, aim)
   * - Wires real VFX callbacks (`spawnAuraRing`, `spawnBlinkBeam`, `addShake`)
   * - Safely routes all damage/stun/move/energy callbacks to `NOOP` via Proxy so damage is NEVER duplicated!
   */
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  private makeVisualCtx(
    rival: Fighter,
    localPlayer: Fighter,
    groundY: number,
    arenaLeft: number,
    arenaRight: number,
    clock: number,
    vfxCb: PvpBridgeVfxCallbacks,
    rawDt = 0.016
  ): any {
    const handPos: Vec2 = { x: rival.joints.handR.x, y: rival.joints.handR.y };
    const handL: Vec2 = { x: rival.joints.handL.x, y: rival.joints.handL.y };
    const muzzlePos: Vec2 = { x: rival.x + rival.facing * 42, y: rival.y - 54 };
    const tridentTip: Vec2 = { x: rival.x + rival.facing * 56, y: rival.y - 56 };

    const base: Record<string, unknown> = {
      playerX: rival.x,
      playerY: rival.y,
      playerFacing: rival.facing,
      playerVx: rival.vx,
      playerHp: rival.hp,
      playerMaxHp: rival.maxHp,
      playerAirborne: rival.y < groundY - 2,
      playerBusy: false,
      handPos,
      handL,
      handR: handPos,
      muzzlePos,
      tridentTip,
      mouseWorld: this.lastAimWorld,
      enemies: [
        {
          id: localPlayer.id,
          x: localPlayer.x,
          y: localPlayer.y,
          vx: localPlayer.vx,
          vy: localPlayer.vy,
          hp: localPlayer.hp,
          maxHp: localPlayer.maxHp,
          armor: localPlayer.armor,
          isBoss: false,
          isElite: false,
          isDummy: false,
          isAttackingActive: false,
          attackDamage: 0,
          state: localPlayer.state,
          scale: localPlayer.scale,
        },
      ],
      groundY,
      arenaLeft,
      arenaRight,
      baseAtk: 30,
      critRate: 0.2,
      critDamage: 1.6,
      damageMult: 1,
      vfxScale: 1,
      vitalityLevel: 0,
      skillEMaxCd: 5.5,
      clock,
      rawDt,
      isPvpDuel: true,
      spawnAuraRing: vfxCb.spawnAuraRing,
      spawnBlinkBeam: vfxCb.spawnBlinkBeam,
      spawnFloatingText: NOOP,
      addShake: vfxCb.addShake,
    };

    return new Proxy(base, {
      get(target, prop) {
        if (typeof prop === 'string' && prop in target) {
          return target[prop];
        }
        return NOOP;
      },
    });
  }

  public handleRemoteAction(
    action: PvpActionPacket,
    rival: Fighter,
    localPlayer: Fighter,
    groundY: number,
    arenaLeft: number,
    arenaRight: number,
    clock: number,
    vfxCb: PvpBridgeVfxCallbacks
  ): void {
    if (this.activeHero !== action.heroId) return;
    this.lastAimWorld = { x: action.aimX, y: action.aimY };
    const st = action.state;
    const ctx = this.makeVisualCtx(rival, localPlayer, groundY, arenaLeft, arenaRight, clock, vfxCb);

    switch (action.heroId) {
      case 'kazetsu':
        if (st === 'kazetsuSkillQ') {
          this.kazetsu.wind = 100;
          this.kazetsu.startStormQ(action.aimX, groundY, arenaLeft, arenaRight, 1);
        } else if (st === 'kazetsuSkillE' || st === 'kazetsuAirSkillE' || st === 'kazetsuAttack4' || st === 'kazetsuLunge') {
          this.kazetsu.wind = 100;
          this.kazetsu.primedTimer = 1;
          this.kazetsu.tryTriggerPrimedCyclone(rival.x, rival.y, rival.facing);
        }
        return;

      case 'zhiming':
        if (st === 'zhimingBreathE') {
          this.zhiming.startBreathE(ctx);
        } else if (st === 'zhimingAirDrinkE') {
          this.zhiming.startAirDrinkE(ctx);
        } else if (st === 'zhimingDragonQ') {
          if (action.pathPts && action.pathPts.length >= 4) {
            const path: Vec2[] = [];
            let len = 0;
            for (let i = 0; i < action.pathPts.length; i += 2) {
              const pt = { x: action.pathPts[i], y: action.pathPts[i + 1] };
              if (path.length > 0) {
                const prev = path[path.length - 1];
                len += Math.hypot(pt.x - prev.x, pt.y - prev.y);
              }
              path.push(pt);
            }
            this.zhiming.drawPath = path;
            this.zhiming.drawLength = Math.max(150, len);
            this.zhiming.drawingQ = true;
            this.zhiming.finalizeDrawQ(ctx, false);
          } else {
            this.zhiming.drawingQ = true;
            this.zhiming.finalizeDrawQ(ctx, true);
          }
        }
        return;

      case 'oceanor':
        if (st === 'oceanorSkillE') this.oceanor.fireOceanLightningE(ctx);
        else if (st === 'oceanorSkillQ') this.oceanor.summonGreatWhiteSharkQ(ctx);
        return;

      case 'takayo':
        if (st === 'takayoTransformQ') {
          this.takayo.activateRobotQ(rival.x, rival.y, ctx.enemies, ctx);
        } else if (st === 'takayoChestMissiles') {
          this.takayo.robotTimer = Math.max(this.takayo.robotTimer, 3.0);
          this.takayo.startChestMissilesE(NOOP);
        } else if (st === 'takayoSkillE') {
          this.takayo.startGrabDashE(rival.x, rival.facing);
        } else if (st === 'takayoAttack3' || st === 'takayoAttack4') {
          this.takayo.spawnRobotPunchShockwave(rival.x + rival.facing * 52, rival.y - 54);
        }
        return;

      case 'huyiyang':
        if (st === 'huyiyangThrow' || st === 'huyiyangAirThrow') {
          this.huyiyang.throwBasicFirecracker(ctx, st === 'huyiyangAirThrow');
        } else if (st === 'huyiyangSkillE') {
          this.huyiyang.launchFirecrackerStringE(ctx);
        } else if (st === 'huyiyangSkillQ') {
          this.huyiyang.launchDragonFireworkQ(ctx);
        }
        return;

      case 'kensei':
        if (st === 'kenseiParryE') this.kensei.startParryE(ctx);
        else if (st === 'kenseiSkillQ') this.kensei.startDomainQ(ctx);
        return;

      case 'chronos':
        if (st === 'chronosCast' || st === 'chronosAirCast') {
          this.chronos.fireSandBolt(ctx, st === 'chronosAirCast');
        } else if (st === 'chronosRewindE') {
          this.chronos.triggerRewindE(ctx);
        } else if (st === 'chronosTimeStopQ') {
          this.chronos.startTimeStopQ(ctx);
        }
        return;

      case 'nagozae':
        if (st === 'nagozaeSkillE') this.nagozae.castSkillE(ctx);
        else if (st === 'nagozaeSkillQ') this.nagozae.castSkillQ(ctx);
        else if (st === 'dodge') this.nagozae.spawnClone(rival.x, rival.y, rival.facing);
        return;

      case 'tfuneon':
        if (st === 'tfuneonRifleShot' || st === 'tfuneonAirRifle') {
          this.tfuneon.ammo = 6;
          this.tfuneon.fireRifleShot(ctx);
        } else if (st === 'tfuneonShockE') {
          this.tfuneon.triggerShockShoveE(ctx);
        } else if (st === 'tfuneonFortifyE') {
          this.tfuneon.startFortify(ctx);
        } else if (st === 'tfuneonAirHeadbashE') {
          this.tfuneon.startAirHeadbashE(rival.x, rival.y, rival.facing);
        } else if (st === 'tfuneonCloseCrushQ') {
          this.tfuneon.startCloseCrushQ(ctx);
        } else if (st === 'tfuneonSmgSprayQ') {
          this.tfuneon.startSmgSprayQ(ctx);
        }
        return;

      case 'gnyx':
        if (st === 'gnyxAttack1' || st === 'gnyxAttack2' || st === 'gnyxAttack3') {
          this.gnyx.triggerPuppetBasicAttack(14, st === 'gnyxAttack3', ctx);
        } else if (st === 'gnyxSkillE') {
          this.gnyx.beginHoldE(0, 'playing');
          this.gnyx.releaseHoldE(rival.x, rival.y, this.lastAimWorld, groundY, arenaLeft, arenaRight, 6, ctx);
        } else if (st === 'gnyxSkillQ') {
          this.gnyx.startStageQ(rival.x, ctx.enemies, vfxCb.spawnAuraRing, NOOP);
        }
        return;

      case 'juraen':
        if (st === 'juraenCannonShot' || st === 'juraenAirCannon') {
          this.juraen.ammo = 4;
          this.juraen.fireCannonShot(
            ctx.muzzlePos,
            rival.facing,
            st === 'juraenAirCannon',
            this.lastAimWorld,
            vfxCb.spawnAuraRing,
            NOOP
          );
        } else if (st === 'juraenSkillEHook') {
          this.juraen.triggerEHook(rival.x, rival.y, rival.facing, ctx.enemies, NOOP);
        } else if (st === 'juraenThrowQ') {
          this.juraen.hasLance = true;
          this.juraen.aimingQ = true;
          this.juraen.fireQSpear(rival.x, rival.y, rival.facing, NOOP, vfxCb.spawnAuraRing, NOOP);
        }
        return;

      case 'mujinkafu':
        if (st === 'mujinkafuVoidStep') {
          this.mujinkafu.startVoidStepE(
            rival.x,
            groundY,
            this.lastAimWorld.x,
            arenaLeft,
            arenaRight,
            NOOP,
            NOOP
          );
        } else if (st === 'mujinkafuVoidReturn') {
          this.mujinkafu.triggerVoidReturnE(ctx);
        } else if (st === 'mujinkafuUltSheathe' && action.strokesPts && action.strokesPts.length > 0) {
          this.mujinkafu.strokes = action.strokesPts.map((flat) => {
            const pts: Vec2[] = [];
            for (let i = 0; i < flat.length; i += 2) pts.push({ x: flat[i], y: flat[i + 1] });
            return pts;
          });
          this.mujinkafu.drawingQ = true;
          this.mujinkafu.finalizeQ(ctx);
        }
        return;
    }
  }

  public update(
    dt: number,
    rawDt: number,
    clock: number,
    rival: Fighter,
    localPlayer: Fighter,
    groundY: number,
    arenaLeft: number,
    arenaRight: number,
    vfxCb: PvpBridgeVfxCallbacks
  ): void {
    if (!this.activeHero) return;
    const ctx = this.makeVisualCtx(rival, localPlayer, groundY, arenaLeft, arenaRight, clock, vfxCb, rawDt);

    switch (this.activeHero) {
      case 'kazetsu':
        this.kazetsu.update(dt, ctx);
        break;
      case 'zhiming':
        this.zhiming.update(dt, rawDt, ctx);
        break;
      case 'oceanor':
        this.oceanor.update(dt, ctx);
        break;
      case 'takayo':
        this.takayo.update(dt, ctx);
        break;
      case 'huyiyang':
        this.huyiyang.update(dt, ctx);
        break;
      case 'kensei':
        this.kensei.update(dt, ctx);
        break;
      case 'chronos':
        this.chronos.update(dt, ctx);
        break;
      case 'nagozae':
        this.nagozae.update(dt, ctx);
        break;
      case 'tfuneon':
        this.tfuneon.update(dt, ctx);
        break;
      case 'gnyx':
        this.gnyx.update(dt, ctx);
        break;
      case 'juraen':
        this.juraen.update(dt, ctx);
        break;
      case 'mujinkafu':
        this.mujinkafu.update(dt, rawDt, ctx);
        break;
    }
  }
}
