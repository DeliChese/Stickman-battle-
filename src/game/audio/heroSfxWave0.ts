import type { HeroSfxHost } from './heroSfxTypes';

export function playSkillE(host: HeroSfxHost): void {
  if (host.tryPlayCustom('ronin/skill_e', 0.7, 0.05, { channel: 'skill_e', maxDurationSec: 0.75 })) return;
  const ctx = host.ensureContext();
  if (!ctx) return;
  const now = ctx.currentTime;
  const noise = ctx.createBufferSource();
  noise.buffer = host.createNoiseBuffer(ctx, 0.38);
  const bp = ctx.createBiquadFilter();
  bp.type = 'bandpass';
  bp.frequency.setValueAtTime(320, now);
  bp.frequency.exponentialRampToValueAtTime(2200, now + 0.1);
  bp.frequency.exponentialRampToValueAtTime(420, now + 0.36);
  const nGain = ctx.createGain();
  nGain.gain.setValueAtTime(0.01, now);
  nGain.gain.linearRampToValueAtTime(0.28, now + 0.08);
  nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
  noise.connect(bp).connect(nGain).connect(host.getSfxDest(ctx));
  host.registerHandle(ctx, 'skill_e', nGain, [noise], undefined, true);
  noise.start(now);
  noise.stop(now + 0.38);
}

export function playUltimateCharge(host: HeroSfxHost): void {
  const ctx = host.ensureContext();
  if (!ctx) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sawtooth';
  osc.frequency.setValueAtTime(90, now);
  osc.frequency.exponentialRampToValueAtTime(440, now + 0.4);
  gain.gain.setValueAtTime(0.02, now);
  gain.gain.linearRampToValueAtTime(0.18, now + 0.35);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
  const lp = ctx.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.setValueAtTime(300, now);
  lp.frequency.exponentialRampToValueAtTime(2400, now + 0.4);
  osc.connect(lp).connect(gain).connect(host.getSfxDest(ctx));
  host.registerHandle(ctx, 'skill_q', gain, [osc], undefined, false);
  osc.start(now);
  osc.stop(now + 0.45);
}

export function playUltimateBlast(host: HeroSfxHost): void {
  if (host.tryPlayCustom('ronin/ult_blast', 0.8, 0.04, { channel: 'skill_q', maxDurationSec: 1.4 })) return;
  const ctx = host.ensureContext();
  if (!ctx) return;
  const now = ctx.currentTime;
  const sub = ctx.createOscillator();
  const subGain = ctx.createGain();
  sub.type = 'sine';
  sub.frequency.setValueAtTime(130, now);
  sub.frequency.exponentialRampToValueAtTime(28, now + 0.7);
  subGain.gain.setValueAtTime(0.42, now);
  subGain.gain.exponentialRampToValueAtTime(0.001, now + 0.75);
  sub.connect(subGain).connect(host.getSfxDest(ctx));
  host.registerHandle(ctx, 'skill_q', subGain, [sub], undefined, false);
  sub.start(now);
  sub.stop(now + 0.76);
}

export function playSwordSummon(host: HeroSfxHost): void {
  if (host.tryPlayCustom('ronin/sword_summon', 0.72, 0.04, { channel: 'skill_q', maxDurationSec: 1.5 })) return;
  const ctx = host.ensureContext();
  if (!ctx) return;
  const now = ctx.currentTime;
  for (const [idx, freq] of [880, 1320, 1760].entries()) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now + idx * 0.04);
    osc.frequency.exponentialRampToValueAtTime(freq * 1.12, now + idx * 0.04 + 0.24);
    gain.gain.setValueAtTime(0.08, now + idx * 0.04);
    gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.04 + 0.28);
    osc.connect(gain).connect(host.getSfxDest(ctx));
    osc.start(now + idx * 0.04);
    osc.stop(now + idx * 0.04 + 0.3);
  }
}

export function playAlkoneStab(host: HeroSfxHost, heavy = false): void {
  if (host.tryPlayCustom('alkone/stab', heavy ? 0.72 : 0.58, 0.08, { channel: 'action' })) return;
  const ctx = host.ensureContext();
  if (!ctx) return;
  const now = ctx.currentTime;
  const dur = heavy ? 0.18 : 0.1;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sawtooth';
  osc.frequency.setValueAtTime(heavy ? 1280 : 1550, now);
  osc.frequency.exponentialRampToValueAtTime(240, now + dur);
  const hp = ctx.createBiquadFilter();
  hp.type = 'highpass';
  hp.frequency.value = 600;
  gain.gain.setValueAtTime(heavy ? 0.2 : 0.13, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
  osc.connect(hp).connect(gain).connect(host.getSfxDest(ctx));
  host.registerHandle(ctx, 'action', gain, [osc], undefined, true);
  osc.start(now);
  osc.stop(now + dur);
}

export function playDaggerThrow(host: HeroSfxHost): void {
  if (host.tryPlayCustom('alkone/dagger_throw', 0.65, 0.07, { channel: 'skill_e', maxDurationSec: 0.65 })) return;
  const ctx = host.ensureContext();
  if (!ctx) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(1650, now);
  osc.frequency.exponentialRampToValueAtTime(520, now + 0.13);
  gain.gain.setValueAtTime(0.11, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
  osc.connect(gain).connect(host.getSfxDest(ctx));
  host.registerHandle(ctx, 'skill_e', gain, [osc], undefined, true);
  osc.start(now);
  osc.stop(now + 0.15);
}

export function playBlink(host: HeroSfxHost): void {
  if (host.tryPlayCustom('alkone/blink', 0.65, 0.06, { channel: 'skill_r', maxDurationSec: 0.5 })) return;
  const ctx = host.ensureContext();
  if (!ctx) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sawtooth';
  osc.frequency.setValueAtTime(980, now);
  osc.frequency.exponentialRampToValueAtTime(220, now + 0.11);
  gain.gain.setValueAtTime(0.13, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
  const lp = ctx.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.value = 1800;
  osc.connect(lp).connect(gain).connect(host.getSfxDest(ctx));
  host.registerHandle(ctx, 'skill_r', gain, [osc], undefined, true);
  osc.start(now);
  osc.stop(now + 0.13);
}

export function playAlkoneBloodRage(host: HeroSfxHost): void {
  if (host.tryPlayCustom('alkone/blood_rage', 0.8, 0.03, { channel: 'skill_q', maxDurationSec: 1.5 })) return;
  const ctx = host.ensureContext();
  if (!ctx) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sawtooth';
  osc.frequency.setValueAtTime(110, now);
  osc.frequency.exponentialRampToValueAtTime(340, now + 0.18);
  osc.frequency.exponentialRampToValueAtTime(70, now + 0.55);
  gain.gain.setValueAtTime(0.24, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.56);
  osc.connect(gain).connect(host.getSfxDest(ctx));
  host.registerHandle(ctx, 'skill_q', gain, [osc], undefined, true);
  osc.start(now);
  osc.stop(now + 0.57);
}

export function playGunshot(host: HeroSfxHost, heavy = false): void {
  if (
    host.tryPlayCustom(heavy ? 'denrai/shoot_crit' : 'denrai/shoot', heavy ? 0.78 : 0.62, 0.06, {
      channel: 'action',
      replaceChannel: false,
      maxDurationSec: 0.7,
    })
  ) {
    return;
  }
  const ctx = host.ensureContext();
  if (!ctx) return;
  const now = ctx.currentTime;
  const dur = heavy ? 0.34 : 0.19;
  const noise = ctx.createBufferSource();
  noise.buffer = host.createNoiseBuffer(ctx, dur);
  const bp = ctx.createBiquadFilter();
  bp.type = 'bandpass';
  bp.frequency.setValueAtTime(heavy ? 1400 : 1900, now);
  bp.frequency.exponentialRampToValueAtTime(280, now + dur);
  bp.Q.value = 1.2;
  const nGain = ctx.createGain();
  nGain.gain.setValueAtTime(heavy ? 0.36 : 0.24, now);
  nGain.gain.exponentialRampToValueAtTime(0.001, now + dur);
  noise.connect(bp).connect(nGain).connect(host.getSfxDest(ctx));
  host.registerHandle(ctx, 'action', nGain, [noise], undefined, false);
  noise.start(now);
  noise.stop(now + dur);
}

export function playCoinToss(host: HeroSfxHost): void {
  if (host.tryPlayCustom('denrai/coin_toss', 0.62, 0.05, { channel: 'skill_e', maxDurationSec: 0.75 })) return;
  const ctx = host.ensureContext();
  if (!ctx) return;
  const now = ctx.currentTime;
  for (const freq of [2950, 4420]) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.09, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.34);
    osc.connect(gain).connect(host.getSfxDest(ctx));
    osc.start(now);
    osc.stop(now + 0.36);
  }
}

export function playCoinRicochet(host: HeroSfxHost): void {
  if (host.tryPlayCustom('denrai/coin_ricochet', 0.75, 0.05, { channel: 'hit', replaceChannel: false })) return;
  const ctx = host.ensureContext();
  if (!ctx) return;
  const now = ctx.currentTime;
  for (const [i, freq] of [1760, 2637, 3951].entries()) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = i === 0 ? 'triangle' : 'sine';
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(freq * 1.18, now + 0.22);
    gain.gain.setValueAtTime(0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
    osc.connect(gain).connect(host.getSfxDest(ctx));
    osc.start(now);
    osc.stop(now + 0.38);
  }
}

export function playHighNoonBell(host: HeroSfxHost): void {
  if (host.tryPlayCustom('denrai/high_noon_bell', 0.8, 0.02, { channel: 'skill_q', maxDurationSec: 1.9 })) return;
  const ctx = host.ensureContext();
  if (!ctx) return;
  const now = ctx.currentTime;
  for (const freq of [220, 440, 659.25]) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(freq === 220 ? 0.22 : 0.1, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 1.1);
    osc.connect(gain).connect(host.getSfxDest(ctx));
    host.registerHandle(ctx, 'skill_q', gain, [osc], undefined, false);
    osc.start(now);
    osc.stop(now + 1.12);
  }
}

export function playChainWhip(host: HeroSfxHost, heavy = false): void {
  if (host.tryPlayCustom('chind/chain_whip', heavy ? 0.72 : 0.6, 0.06, { channel: 'action' })) return;
  const ctx = host.ensureContext();
  if (!ctx) return;
  const now = ctx.currentTime;
  for (let i = 0; i < 4; i++) {
    const t = now + i * 0.032;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(1600 + i * 280, t);
    osc.frequency.exponentialRampToValueAtTime(900, t + 0.05);
    gain.gain.setValueAtTime(0.06, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.055);
    osc.connect(gain).connect(host.getSfxDest(ctx));
    osc.start(t);
    osc.stop(t + 0.06);
  }
}

export function playFireSpear(host: HeroSfxHost): void {
  if (host.tryPlayCustom('chind/fire_spear', 0.82, 0.04, { channel: 'skill_e', maxDurationSec: 1.1 })) return;
  playSkillE(host);
}

export function playSakuraBurst(host: HeroSfxHost): void {
  if (host.tryPlayCustom('chind/sakura_sub', 0.76, 0.04, { channel: 'skill_q', maxDurationSec: 1.2 })) return;
  const ctx = host.ensureContext();
  if (!ctx) return;
  const now = ctx.currentTime;
  for (const [i, freq] of [587.33, 880, 1174.66, 1567.98].entries()) {
    const t = now + i * 0.05;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, t);
    gain.gain.setValueAtTime(0.09, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.45);
    osc.connect(gain).connect(host.getSfxDest(ctx));
    osc.start(t);
    osc.stop(t + 0.47);
  }
}

export function playChindPetalSlash(host: HeroSfxHost): void {
  if (host.tryPlayCustom('chind/petal_slash', 0.72, 0.08, { channel: 'action' })) return;
  const ctx = host.ensureContext();
  if (!ctx) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(1480, now);
  osc.frequency.exponentialRampToValueAtTime(420, now + 0.14);
  gain.gain.setValueAtTime(0.14, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
  osc.connect(gain).connect(host.getSfxDest(ctx));
  host.registerHandle(ctx, 'action', gain, [osc], undefined, true);
  osc.start(now);
  osc.stop(now + 0.16);
}

export function playGrabThrow(host: HeroSfxHost): void {
  if (host.tryPlayCustom('chind/grab_throw', 0.72, 0.05, { channel: 'skill_r', maxDurationSec: 0.7 })) return;
  host.playHit(true);
}

export function playPouchThrow(host: HeroSfxHost): void {
  if (host.tryPlayCustom('aether/pouch_throw', 0.62, 0.07, { channel: 'action', replaceChannel: false })) return;
  const ctx = host.ensureContext();
  if (!ctx) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(520, now);
  osc.frequency.exponentialRampToValueAtTime(1180, now + 0.14);
  gain.gain.setValueAtTime(0.11, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
  osc.connect(gain).connect(host.getSfxDest(ctx));
  host.registerHandle(ctx, 'action', gain, [osc], undefined, false);
  osc.start(now);
  osc.stop(now + 0.19);
}

export function playLightningBeam(host: HeroSfxHost): void {
  if (
    host.tryPlayCustom('aether/lightning_beam', 0.68, 0.04, {
      channel: 'channel_loop',
      replaceChannel: true,
      maxDurationSec: 5.8,
    })
  ) {
    return;
  }
  const ctx = host.ensureContext();
  if (!ctx) return;
  const now = ctx.currentTime;
  const dur = 0.28;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sawtooth';
  osc.frequency.setValueAtTime(220, now);
  osc.frequency.linearRampToValueAtTime(360, now + 0.12);
  osc.frequency.linearRampToValueAtTime(175, now + dur);
  const bp = ctx.createBiquadFilter();
  bp.type = 'bandpass';
  bp.frequency.value = 1350;
  bp.Q.value = 2.4;
  gain.gain.setValueAtTime(0.14, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
  osc.connect(bp).connect(gain).connect(host.getSfxDest(ctx));
  host.registerHandle(ctx, 'channel_loop', gain, [osc], undefined, true);
  osc.start(now);
  osc.stop(now + dur);
}

export function playStaffSlam(host: HeroSfxHost): void {
  if (host.tryPlayCustom('aether/staff_slam', 0.85, 0.03, { channel: 'skill_q', maxDurationSec: 1.5 })) return;
  playHighNoonBell(host);
}

export function playThunderStrike(host: HeroSfxHost): void {
  if (
    host.tryPlayCustom('aether/thunder_strike', 0.78, 0.08, {
      channel: 'hit',
      replaceChannel: false,
      maxDurationSec: 1.2,
    })
  ) {
    return;
  }
  const ctx = host.ensureContext();
  if (!ctx) return;
  const now = ctx.currentTime;
  const dur = 0.34;
  const noise = ctx.createBufferSource();
  noise.buffer = host.createNoiseBuffer(ctx, dur);
  const lp = ctx.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.setValueAtTime(3400, now);
  lp.frequency.exponentialRampToValueAtTime(240, now + dur);
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.32, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
  noise.connect(lp).connect(gain).connect(host.getSfxDest(ctx));
  host.registerHandle(ctx, 'hit', gain, [noise], undefined, false);
  noise.start(now);
  noise.stop(now + dur);
}
