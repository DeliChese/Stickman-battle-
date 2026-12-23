import type { CharacterId } from '../types';
import type { PlayOptions } from '../audio';
import type { HeroSfxHost } from './heroSfxTypes';

export function playFirecrackerPop(host: HeroSfxHost, big = false): void {
  if (
    host.tryPlayCustom('huyiyang/cracker_pop', big ? 0.82 : 0.6, 0.12, {
      channel: big ? 'skill_e' : 'action',
      replaceChannel: false,
      maxDurationSec: 0.7,
    })
  ) {
    return;
  }
  const ctx = host.ensureContext();
  if (!ctx) return;
  const now = ctx.currentTime;
  const dur = big ? 0.22 : 0.09;
  const noise = ctx.createBufferSource();
  noise.buffer = host.createNoiseBuffer(ctx, dur);
  const hp = ctx.createBiquadFilter();
  hp.type = 'highpass';
  hp.frequency.setValueAtTime(big ? 450 : 1200, now);
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(big ? 0.34 : 0.22, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
  noise.connect(hp).connect(gain).connect(host.getSfxDest(ctx));
  host.registerHandle(ctx, big ? 'skill_e' : 'action', gain, [noise], undefined, false);
  noise.start(now);
  noise.stop(now + dur);
}

export function playFireworkLaunch(host: HeroSfxHost): void {
  if (host.tryPlayCustom('huyiyang/firework_launch', 0.75, 0.04, { channel: 'skill_q', maxDurationSec: 1.2 })) return;
  const ctx = host.ensureContext();
  if (!ctx) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(340, now);
  osc.frequency.exponentialRampToValueAtTime(1650, now + 0.34);
  gain.gain.setValueAtTime(0.14, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
  osc.connect(gain).connect(host.getSfxDest(ctx));
  host.registerHandle(ctx, 'skill_q', gain, [osc], undefined, true);
  osc.start(now);
  osc.stop(now + 0.37);
}

export function playFireworkBurst(host: HeroSfxHost): void {
  if (
    host.tryPlayCustom('huyiyang/firework_burst', 0.82, 0.08, {
      channel: 'skill_q',
      replaceChannel: false,
      maxDurationSec: 1.0,
    })
  ) {
    return;
  }
  playFirecrackerPop(host, true);
}

export function playKenseiNodachi(host: HeroSfxHost, heavy = false): void {
  if (host.tryPlayCustom('kensei/nodachi_slash', heavy ? 0.72 : 0.6, 0.07, { channel: 'action' })) return;
  const ctx = host.ensureContext();
  if (!ctx) return;
  const now = ctx.currentTime;
  const dur = heavy ? 0.22 : 0.14;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(heavy ? 680 : 940, now);
  osc.frequency.exponentialRampToValueAtTime(180, now + dur);
  gain.gain.setValueAtTime(heavy ? 0.22 : 0.15, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
  osc.connect(gain).connect(host.getSfxDest(ctx));
  host.registerHandle(ctx, 'action', gain, [osc], undefined, true);
  osc.start(now);
  osc.stop(now + dur);
}

export function playKenseiVacuumSlash(host: HeroSfxHost, heavy = false): void {
  if (host.tryPlayCustom('kensei/vacuum_slash', heavy ? 0.78 : 0.65, 0.06, { channel: 'skill_e', maxDurationSec: 0.8 })) return;
  playKenseiNodachi(host, true);
}

export function playKenseiParry(host: HeroSfxHost): void {
  if (host.tryPlayCustom('kensei/parry_clang', 0.88, 0.03, { channel: 'skill_e', maxDurationSec: 0.9 })) return;
  const ctx = host.ensureContext();
  if (!ctx) return;
  const now = ctx.currentTime;
  for (const freq of [1320, 2640, 3980]) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(freq * 0.94, now + 0.42);
    gain.gain.setValueAtTime(freq === 1320 ? 0.22 : 0.1, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.44);
    osc.connect(gain).connect(host.getSfxDest(ctx));
    osc.start(now);
    osc.stop(now + 0.45);
  }
}

export function playKenseiDomain(host: HeroSfxHost): void {
  if (host.tryPlayCustom('kensei/domain_open', 0.82, 0.03, { channel: 'skill_q', maxDurationSec: 4.5 })) return;
  playKenseiParry(host);
}

export function playChronosCast(host: HeroSfxHost): void {
  if (host.tryPlayCustom('chronos/sand_cast', 0.65, 0.08, { channel: 'action', replaceChannel: false })) return;
  const ctx = host.ensureContext();
  if (!ctx) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(980, now);
  osc.frequency.exponentialRampToValueAtTime(420, now + 0.16);
  gain.gain.setValueAtTime(0.14, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.17);
  osc.connect(gain).connect(host.getSfxDest(ctx));
  host.registerHandle(ctx, 'action', gain, [osc], undefined, false);
  osc.start(now);
  osc.stop(now + 0.18);
}

export function playChronosRewind(host: HeroSfxHost): void {
  if (host.tryPlayCustom('chronos/rewind', 0.8, 0.04, { channel: 'skill_e', maxDurationSec: 1.0 })) return;
  const ctx = host.ensureContext();
  if (!ctx) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sawtooth';
  osc.frequency.setValueAtTime(240, now);
  osc.frequency.exponentialRampToValueAtTime(1480, now + 0.26);
  gain.gain.setValueAtTime(0.16, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
  osc.connect(gain).connect(host.getSfxDest(ctx));
  host.registerHandle(ctx, 'skill_e', gain, [osc], undefined, true);
  osc.start(now);
  osc.stop(now + 0.29);
}

export function playChronosTimeStop(host: HeroSfxHost): void {
  if (host.tryPlayCustom('chronos/time_stop', 0.88, 0.02, { channel: 'skill_q', maxDurationSec: 3.5 })) return;
  const ctx = host.ensureContext();
  if (!ctx) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(420, now);
  osc.frequency.exponentialRampToValueAtTime(46, now + 0.55);
  gain.gain.setValueAtTime(0.32, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.58);
  osc.connect(gain).connect(host.getSfxDest(ctx));
  host.registerHandle(ctx, 'skill_q', gain, [osc], undefined, true);
  osc.start(now);
  osc.stop(now + 0.6);
}

export function playChronosShatter(host: HeroSfxHost): void {
  if (host.tryPlayCustom('chronos/time_shatter', 0.88, 0.03, { channel: 'skill_q', maxDurationSec: 1.2 })) return;
  playKenseiParry(host);
}

export function playNagozaeShadowSlash(host: HeroSfxHost, heavy = false): void {
  if (host.tryPlayCustom('nagozae/shadow_slash', heavy ? 0.72 : 0.58, 0.08, { channel: 'action' })) return;
  const ctx = host.ensureContext();
  if (!ctx) return;
  const now = ctx.currentTime;
  const dur = heavy ? 0.16 : 0.1;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(heavy ? 1420 : 1720, now);
  osc.frequency.exponentialRampToValueAtTime(340, now + dur);
  gain.gain.setValueAtTime(0.14, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
  osc.connect(gain).connect(host.getSfxDest(ctx));
  host.registerHandle(ctx, 'action', gain, [osc], undefined, true);
  osc.start(now);
  osc.stop(now + dur);
}

export function playNagozaeKunai(host: HeroSfxHost): void {
  if (host.tryPlayCustom('nagozae/kunai', 0.62, 0.1, { channel: 'action', replaceChannel: false })) return;
  const ctx = host.ensureContext();
  if (!ctx) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(1850, now);
  osc.frequency.exponentialRampToValueAtTime(620, now + 0.08);
  gain.gain.setValueAtTime(0.14, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
  osc.connect(gain).connect(host.getSfxDest(ctx));
  host.registerHandle(ctx, 'action', gain, [osc], undefined, false);
  osc.start(now);
  osc.stop(now + 0.1);
}

export function playNagozaeSwap(host: HeroSfxHost): void {
  if (host.tryPlayCustom('nagozae/shadow_swap', 0.72, 0.06, { channel: 'skill_e', maxDurationSec: 0.8 })) return;
  host.playDash(true);
}

export function playNagozaeUlt(host: HeroSfxHost): void {
  if (host.tryPlayCustom('nagozae/shadow_ult', 0.82, 0.04, { channel: 'skill_q', maxDurationSec: 1.8 })) return;
  playNagozaeShadowSlash(host, true);
}

export function playZhiMingSwordSlash(host: HeroSfxHost, heavy = false): void {
  if (host.tryPlayCustom('zhiming/sword_slash', heavy ? 0.7 : 0.58, 0.08, { channel: 'action' })) return;
  const ctx = host.ensureContext();
  if (!ctx) return;
  const now = ctx.currentTime;
  const dur = heavy ? 0.2 : 0.13;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(heavy ? 760 : 960, now);
  osc.frequency.exponentialRampToValueAtTime(260, now + dur);
  gain.gain.setValueAtTime(0.16, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
  osc.connect(gain).connect(host.getSfxDest(ctx));
  host.registerHandle(ctx, 'action', gain, [osc], undefined, true);
  osc.start(now);
  osc.stop(now + dur);
}

export function playZhiMingBreath(host: HeroSfxHost): void {
  if (
    host.tryPlayCustom('zhiming/dragon_breath', 0.78, 0.05, {
      channel: 'channel_loop',
      replaceChannel: true,
      maxDurationSec: 1.45,
    })
  ) {
    return;
  }
  const ctx = host.ensureContext();
  if (!ctx) return;
  const now = ctx.currentTime;
  const dur = 0.75;
  const noise = ctx.createBufferSource();
  noise.buffer = host.createNoiseBuffer(ctx, dur);
  const bp = ctx.createBiquadFilter();
  bp.type = 'bandpass';
  bp.frequency.setValueAtTime(520, now);
  bp.frequency.exponentialRampToValueAtTime(1150, now + 0.25);
  bp.frequency.exponentialRampToValueAtTime(340, now + dur);
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.24, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
  noise.connect(bp).connect(gain).connect(host.getSfxDest(ctx));
  host.registerHandle(ctx, 'channel_loop', gain, [noise], undefined, true);
  noise.start(now);
  noise.stop(now + dur);
}

export function playZhiMingIgnite(host: HeroSfxHost): void {
  if (host.tryPlayCustom('zhiming/wine_ignite', 0.8, 0.06, { channel: 'hit', replaceChannel: false })) return;
  playFirecrackerPop(host, true);
}

export function playZhiMingDragonRoar(host: HeroSfxHost): void {
  if (host.tryPlayCustom('zhiming/dragon_roar', 0.9, 0.03, { channel: 'skill_q', maxDurationSec: 2.2 })) return;
  const ctx = host.ensureContext();
  if (!ctx) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sawtooth';
  osc.frequency.setValueAtTime(240, now);
  osc.frequency.exponentialRampToValueAtTime(64, now + 0.65);
  gain.gain.setValueAtTime(0.28, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.68);
  const lp = ctx.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.setValueAtTime(920, now);
  osc.connect(lp).connect(gain).connect(host.getSfxDest(ctx));
  host.registerHandle(ctx, 'skill_q', gain, [osc], undefined, true);
  osc.start(now);
  osc.stop(now + 0.7);
}

export function playHeroBasicAttack(host: HeroSfxHost, heroId: CharacterId, heavy = false, comboStep = 1, maxDurationSec?: number): void {
  const opts: PlayOptions = { channel: 'action', maxDurationSec, replaceChannel: true };
  switch (heroId) {
    case 'alkone':
      host.playAlkoneStab(heavy);
      break;
    case 'denrai':
      host.playGunshot(heavy);
      break;
    case 'chind':
      host.playChainWhip(heavy);
      break;
    case 'aether':
      host.playPouchThrow();
      break;
    case 'kazetsu':
      host.playKazetsuWindSlash(heavy);
      break;
    case 'gnyx':
      host.playGNyxThreadWhip(heavy);
      break;
    case 'juraen':
      host.playJuraenLance(heavy);
      break;
    case 'mujinkafu':
      host.playMujinkafuVoidSlash(heavy);
      break;
    case 'takayo':
      host.playTakayoPunch(heavy);
      break;
    case 'oceanor':
      host.playOceanorTridentSlash(heavy);
      break;
    case 'huyiyang':
      playFirecrackerPop(host, heavy);
      break;
    case 'kensei':
      playKenseiNodachi(host, heavy);
      break;
    case 'chronos':
      playChronosCast(host);
      break;
    case 'nagozae':
      playNagozaeShadowSlash(host, heavy);
      break;
    case 'zhiming':
      playZhiMingSwordSlash(host, heavy);
      break;
    case 'tfuneon':
      playSwatShieldSlam(host, heavy);
      break;
    case 'veldris':
      playSwatRifle(host, heavy);
      break;
    case 'ronin':
    default:
      host.playSlash(heavy ? 5 : comboStep, opts);
      break;
  }
}

export function playHeroBurst(host: HeroSfxHost, heroId: CharacterId): void {
  switch (heroId) {
    case 'alkone':
      host.playAlkoneBloodRage();
      break;
    case 'denrai':
      host.playHighNoonBell();
      break;
    case 'chind':
      host.playSakuraBurst();
      break;
    case 'aether':
      host.playStaffSlam();
      break;
    case 'kazetsu':
      host.playKazetsuTyphoon();
      break;
    case 'gnyx':
      host.playGNyxStageQ();
      break;
    case 'juraen':
      host.playJuraenSpearQ();
      break;
    case 'mujinkafu':
      host.playMujinkafuUltQ();
      break;
    case 'takayo':
      host.playTakayoRobotRoar();
      break;
    case 'oceanor':
      host.playOceanorSharkRoar();
      break;
    case 'huyiyang':
      playFireworkBurst(host);
      break;
    case 'kensei':
      playKenseiDomain(host);
      break;
    case 'chronos':
      playChronosShatter(host);
      break;
    case 'nagozae':
      playNagozaeUlt(host);
      break;
    case 'zhiming':
      playZhiMingDragonRoar(host);
      break;
    case 'tfuneon':
      playSwatShieldSlam(host, true);
      break;
    case 'veldris':
      host.playStaffSlam();
      break;
    case 'ronin':
    default:
      host.playUltimateBlast();
      break;
  }
}

export function playSwatRifle(host: HeroSfxHost, heavy = false): void {
  const ctx = host.ensureContext();
  if (!ctx) return;
  const now = ctx.currentTime;
  const dur = heavy ? 0.2 : 0.14;
  const noise = ctx.createBufferSource();
  noise.buffer = host.createNoiseBuffer(ctx, dur);
  const bp = ctx.createBiquadFilter();
  bp.type = 'bandpass';
  bp.frequency.setValueAtTime(1650, now);
  bp.frequency.exponentialRampToValueAtTime(320, now + dur);
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.32, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
  noise.connect(bp).connect(gain).connect(ctx.destination);
  noise.start(now);
  noise.stop(now + dur);

  const osc = ctx.createOscillator();
  const og = ctx.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(260, now);
  osc.frequency.exponentialRampToValueAtTime(52, now + 0.11);
  og.gain.setValueAtTime(0.24, now);
  og.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
  osc.connect(og).connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.13);
}

export function playSwatSmg(host: HeroSfxHost): void {
  const ctx = host.ensureContext();
  if (!ctx) return;
  const now = ctx.currentTime;
  const dur = 0.065;
  const noise = ctx.createBufferSource();
  noise.buffer = host.createNoiseBuffer(ctx, dur);
  const hp = ctx.createBiquadFilter();
  hp.type = 'highpass';
  hp.frequency.value = 950 + Math.random() * 240;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.2, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
  noise.connect(hp).connect(gain).connect(ctx.destination);
  noise.start(now);
  noise.stop(now + dur);
}

export function playSwatShieldSlam(host: HeroSfxHost, heavy = true): void {
  const ctx = host.ensureContext();
  if (!ctx) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(heavy ? 185 : 220, now);
  osc.frequency.exponentialRampToValueAtTime(42, now + 0.2);
  gain.gain.setValueAtTime(heavy ? 0.34 : 0.22, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
  osc.connect(gain).connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.23);
}

export function playSwatTaser(host: HeroSfxHost): void {
  const ctx = host.ensureContext();
  if (!ctx) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sawtooth';
  osc.frequency.setValueAtTime(620, now);
  osc.frequency.linearRampToValueAtTime(1280, now + 0.08);
  osc.frequency.linearRampToValueAtTime(480, now + 0.2);
  gain.gain.setValueAtTime(0.16, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
  osc.connect(gain).connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.23);
}

export function playSwatReload(host: HeroSfxHost): void {
  const ctx = host.ensureContext();
  if (!ctx) return;
  const now = ctx.currentTime;
  for (let i = 0; i < 2; i++) {
    const t = now + i * 0.11;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(i === 0 ? 780 : 1120, t);
    gain.gain.setValueAtTime(0.09, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.055);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.06);
  }
}

export function playWallCrash(host: HeroSfxHost, shattered: boolean): void {
  const ctx = host.ensureContext();
  if (!ctx) return;
  const now = ctx.currentTime;
  // Heavy low basalt crunch + bright shard ring
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sawtooth';
  osc.frequency.setValueAtTime(shattered ? 150 : 120, now);
  osc.frequency.exponentialRampToValueAtTime(28, now + (shattered ? 0.32 : 0.2));
  gain.gain.setValueAtTime(shattered ? 0.36 : 0.26, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + (shattered ? 0.34 : 0.22));
  osc.connect(gain).connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.35);

  if (shattered) {
    const shimmer = ctx.createOscillator();
    const sGain = ctx.createGain();
    shimmer.type = 'triangle';
    shimmer.frequency.setValueAtTime(920, now + 0.02);
    shimmer.frequency.exponentialRampToValueAtTime(260, now + 0.28);
    sGain.gain.setValueAtTime(0.16, now + 0.02);
    sGain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
    shimmer.connect(sGain).connect(ctx.destination);
    shimmer.start(now + 0.02);
    shimmer.stop(now + 0.31);
  }
}

export function playStyleUp(host: HeroSfxHost, gradeIdx: number): void {
  const ctx = host.ensureContext();
  if (!ctx) return;
  const now = ctx.currentTime;
  const baseFreq = 440 + Math.min(6, gradeIdx) * 115;
  for (let i = 0; i < 2; i++) {
    const t = now + i * 0.06;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = gradeIdx >= 4 ? 'sawtooth' : 'triangle';
    osc.frequency.setValueAtTime(i === 0 ? baseFreq : baseFreq * 1.25, t);
    gain.gain.setValueAtTime(gradeIdx >= 5 ? 0.16 : 0.12, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.19);
  }
}

export function playFinisherCut(host: HeroSfxHost, climax: boolean): void {
  const ctx = host.ensureContext();
  if (!ctx) return;
  const now = ctx.currentTime;
  // Sub-bass air compression drop
  const sub = ctx.createOscillator();
  const subGain = ctx.createGain();
  sub.type = 'sine';
  sub.frequency.setValueAtTime(climax ? 140 : 95, now);
  sub.frequency.exponentialRampToValueAtTime(24, now + (climax ? 0.45 : 0.22));
  subGain.gain.setValueAtTime(climax ? 0.42 : 0.26, now);
  subGain.gain.exponentialRampToValueAtTime(0.001, now + (climax ? 0.48 : 0.24));
  sub.connect(subGain).connect(ctx.destination);
  sub.start(now);
  sub.stop(now + (climax ? 0.5 : 0.25));

  // Razor anime ink-blade cleave
  const blade = ctx.createOscillator();
  const bGain = ctx.createGain();
  blade.type = 'sawtooth';
  blade.frequency.setValueAtTime(climax ? 2100 : 1450, now);
  blade.frequency.exponentialRampToValueAtTime(180, now + (climax ? 0.26 : 0.14));
  bGain.gain.setValueAtTime(climax ? 0.22 : 0.15, now);
  bGain.gain.exponentialRampToValueAtTime(0.001, now + (climax ? 0.28 : 0.15));
  blade.connect(bGain).connect(ctx.destination);
  blade.start(now);
  blade.stop(now + (climax ? 0.29 : 0.16));
}
