import type { CharacterId, FighterState, Vec2 } from '../types';
import type { PvpHeroVisualMeta, PvpLiveFxItem } from './localPvpTypes';
import type { SonLamFx } from '../heroes/sonLam';

export interface PvpVisualMetaSource {
  characterId: CharacterId;
  playerState: FighterState;
  playerTakayoRocketAngle?: number;
  playerBoeshokoCharge?: number;
  chindAberration: boolean;
  sakuraPetalCount: number;
  alkoneBloodRageTimer: number;
  aetherStormTimer: number;
  denraiStealthTimer: number;
  juraenForm: 'lance' | 'cannon';
  juraenHasLance: boolean;
  tfuneonStance: 'melee' | 'ranged';
  tfuneonFortifying: boolean;
  kenseiParryActive: boolean;
  kenseiDomainActive: boolean;
  chronosTimeStopped: boolean;
  takayoRobotActive: boolean;
  zhimingDrunk: boolean;
  enaderCityActive: boolean;
  enaderSniperActive: boolean;
  enaderAimAngle: number;
  kohanoUltTimer: number;
  kohanoLastSilencedTimer: number;
  centonePylon: { x: number; y: number; radius: number } | null;
  takiiroRBuffTimer: number;
  takiiroPulling: boolean;
  takiiroMeteorActive: boolean;
}

export function buildPvpVisualMeta(src: PvpVisualMetaSource): PvpHeroVisualMeta {
  let statusTag: string | null = null;
  if (src.alkoneBloodRageTimer > 0) statusTag = 'HUYẾT NỘ';
  else if (src.aetherStormTimer > 0) statusTag = 'BÃO SÉT';
  else if (src.takayoRobotActive) statusTag = 'ROBOT TITAN';
  else if (src.kenseiDomainActive) statusTag = 'KIẾM VỰC';
  else if (src.chronosTimeStopped) statusTag = 'THỜI KHÔNG';
  else if (src.denraiStealthTimer > 0) statusTag = 'TÀNG HÌNH';
  else if (src.enaderSniperActive) statusTag = 'SNIPER';
  else if (src.enaderCityActive) statusTag = 'ẢO ẢNH THÀNH PHỐ';
  else if (src.kohanoLastSilencedTimer > 0) statusTag = 'CÂM LẶNG Q';
  else if (src.kohanoUltTimer > 0) statusTag = 'BẮT LẺ';
  else if (src.takiiroMeteorActive) statusTag = 'THIÊN THẠCH VÔ TRỌNG';
  else if (src.takiiroRBuffTimer > 0) statusTag = 'LỰC TRƯỜNG [R]';
  else if (src.tfuneonFortifying) statusTag = 'THỦ KHIÊN';
  else if (src.zhimingDrunk) statusTag = 'TÚY KIẾM';

  return {
    chindAberration: src.chindAberration,
    chindSwordMode: src.characterId === 'chind' && src.sakuraPetalCount > 0,
    takayoRobot: src.characterId === 'takayo' && src.takayoRobotActive,
    takayoRocketAngle: src.playerState === 'takayoRocketPunchE' ? src.playerTakayoRocketAngle : undefined,
    aetherStorm: src.characterId === 'aether' && src.aetherStormTimer > 0,
    alkoneBloodRage: src.characterId === 'alkone' && src.alkoneBloodRageTimer > 0,
    denraiStealth: src.characterId === 'denrai' && src.denraiStealthTimer > 0,
    juraenForm: src.characterId === 'juraen' ? src.juraenForm : undefined,
    juraenHasLance: src.characterId === 'juraen' ? src.juraenHasLance : undefined,
    tfuneonStance: src.characterId === 'tfuneon' ? src.tfuneonStance : undefined,
    tfuneonFortifying: src.characterId === 'tfuneon' && src.tfuneonFortifying,
    kenseiParry: src.characterId === 'kensei' && src.kenseiParryActive,
    kenseiDomain: src.characterId === 'kensei' && src.kenseiDomainActive,
    zhimingDrunk: src.characterId === 'zhiming' && src.zhimingDrunk,
    enaderCityActive: src.characterId === 'enader' && src.enaderCityActive,
    enaderStealth: false,
    enaderSniper: src.characterId === 'enader' && src.enaderSniperActive,
    enaderAimAngle: src.characterId === 'enader' ? Number(src.enaderAimAngle.toFixed(3)) : undefined,
    kohanoUlt: src.characterId === 'kohano' && src.kohanoUltTimer > 0,
    boeshokoCharged: Boolean(src.playerBoeshokoCharge),
    centonePylon:
      src.characterId === 'centone' && src.centonePylon
        ? {
            x: Math.round(src.centonePylon.x),
            y: Math.round(src.centonePylon.y),
            r: src.centonePylon.radius,
          }
        : undefined,
    kohanoSilence: src.characterId === 'kohano' && src.kohanoLastSilencedTimer > 0,
    kohanoSilenceRemaining:
      src.characterId === 'kohano' ? Number(src.kohanoLastSilencedTimer.toFixed(1)) : 0,
    takiiroSpatial: src.characterId === 'takiiro' && src.takiiroRBuffTimer > 0,
    takiiroPulling: src.characterId === 'takiiro' && src.takiiroPulling,
    takiiroUlt: src.characterId === 'takiiro' && src.takiiroMeteorActive,
    statusTag,
  };
}

export interface PvpLiveFxSource {
  characterId: CharacterId;
  clock: number;
  player: { x: number; y: number; facing: 1 | -1; state: FighterState } | null;
  sonLamEffects?: SonLamFx[];
  flyingSwords: ReadonlyArray<{ x: number; y: number; angle: number }>;
  fireWaves: ReadonlyArray<{ x: number; y: number; facing: 1 | -1; radius: number }>;
  thrownDaggers: ReadonlyArray<{ x: number; y: number }>;
  triangleDaggers: ReadonlyArray<{ x: number; y: number }>;
  bullets: ReadonlyArray<{ x: number; y: number; isVenom: boolean; isCrit: boolean }>;
  tossedCoins: ReadonlyArray<{ x: number; y: number }>;
  chindFireChainTimer: number;
  chindFireEndX: number;
  chindFireEndY: number;
  sakuraPetals: ReadonlyArray<{ x: number; y: number }>;
  magicPouches: ReadonlyArray<{ x: number; y: number }>;
  aetherBeamTimer: number;
  aetherBeamAngle: number;
  stormStrikes: ReadonlyArray<{ x: number; phase: string }>;
  kazetsuFx?: {
    storm: { active: boolean; x: number; y: number; radius: number };
    cyclones: ReadonlyArray<{ x: number; y: number; facing: 1 | -1; radius: number }>;
  };
  gnyxFx?: {
    puppetRespawnTimer: number;
    puppetX: number;
    puppetY: number;
    stageTimer: number;
  };
  juraenFx?: {
    bullets: ReadonlyArray<{ x: number; y: number }>;
    spear: { x: number; y: number; angle: number } | null;
  };
  mujinkafuFx?: {
    drawingQ: boolean;
    afterimage: { active: boolean; x: number; y: number };
  };
  centonePylon?: { x: number; y: number; radius: number; timer: number; maxDuration: number } | null;
  oceanorFx?: {
    shark: { active: boolean; x: number; y: number; facing: 1 | -1 };
    beam: { active: boolean; ox: number; oy: number; ex: number; ey: number };
  };
  huyiyangFx?: {
    crackers: ReadonlyArray<{ x: number; y: number }>;
    bursts: ReadonlyArray<{ x: number; y: number; radius: number }>;
  };
  kenseiFx?: {
    domainTimer: number;
    waves: ReadonlyArray<{ x: number; y: number; facing: 1 | -1 }>;
  };
  chronosFx?: {
    timeStopped: boolean;
    bolts: ReadonlyArray<{ x: number; y: number }>;
  };
  nagozaeFx?: {
    clones: ReadonlyArray<{ x: number; y: number; facing: 1 | -1 }>;
    kunais: ReadonlyArray<{ x: number; y: number }>;
    slashes: ReadonlyArray<{ x1: number; y1: number; x2: number; y2: number }>;
  };
  zhimingFx?: {
    littleDragonPts: number[];
    drawingQ: boolean;
    breathTimer: number;
    breathAngle: number;
    breathEmpowered: boolean;
  };
  tfuneonBullets?: ReadonlyArray<{ x: number; y: number }>;
  kohanoFx?: {
    lastSilencedTimer: number;
    silencedTargetPos: Vec2 | null;
    choke: { resolved: boolean; targetX: number; targetY: number } | null;
  };
  enaderFx?: {
    npcs: ReadonlyArray<{
      id: number;
      x: number;
      y: number;
      facing: 1 | -1;
      hp: number;
      maxHp: number;
      vx: number;
      flashTimer: number;
    }>;
    bullets: ReadonlyArray<{ x: number; y: number; vx: number; vy: number; isCrit: boolean }>;
    sniperActive: boolean;
    sniperLockedLine: { x1: number; y1: number; x2: number; y2: number } | null;
    sniperTelegraphTimer: number;
    sniperAimTarget: Vec2;
    sniperTrails: ReadonlyArray<{ x1: number; y1: number; x2: number; y2: number; life: number; maxLife: number }>;
  };
  takiiroFx?: {
    beams: ReadonlyArray<{ x: number; y: number; vx: number; vy: number }>;
    pullE: { casterX: number; casterY: number; facing: 1 | -1; targetX: number; targetY: number; phase: string } | null;
    sphereSeq: { targetX: number; targetY: number; phase: string } | null;
    meteorQ: {
      zoneX: number;
      zoneY: number;
      zoneRadius: number;
      meteorX: number;
      meteorY: number;
      impacted: boolean;
    } | null;
  };
}

export function collectPvpLiveFxSnapshot(
  src: PvpLiveFxSource
): { fx: PvpLiveFxItem[]; domainSlow: number; domainColor: number } {
  const fx: PvpLiveFxItem[] = [];
  let domainSlow = 1;
  let domainColor = 0xf97316;
  const p = src.player;
  if (!p) return { fx, domainSlow, domainColor };

  const r = (n: number) => Math.round(n);

  if (src.sonLamEffects) {
    for (const effect of src.sonLamEffects) fx.push({ k: 'sonLam', effect });
  }

  for (const sw of src.flyingSwords) {
    fx.push({ k: 'sword', x: r(sw.x), y: r(sw.y), a: Number(sw.angle.toFixed(2)) });
  }
  for (const fw of src.fireWaves) {
    fx.push({ k: 'fwave', x: r(fw.x), y: r(fw.y), f: fw.facing, r: r(fw.radius), c: 0xf97316 });
  }
  for (const td of src.thrownDaggers) {
    fx.push({ k: 'dagger', x: r(td.x), y: r(td.y) });
  }
  for (const tr of src.triangleDaggers) {
    fx.push({ k: 'dagger', x: r(tr.x), y: r(tr.y) });
  }
  for (const b of src.bullets) {
    fx.push({ k: 'bullet', x: r(b.x), y: r(b.y), c: b.isVenom ? 0x4ade80 : 0xfacc15, r: b.isCrit ? 7 : 5 });
  }
  for (const c of src.tossedCoins) {
    fx.push({ k: 'coin', x: r(c.x), y: r(c.y) });
  }
  if (src.chindFireChainTimer > 0) {
    fx.push({
      k: 'chain',
      x1: r(p.x + p.facing * 20),
      y1: r(p.y - 52),
      x2: r(src.chindFireEndX),
      y2: r(src.chindFireEndY),
      c: 0xf43f5e,
      w: 14,
      jag: true,
    });
  }
  if (src.sakuraPetals.length > 0) {
    const step = Math.max(1, Math.floor(src.sakuraPetals.length / 18));
    for (let i = 0; i < src.sakuraPetals.length; i += step) {
      const pt = src.sakuraPetals[i];
      fx.push({ k: 'petal', x: r(pt.x), y: r(pt.y) });
    }
  }
  for (const mp of src.magicPouches) {
    fx.push({ k: 'bullet', x: r(mp.x), y: r(mp.y), c: 0x38bdf8, r: 9 });
  }
  if (src.aetherBeamTimer > 0) {
    const ox = p.x + p.facing * 20;
    const oy = p.y - 54;
    fx.push({
      k: 'chain',
      x1: r(ox),
      y1: r(oy),
      x2: r(ox + Math.cos(src.aetherBeamAngle) * 520),
      y2: r(oy + Math.sin(src.aetherBeamAngle) * 520),
      c: 0x38bdf8,
      w: 18,
      jag: true,
    });
  }
  for (const st of src.stormStrikes) {
    fx.push({ k: 'bolt', x: r(st.x), strike: st.phase === 'strike' });
  }

  if (src.kazetsuFx) {
    if (src.kazetsuFx.storm.active) {
      fx.push({
        k: 'tornado',
        x: r(src.kazetsuFx.storm.x),
        y: r(src.kazetsuFx.storm.y),
        r: r(src.kazetsuFx.storm.radius),
      });
    }
    for (const cyc of src.kazetsuFx.cyclones) {
      fx.push({ k: 'cyclone', x: r(cyc.x), y: r(cyc.y), f: cyc.facing, r: r(cyc.radius) });
    }
  }
  if (src.gnyxFx && src.gnyxFx.puppetRespawnTimer <= 0) {
    fx.push({
      k: 'puppet',
      x: r(src.gnyxFx.puppetX),
      y: r(src.gnyxFx.puppetY),
      ox: r(p.x),
      oy: r(p.y),
      stg: src.gnyxFx.stageTimer > 0,
    });
  }
  if (src.juraenFx) {
    for (const b of src.juraenFx.bullets) {
      fx.push({ k: 'bullet', x: r(b.x), y: r(b.y), c: 0x14b8a6, r: 7 });
    }
    if (src.juraenFx.spear) {
      fx.push({
        k: 'spear',
        x: r(src.juraenFx.spear.x),
        y: r(src.juraenFx.spear.y),
        a: Number(src.juraenFx.spear.angle.toFixed(2)),
      });
    }
  }
  if (src.mujinkafuFx) {
    if (src.mujinkafuFx.drawingQ) {
      domainSlow = 0.42;
      domainColor = 0xf8fafc;
    }
    if (src.mujinkafuFx.afterimage.active) {
      fx.push({
        k: 'clone',
        x: r(src.mujinkafuFx.afterimage.x),
        y: r(src.mujinkafuFx.afterimage.y),
        f: p.facing,
      });
    }
  }
  if (src.centonePylon) {
    const cp = src.centonePylon;
    fx.push({
      k: 'centonePylon',
      x: r(cp.x),
      y: r(cp.y),
      r: cp.radius,
      t: Number((cp.timer / cp.maxDuration).toFixed(2)),
    });
  }
  if (src.oceanorFx) {
    if (src.oceanorFx.shark.active) {
      fx.push({
        k: 'shark',
        x: r(src.oceanorFx.shark.x),
        y: r(src.oceanorFx.shark.y),
        f: src.oceanorFx.shark.facing,
      });
    }
    if (src.oceanorFx.beam.active) {
      fx.push({
        k: 'chain',
        x1: r(src.oceanorFx.beam.ox),
        y1: r(src.oceanorFx.beam.oy),
        x2: r(src.oceanorFx.beam.ex),
        y2: r(src.oceanorFx.beam.ey),
        c: 0x06b6d4,
        w: 18,
        jag: true,
      });
    }
  }
  if (src.huyiyangFx) {
    for (const c of src.huyiyangFx.crackers) {
      fx.push({ k: 'bullet', x: r(c.x), y: r(c.y), c: 0xef4444, r: 7 });
    }
    for (const b of src.huyiyangFx.bursts) {
      fx.push({ k: 'domain', x: r(b.x), y: r(b.y), r: r(b.radius), c: 0xfacc15 });
    }
  }
  if (src.kenseiFx) {
    if (src.kenseiFx.domainTimer > 0) {
      fx.push({ k: 'domain', x: r(p.x), y: r(p.y - 40), r: 220, c: 0xdc2626 });
    }
    for (const w of src.kenseiFx.waves) {
      fx.push({ k: 'fwave', x: r(w.x), y: r(w.y), f: w.facing, r: 44, c: 0xdc2626 });
    }
  }
  if (src.chronosFx) {
    if (src.chronosFx.timeStopped) {
      domainSlow = 0.28;
      domainColor = 0xfbbf24;
      fx.push({ k: 'domain', x: r(p.x), y: r(p.y - 54), r: 230, c: 0xfbbf24, clock: true });
    }
    for (const b of src.chronosFx.bolts) {
      fx.push({ k: 'bullet', x: r(b.x), y: r(b.y), c: 0xfbbf24, r: 7 });
    }
  }
  if (src.nagozaeFx) {
    for (const cl of src.nagozaeFx.clones) {
      fx.push({ k: 'clone', x: r(cl.x), y: r(cl.y), f: cl.facing });
    }
    for (const k of src.nagozaeFx.kunais) {
      fx.push({ k: 'bullet', x: r(k.x), y: r(k.y), c: 0x7c3aed, r: 6 });
    }
    for (const s of src.nagozaeFx.slashes) {
      fx.push({ k: 'chain', x1: r(s.x1), y1: r(s.y1), x2: r(s.x2), y2: r(s.y2), c: 0x7c3aed, w: 7 });
    }
  }
  if (src.zhimingFx) {
    if (src.zhimingFx.littleDragonPts.length >= 4) {
      fx.push({ k: 'drawPath', pts: src.zhimingFx.littleDragonPts, c: 0xf97316 });
    }
    if (src.zhimingFx.drawingQ) {
      domainSlow = 0.45;
      domainColor = 0xf97316;
    }
    if (src.zhimingFx.breathTimer > 0) {
      fx.push({
        k: 'flame',
        x: r(p.x + p.facing * 20),
        y: r(p.y - 68),
        a: Number(src.zhimingFx.breathAngle.toFixed(2)),
        len: src.zhimingFx.breathEmpowered ? 390 : 270,
        emp: src.zhimingFx.breathEmpowered,
      });
    }
  }
  if (src.tfuneonBullets) {
    for (const b of src.tfuneonBullets) {
      fx.push({ k: 'bullet', x: r(b.x), y: r(b.y), c: 0x3b82f6, r: 6 });
    }
  }
  if (src.kohanoFx) {
    if (src.kohanoFx.lastSilencedTimer > 0 && src.kohanoFx.silencedTargetPos) {
      fx.push({
        k: 'kohanoLockRing',
        x: r(src.kohanoFx.silencedTargetPos.x),
        y: r(src.kohanoFx.silencedTargetPos.y),
        r: 48,
      });
    }
    if (src.kohanoFx.choke && !src.kohanoFx.choke.resolved) {
      const ch = src.kohanoFx.choke;
      const colors = [0x38bdf8, 0xa855f7];
      for (let i = 0; i < 2; i++) {
        const phase = src.clock * 11 + i * Math.PI;
        const ox = ch.targetX + Math.cos(phase) * 76;
        fx.push({
          k: 'kohanoAfterimage',
          x: r(ox),
          y: r(ch.targetY),
          f: ox < ch.targetX ? 1 : -1,
          c: colors[i],
        });
      }
    }
  }
  if (src.enaderFx) {
    for (const npc of src.enaderFx.npcs) {
      fx.push({
        k: 'enaderNpc',
        id: npc.id,
        x: r(npc.x),
        y: r(npc.y),
        f: npc.facing,
        hp: r(npc.hp),
        maxHp: r(npc.maxHp),
        mv: Math.abs(npc.vx) > 15,
        fl: npc.flashTimer > 0,
      });
    }
    for (const b of src.enaderFx.bullets) {
      fx.push({ k: 'enaderBullet', x: r(b.x), y: r(b.y), vx: r(b.vx), vy: r(b.vy), crit: b.isCrit });
    }
    if (src.enaderFx.sniperActive) {
      const ox = p.x;
      const oy = p.y - 50;
      if (src.enaderFx.sniperLockedLine && src.enaderFx.sniperTelegraphTimer > 0) {
        const ln = src.enaderFx.sniperLockedLine;
        fx.push({ k: 'enaderLaser', x1: r(ln.x1), y1: r(ln.y1), x2: r(ln.x2), y2: r(ln.y2), locked: true });
      } else {
        const dx = src.enaderFx.sniperAimTarget.x - ox;
        const dy = src.enaderFx.sniperAimTarget.y - oy;
        const len = Math.hypot(dx, dy) || 1;
        fx.push({
          k: 'enaderLaser',
          x1: r(ox),
          y1: r(oy),
          x2: r(ox + (dx / len) * 5200),
          y2: r(oy + (dy / len) * 5200),
          locked: false,
        });
      }
    }
    for (const tr of src.enaderFx.sniperTrails) {
      fx.push({
        k: 'enaderTrail',
        x1: r(tr.x1),
        y1: r(tr.y1),
        x2: r(tr.x2),
        y2: r(tr.y2),
        a: Number(Math.max(0, tr.life / tr.maxLife).toFixed(2)),
      });
    }
  }
  if (src.takiiroFx) {
    for (const b of src.takiiroFx.beams) {
      fx.push({ k: 'takiiroBeam', x: r(b.x), y: r(b.y), vx: r(b.vx), vy: r(b.vy) });
    }
    if (src.takiiroFx.pullE) {
      const pe = src.takiiroFx.pullE;
      fx.push({
        k: 'takiiroPull',
        x1: r(pe.casterX + pe.facing * 24),
        y1: r(pe.casterY - 56),
        x2: r(pe.targetX),
        y2: r(pe.targetY - 46),
        warn: pe.phase === 'warning',
      });
    }
    if (src.takiiroFx.sphereSeq) {
      const sq = src.takiiroFx.sphereSeq;
      fx.push({
        k: 'takiiroSphere',
        x: r(sq.targetX),
        y: r(sq.targetY - 46),
        r: sq.phase === 'slam' || sq.phase === 'boss_crush' ? 52 : 38,
        parry: sq.phase === 'starter',
      });
    }
    if (src.takiiroFx.meteorQ) {
      const mq = src.takiiroFx.meteorQ;
      fx.push({
        k: 'takiiroMeteor',
        zx: r(mq.zoneX),
        zy: r(mq.zoneY),
        zr: r(mq.zoneRadius),
        mx: r(mq.meteorX),
        my: r(mq.meteorY),
        imp: mq.impacted,
      });
    }
  }

  return { fx, domainSlow, domainColor };
}
