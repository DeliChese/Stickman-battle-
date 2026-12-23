import type { HeroSfxHost } from './heroSfxTypes';

export function playKazetsuWindSlash(host: HeroSfxHost, heavy = false): void {
  if (host.tryPlayCustom('kazetsu/wind_slash', heavy ? 0.7 : 0.56, 0.09, { channel: 'action' })) return;
  const ctx = host.ensureContext();
  if (!ctx) return;
  const now = ctx.currentTime;
  const dur = heavy ? 0.22 : 0.14;
  const noise = ctx.createBufferSource();
  noise.buffer = host.createNoiseBuffer(ctx, dur);
  const bp = ctx.createBiquadFilter();
  bp.type = 'bandpass';
  bp.frequency.setValueAtTime(heavy ? 1800 : 2200, now);
  bp.frequency.exponentialRampToValueAtTime(750, now + dur);
  bp.Q.value = 3.2;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(heavy ? 0.22 : 0.15, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
  noise.connect(bp).connect(gain).connect(host.getSfxDest(ctx));
  host.registerHandle(ctx, 'action', gain, [noise], undefined, true);
  noise.start(now);
  noise.stop(now + dur);
}

export function playKazetsuWindDash(host: HeroSfxHost): void {
  if (host.tryPlayCustom('kazetsu/wind_dash', 0.68, 0.07, { channel: 'skill_e', maxDurationSec: 0.7 })) return;
  const ctx = host.ensureContext();
  if (!ctx) return;
  const now = ctx.currentTime;
  const dur = 0.26;
  const noise = ctx.createBufferSource();
  noise.buffer = host.createNoiseBuffer(ctx, dur);
  const bp = ctx.createBiquadFilter();
  bp.type = 'bandpass';
  bp.frequency.setValueAtTime(1100, now);
  bp.frequency.exponentialRampToValueAtTime(2800, now + 0.1);
  bp.frequency.exponentialRampToValueAtTime(600, now + dur);
  bp.Q.value = 2.0;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.22, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
  noise.connect(bp).connect(gain).connect(host.getSfxDest(ctx));
  host.registerHandle(ctx, 'skill_e', gain, [noise], undefined, true);
  noise.start(now);
  noise.stop(now + dur);
}

export function playKazetsuTyphoon(host: HeroSfxHost): void {
  if (host.tryPlayCustom('kazetsu/typhoon_q', 0.82, 0.04, { channel: 'skill_q', maxDurationSec: 2.2 })) return;
  const ctx = host.ensureContext();
  if (!ctx) return;
  const now = ctx.currentTime;
  const dur = 0.75;
  const noise = ctx.createBufferSource();
  noise.buffer = host.createNoiseBuffer(ctx, dur);
  const bp = ctx.createBiquadFilter();
  bp.type = 'bandpass';
  bp.frequency.setValueAtTime(420, now);
  bp.frequency.exponentialRampToValueAtTime(1900, now + 0.35);
  bp.frequency.exponentialRampToValueAtTime(480, now + dur);
  bp.Q.value = 1.6;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.26, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
  noise.connect(bp).connect(gain).connect(host.getSfxDest(ctx));
  host.registerHandle(ctx, 'skill_q', gain, [noise], undefined, true);
  noise.start(now);
  noise.stop(now + dur);
}

export function playGNyxThreadWhip(host: HeroSfxHost, heavy = false): void {
  if (host.tryPlayCustom('gnyx/thread_whip', heavy ? 0.68 : 0.56, 0.07, { channel: 'action' })) return;
  const ctx = host.ensureContext();
  if (!ctx) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(heavy ? 1240 : 1580, now);
  osc.frequency.exponentialRampToValueAtTime(460, now + 0.14);
  gain.gain.setValueAtTime(0.14, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
  osc.connect(gain).connect(host.getSfxDest(ctx));
  host.registerHandle(ctx, 'action', gain, [osc], undefined, true);
  osc.start(now);
  osc.stop(now + 0.16);
}

export function playGNyxPuppetYank(host: HeroSfxHost): void {
  if (host.tryPlayCustom('gnyx/puppet_yank', 0.72, 0.06, { channel: 'skill_e', maxDurationSec: 0.75 })) return;
  const ctx = host.ensureContext();
  if (!ctx) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(420, now);
  osc.frequency.exponentialRampToValueAtTime(1680, now + 0.18);
  gain.gain.setValueAtTime(0.17, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
  osc.connect(gain).connect(host.getSfxDest(ctx));
  host.registerHandle(ctx, 'skill_e', gain, [osc], undefined, true);
  osc.start(now);
  osc.stop(now + 0.21);
}

export function playGNyxStageQ(host: HeroSfxHost): void {
  if (host.tryPlayCustom('gnyx/stage_q', 0.8, 0.03, { channel: 'skill_q', maxDurationSec: 4.0 })) return;
  const ctx = host.ensureContext();
  if (!ctx) return;
  const now = ctx.currentTime;
  for (const [i, freq] of [392, 587.33, 783.99, 1046.5].entries()) {
    const t = now + i * 0.045;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, t);
    gain.gain.setValueAtTime(0.11, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.42);
    osc.connect(gain).connect(host.getSfxDest(ctx));
    osc.start(t);
    osc.stop(t + 0.44);
  }
}

export function playJuraenLance(host: HeroSfxHost, heavy = false): void {
  if (host.tryPlayCustom('juraen/lance_thrust', heavy ? 0.72 : 0.6, 0.06, { channel: 'action' })) return;
  const ctx = host.ensureContext();
  if (!ctx) return;
  const now = ctx.currentTime;
  const dur = heavy ? 0.22 : 0.14;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sawtooth';
  osc.frequency.setValueAtTime(heavy ? 320 : 420, now);
  osc.frequency.exponentialRampToValueAtTime(88, now + dur);
  const lp = ctx.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.value = 1400;
  gain.gain.setValueAtTime(heavy ? 0.24 : 0.16, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
  osc.connect(lp).connect(gain).connect(host.getSfxDest(ctx));
  host.registerHandle(ctx, 'action', gain, [osc], undefined, true);
  osc.start(now);
  osc.stop(now + dur);
}

export function playJuraenDagger(host: HeroSfxHost): void {
  if (host.tryPlayCustom('juraen/dagger_slash', 0.58, 0.08, { channel: 'action' })) return;
  host.playAlkoneStab(false);
}

export function playJuraenPressureShot(host: HeroSfxHost, heavy = false): void {
  if (
    host.tryPlayCustom('juraen/pressure_shot', heavy ? 0.78 : 0.64, 0.06, {
      channel: 'action',
      replaceChannel: false,
    })
  ) {
    return;
  }
  const ctx = host.ensureContext();
  if (!ctx) return;
  const now = ctx.currentTime;
  const dur = heavy ? 0.26 : 0.16;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'square';
  osc.frequency.setValueAtTime(heavy ? 540 : 680, now);
  osc.frequency.exponentialRampToValueAtTime(72, now + dur);
  const lp = ctx.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.value = 1600;
  gain.gain.setValueAtTime(heavy ? 0.2 : 0.14, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
  osc.connect(lp).connect(gain).connect(host.getSfxDest(ctx));
  host.registerHandle(ctx, 'action', gain, [osc], undefined, false);
  osc.start(now);
  osc.stop(now + dur);
}

export function playJuraenTransform(host: HeroSfxHost): void {
  if (host.tryPlayCustom('juraen/transform', 0.68, 0.04, { channel: 'skill_r', maxDurationSec: 0.55 })) return;
  const ctx = host.ensureContext();
  if (!ctx) return;
  const now = ctx.currentTime;
  for (const [idx, freq] of [520, 880].entries()) {
    const t = now + idx * 0.05;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(freq, t);
    gain.gain.setValueAtTime(0.08, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.07);
    osc.connect(gain).connect(host.getSfxDest(ctx));
    osc.start(t);
    osc.stop(t + 0.08);
  }
}

export function playJuraenHookBlast(host: HeroSfxHost): void {
  if (host.tryPlayCustom('juraen/hook_blast', 0.78, 0.05, { channel: 'skill_e', maxDurationSec: 1.1 })) return;
  playJuraenPressureShot(host, true);
}

export function playJuraenSpearQ(host: HeroSfxHost): void {
  if (host.tryPlayCustom('juraen/twin_cannon_q', 0.82, 0.04, { channel: 'skill_q', maxDurationSec: 1.5 })) return;
  playJuraenPressureShot(host, true);
}

export function playMujinkafuVoidSlash(host: HeroSfxHost, heavy = false): void {
  if (host.tryPlayCustom('mujinkafu/void_slash', heavy ? 0.68 : 0.54, 0.09, { channel: 'action' })) return;
  const ctx = host.ensureContext();
  if (!ctx) return;
  const now = ctx.currentTime;
  const dur = 0.09;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(heavy ? 2400 : 2850, now);
  osc.frequency.exponentialRampToValueAtTime(560, now + dur);
  gain.gain.setValueAtTime(0.11, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
  osc.connect(gain).connect(host.getSfxDest(ctx));
  host.registerHandle(ctx, 'action', gain, [osc], undefined, true);
  osc.start(now);
  osc.stop(now + dur);
}

export function playMujinkafuSheathe(host: HeroSfxHost): void {
  if (host.tryPlayCustom('mujinkafu/sheathe_click', 0.78, 0.03, { channel: 'skill_r', maxDurationSec: 0.9 })) return;
  const ctx = host.ensureContext();
  if (!ctx) return;
  const now = ctx.currentTime;
  for (const freq of [2400, 3850]) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(freq * 0.92, now + 0.16);
    gain.gain.setValueAtTime(0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    osc.connect(gain).connect(host.getSfxDest(ctx));
    osc.start(now);
    osc.stop(now + 0.19);
  }
}

export function playMujinkafuVoidStep(host: HeroSfxHost): void {
  if (host.tryPlayCustom('mujinkafu/void_step_e', 0.7, 0.05, { channel: 'skill_e', maxDurationSec: 0.7 })) return;
  playMujinkafuVoidSlash(host, true);
}

export function playMujinkafuUltQ(host: HeroSfxHost): void {
  if (host.tryPlayCustom('mujinkafu/void_ult_q', 0.84, 0.03, { channel: 'skill_q', maxDurationSec: 3.7 })) return;
  playMujinkafuSheathe(host);
  host.playUltimateBlast();
}

export function playTakayoPunch(host: HeroSfxHost, heavy = false): void {
  if (host.tryPlayCustom('takayo/punch', heavy ? 0.76 : 0.64, 0.06, { channel: 'action' })) return;
  const ctx = host.ensureContext();
  if (!ctx) return;
  const now = ctx.currentTime;
  const dur = heavy ? 0.26 : 0.15;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(heavy ? 160 : 210, now);
  osc.frequency.exponentialRampToValueAtTime(38, now + dur);
  gain.gain.setValueAtTime(heavy ? 0.34 : 0.24, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
  osc.connect(gain).connect(host.getSfxDest(ctx));
  host.registerHandle(ctx, 'action', gain, [osc], undefined, true);
  osc.start(now);
  osc.stop(now + dur);
}

export function playTakayoGrabSlam(host: HeroSfxHost): void {
  if (host.tryPlayCustom('takayo/grab_slam', 0.78, 0.05, { channel: 'skill_e', maxDurationSec: 0.9 })) return;
  playTakayoPunch(host, true);
}

export function playTakayoMissile(host: HeroSfxHost): void {
  if (
    host.tryPlayCustom('takayo/missile', 0.65, 0.1, {
      channel: 'channel_loop',
      replaceChannel: false,
      maxDurationSec: 0.65,
    })
  ) {
    return;
  }
  const ctx = host.ensureContext();
  if (!ctx) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sawtooth';
  osc.frequency.setValueAtTime(520, now);
  osc.frequency.exponentialRampToValueAtTime(160, now + 0.16);
  gain.gain.setValueAtTime(0.14, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.17);
  osc.connect(gain).connect(host.getSfxDest(ctx));
  host.registerHandle(ctx, 'channel_loop', gain, [osc], undefined, false);
  osc.start(now);
  osc.stop(now + 0.18);
}

export function playTakayoRobotRoar(host: HeroSfxHost): void {
  if (host.tryPlayCustom('takayo/robot_roar', 0.85, 0.03, { channel: 'skill_q', maxDurationSec: 1.6 })) return;
  const ctx = host.ensureContext();
  if (!ctx) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sawtooth';
  osc.frequency.setValueAtTime(140, now);
  osc.frequency.exponentialRampToValueAtTime(52, now + 0.55);
  gain.gain.setValueAtTime(0.3, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.58);
  const lp = ctx.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.value = 650;
  osc.connect(lp).connect(gain).connect(host.getSfxDest(ctx));
  host.registerHandle(ctx, 'skill_q', gain, [osc], undefined, true);
  osc.start(now);
  osc.stop(now + 0.6);
}

export function playOceanorTridentSlash(host: HeroSfxHost, heavy = false): void {
  if (host.tryPlayCustom('oceanor/trident_slash', heavy ? 0.7 : 0.58, 0.07, { channel: 'action' })) return;
  playOceanorSplash(host);
}

export function playOceanorLightning(host: HeroSfxHost): void {
  if (host.tryPlayCustom('oceanor/ocean_lightning', 0.78, 0.05, { channel: 'skill_e', maxDurationSec: 0.9 })) return;
  const ctx = host.ensureContext();
  if (!ctx) return;
  const now = ctx.currentTime;
  const dur = 0.28;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sawtooth';
  osc.frequency.setValueAtTime(820, now);
  osc.frequency.exponentialRampToValueAtTime(140, now + dur);
  gain.gain.setValueAtTime(0.22, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
  osc.connect(gain).connect(host.getSfxDest(ctx));
  host.registerHandle(ctx, 'skill_e', gain, [osc], undefined, true);
  osc.start(now);
  osc.stop(now + dur);
}

export function playOceanorSharkRoar(host: HeroSfxHost): void {
  if (host.tryPlayCustom('oceanor/shark_roar', 0.85, 0.04, { channel: 'skill_q', maxDurationSec: 1.8 })) return;
  const ctx = host.ensureContext();
  if (!ctx) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sawtooth';
  osc.frequency.setValueAtTime(190, now);
  osc.frequency.exponentialRampToValueAtTime(58, now + 0.42);
  gain.gain.setValueAtTime(0.24, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
  osc.connect(gain).connect(host.getSfxDest(ctx));
  host.registerHandle(ctx, 'skill_q', gain, [osc], undefined, true);
  osc.start(now);
  osc.stop(now + 0.46);
}

export function playOceanorSplash(host: HeroSfxHost): void {
  if (host.tryPlayCustom('oceanor/splash', 0.65, 0.1, { channel: 'action', replaceChannel: false })) return;
  const ctx = host.ensureContext();
  if (!ctx) return;
  const now = ctx.currentTime;
  const dur = 0.24;
  const noise = ctx.createBufferSource();
  noise.buffer = host.createNoiseBuffer(ctx, dur);
  const bp = ctx.createBiquadFilter();
  bp.type = 'bandpass';
  bp.frequency.setValueAtTime(1800, now);
  bp.frequency.exponentialRampToValueAtTime(500, now + dur);
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.18, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
  noise.connect(bp).connect(gain).connect(host.getSfxDest(ctx));
  host.registerHandle(ctx, 'action', gain, [noise], undefined, false);
  noise.start(now);
  noise.stop(now + dur);
}
