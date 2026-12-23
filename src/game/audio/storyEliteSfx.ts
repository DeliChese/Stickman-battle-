import type { HeroSfxHost } from './heroSfxTypes';

export type StoryBlipSpeaker = 'hero' | 'narrator' | 'boss' | 'eclipse';

let lastBlipAtMs = 0;

/**
 * Pure Web Audio synthesized SFX for concise Story dialogue and Elite Battle moments.
 * Supports automatic `.mp3` overrides dropped under `public/audio/sfx/story/` or `elite/`.
 * Strictly NO Web Speech API / TTS.
 */
export function playStoryBlip(host: HeroSfxHost, speaker: StoryBlipSpeaker): void {
  const nowMs = Date.now();
  if (nowMs - lastBlipAtMs < 48) return;
  lastBlipAtMs = nowMs;

  const key =
    speaker === 'hero'
      ? 'story/blip_hero'
      : speaker === 'boss'
      ? 'story/blip_boss'
      : speaker === 'eclipse'
      ? 'story/blip_eclipse'
      : 'story/blip_narrator';
  if (host.tryPlayCustom(key, 0.22, 0.04, { channel: 'ui', maxDurationSec: 0.09 })) return;

  const ctx = host.ensureContext();
  if (!ctx) return;
  const now = ctx.currentTime;
  const baseFreq =
    speaker === 'hero' ? 520 : speaker === 'boss' ? 150 : speaker === 'eclipse' ? 118 : 330;
  const jitter = (Math.random() - 0.5) * (speaker === 'boss' ? 18 : 42);

  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = speaker === 'hero' ? 'triangle' : speaker === 'boss' ? 'sawtooth' : speaker === 'eclipse' ? 'square' : 'sine';
  osc.frequency.setValueAtTime(Math.max(70, baseFreq + jitter), now);
  osc.frequency.exponentialRampToValueAtTime(Math.max(60, (baseFreq + jitter) * 0.86), now + 0.04);

  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(speaker === 'boss' || speaker === 'eclipse' ? 620 : 1800, now);

  gain.gain.setValueAtTime(0.001, now);
  gain.gain.linearRampToValueAtTime(speaker === 'eclipse' ? 0.045 : 0.06, now + 0.006);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.045);

  osc.connect(filter).connect(gain).connect(host.getSfxDest(ctx));
  osc.start(now);
  osc.stop(now + 0.055);
}

export function playStoryAdvance(host: HeroSfxHost): void {
  if (host.tryPlayCustom('story/advance', 0.35, 0.02, { channel: 'ui', maxDurationSec: 0.14 })) return;
  const ctx = host.ensureContext();
  if (!ctx) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(420, now);
  osc.frequency.exponentialRampToValueAtTime(640, now + 0.065);
  gain.gain.setValueAtTime(0.09, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.085);
  osc.connect(gain).connect(host.getSfxDest(ctx));
  osc.start(now);
  osc.stop(now + 0.095);
}

export function playStorySkip(host: HeroSfxHost): void {
  if (host.tryPlayCustom('story/skip', 0.35, 0.01, { channel: 'ui', maxDurationSec: 0.18 })) return;
  const ctx = host.ensureContext();
  if (!ctx) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(520, now);
  osc.frequency.exponentialRampToValueAtTime(210, now + 0.11);
  gain.gain.setValueAtTime(0.09, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
  osc.connect(gain).connect(host.getSfxDest(ctx));
  osc.start(now);
  osc.stop(now + 0.14);
}

export function playStorySceneOpen(host: HeroSfxHost): void {
  if (host.tryPlayCustom('story/scene_open', 0.48, 0.01, { channel: 'ui', maxDurationSec: 0.5 })) return;
  const ctx = host.ensureContext();
  if (!ctx) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(165, now);
  osc.frequency.exponentialRampToValueAtTime(82, now + 0.36);
  gain.gain.setValueAtTime(0.001, now);
  gain.gain.linearRampToValueAtTime(0.18, now + 0.025);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
  osc.connect(gain).connect(host.getSfxDest(ctx));
  osc.start(now);
  osc.stop(now + 0.45);
}

export function playEliteHorn(host: HeroSfxHost): void {
  if (host.tryPlayCustom('elite/horn', 0.65, 0.01, { channel: 'action', maxDurationSec: 1.0 })) return;
  const ctx = host.ensureContext();
  if (!ctx) return;
  const now = ctx.currentTime;
  const freqs = [110, 164.8]; // Dramatic A2 + E3 fifth
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(280, now);
  filter.frequency.exponentialRampToValueAtTime(1100, now + 0.25);
  filter.frequency.exponentialRampToValueAtTime(340, now + 0.85);
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.001, now);
  gain.gain.linearRampToValueAtTime(0.22, now + 0.14);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.9);
  filter.connect(gain).connect(host.getSfxDest(ctx));
  const nodes: AudioScheduledSourceNode[] = [];
  for (const f of freqs) {
    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(f, now);
    osc.connect(filter);
    osc.start(now);
    osc.stop(now + 0.94);
    nodes.push(osc);
  }
  host.registerHandle(ctx, 'action', gain, nodes, 0.95);
}

export function playEliteGuardBreak(host: HeroSfxHost): void {
  if (host.tryPlayCustom('elite/guard_break', 0.78, 0.02, { channel: 'hit', maxDurationSec: 0.75 })) return;
  const ctx = host.ensureContext();
  if (!ctx) return;
  const now = ctx.currentTime;

  // Metallic shatter burst
  const noise = ctx.createBufferSource();
  noise.buffer = host.createNoiseBuffer(ctx, 0.28);
  const bp = ctx.createBiquadFilter();
  bp.type = 'bandpass';
  bp.frequency.setValueAtTime(1850, now);
  bp.Q.value = 1.4;
  const nGain = ctx.createGain();
  nGain.gain.setValueAtTime(0.32, now);
  nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
  noise.connect(bp).connect(nGain).connect(host.getSfxDest(ctx));
  noise.start(now);
  noise.stop(now + 0.3);

  // Sub drop + golden chime
  const sub = ctx.createOscillator();
  const sGain = ctx.createGain();
  sub.type = 'sine';
  sub.frequency.setValueAtTime(180, now);
  sub.frequency.exponentialRampToValueAtTime(48, now + 0.32);
  sGain.gain.setValueAtTime(0.3, now);
  sGain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
  sub.connect(sGain).connect(host.getSfxDest(ctx));
  sub.start(now);
  sub.stop(now + 0.38);

  const chime = ctx.createOscillator();
  const cGain = ctx.createGain();
  chime.type = 'triangle';
  chime.frequency.setValueAtTime(880, now);
  chime.frequency.exponentialRampToValueAtTime(1320, now + 0.14);
  cGain.gain.setValueAtTime(0.16, now + 0.02);
  cGain.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
  chime.connect(cGain).connect(host.getSfxDest(ctx));
  chime.start(now + 0.02);
  chime.stop(now + 0.45);
}

export function playElitePhaseCallout(host: HeroSfxHost): void {
  if (host.tryPlayCustom('elite/phase_callout', 0.6, 0.01, { channel: 'ui', maxDurationSec: 0.45 })) return;
  const ctx = host.ensureContext();
  if (!ctx) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sawtooth';
  osc.frequency.setValueAtTime(329.6, now);
  osc.frequency.exponentialRampToValueAtTime(220, now + 0.24);
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(1400, now);
  filter.frequency.exponentialRampToValueAtTime(480, now + 0.26);
  gain.gain.setValueAtTime(0.14, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
  osc.connect(filter).connect(gain).connect(host.getSfxDest(ctx));
  osc.start(now);
  osc.stop(now + 0.32);
}

export function playEliteVictory(host: HeroSfxHost): void {
  if (host.tryPlayCustom('elite/victory', 0.72, 0.0, { channel: 'ui', maxDurationSec: 1.0 })) return;
  const ctx = host.ensureContext();
  if (!ctx) return;
  const now = ctx.currentTime;
  const notes = [440, 554.37, 659.25]; // Crisp A major triad
  notes.forEach((freq, i) => {
    const start = now + i * 0.095;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, start);
    gain.gain.setValueAtTime(0.001, start);
    gain.gain.linearRampToValueAtTime(0.18, start + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, start + 0.45);
    osc.connect(gain).connect(host.getSfxDest(ctx));
    osc.start(start);
    osc.stop(start + 0.48);
  });
}

/**
 * Deep dissonant tritone sub-drone + metallic scrape for Boss / Elite dread moments.
 * Pure Web Audio synth (optional `.mp3` override at `public/audio/sfx/story/boss_dread.mp3`).
 */
export function playBossDread(host: HeroSfxHost): void {
  if (host.tryPlayCustom('story/boss_dread', 0.72, 0.02, { channel: 'action', maxDurationSec: 1.1 })) return;
  const ctx = host.ensureContext();
  if (!ctx) return;
  const now = ctx.currentTime;

  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(190, now);
  filter.frequency.exponentialRampToValueAtTime(680, now + 0.35);
  filter.frequency.exponentialRampToValueAtTime(120, now + 0.95);

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.001, now);
  gain.gain.linearRampToValueAtTime(0.24, now + 0.12);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.98);
  filter.connect(gain).connect(host.getSfxDest(ctx));

  // Dissonant A1 + Eb2 tritone drone
  const nodes: AudioScheduledSourceNode[] = [];
  for (const [f, type] of [[55, 'sawtooth'], [77.78, 'sawtooth'], [110, 'sine']] as const) {
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(f, now);
    osc.frequency.linearRampToValueAtTime(f * 0.92, now + 0.95);
    osc.connect(filter);
    osc.start(now);
    osc.stop(now + 1.0);
    nodes.push(osc);
  }

  // Dark breathy scrape noise
  const noise = ctx.createBufferSource();
  noise.buffer = host.createNoiseBuffer(ctx, 0.85);
  const bp = ctx.createBiquadFilter();
  bp.type = 'bandpass';
  bp.frequency.setValueAtTime(920, now);
  bp.frequency.exponentialRampToValueAtTime(240, now + 0.82);
  bp.Q.value = 3.2;
  const nGain = ctx.createGain();
  nGain.gain.setValueAtTime(0.001, now);
  nGain.gain.linearRampToValueAtTime(0.11, now + 0.15);
  nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.85);
  noise.connect(bp).connect(nGain).connect(host.getSfxDest(ctx));
  noise.start(now);
  noise.stop(now + 0.88);
  nodes.push(noise);

  host.registerHandle(ctx, 'action', gain, nodes, 1.05);
}

/**
 * Ghostly beating high-frequency whisper + cold sub thud for eerie enemy NPC taunts.
 */
export function playEnemyWhisper(host: HeroSfxHost): void {
  if (host.tryPlayCustom('story/enemy_whisper', 0.65, 0.03, { channel: 'ui', maxDurationSec: 0.75 })) return;
  const ctx = host.ensureContext();
  if (!ctx) return;
  const now = ctx.currentTime;

  const noise = ctx.createBufferSource();
  noise.buffer = host.createNoiseBuffer(ctx, 0.62);
  const hp = ctx.createBiquadFilter();
  hp.type = 'highpass';
  hp.frequency.setValueAtTime(2100, now);
  hp.frequency.exponentialRampToValueAtTime(950, now + 0.6);
  const nGain = ctx.createGain();
  nGain.gain.setValueAtTime(0.001, now);
  nGain.gain.linearRampToValueAtTime(0.1, now + 0.08);
  nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.62);
  noise.connect(hp).connect(nGain).connect(host.getSfxDest(ctx));
  noise.start(now);
  noise.stop(now + 0.65);

  // Ghostly beating dissonant sine pair
  for (const f of [622.25, 659.25]) {
    const osc = ctx.createOscillator();
    const oGain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(f, now);
    osc.frequency.exponentialRampToValueAtTime(f * 0.78, now + 0.58);
    oGain.gain.setValueAtTime(0.001, now);
    oGain.gain.linearRampToValueAtTime(0.038, now + 0.09);
    oGain.gain.exponentialRampToValueAtTime(0.001, now + 0.6);
    osc.connect(oGain).connect(host.getSfxDest(ctx));
    osc.start(now);
    osc.stop(now + 0.63);
  }

  // Cold sub thud
  const sub = ctx.createOscillator();
  const sGain = ctx.createGain();
  sub.type = 'sine';
  sub.frequency.setValueAtTime(115, now);
  sub.frequency.exponentialRampToValueAtTime(42, now + 0.28);
  sGain.gain.setValueAtTime(0.16, now);
  sGain.gain.exponentialRampToValueAtTime(0.001, now + 0.32);
  sub.connect(sGain).connect(host.getSfxDest(ctx));
  sub.start(now);
  sub.stop(now + 0.35);
}

/**
 * Distorted abyssal sub-roar + screeching resonant bandpass for Boss Phase 2 & Eclipse threats.
 */
export function playAbyssRoar(host: HeroSfxHost): void {
  if (host.tryPlayCustom('story/abyss_roar', 0.78, 0.02, { channel: 'action', maxDurationSec: 0.95 })) return;
  const ctx = host.ensureContext();
  if (!ctx) return;
  const now = ctx.currentTime;

  const shaper = ctx.createWaveShaper();
  const curve = new Float32Array(256);
  for (let i = 0; i < 256; i++) {
    const x = (i * 2) / 256 - 1;
    curve[i] = Math.tanh(x * 3.2);
  }
  shaper.curve = curve;

  const lp = ctx.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.setValueAtTime(520, now);
  lp.frequency.exponentialRampToValueAtTime(140, now + 0.85);

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.001, now);
  gain.gain.linearRampToValueAtTime(0.24, now + 0.06);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.88);

  const osc = ctx.createOscillator();
  osc.type = 'sawtooth';
  osc.frequency.setValueAtTime(92, now);
  osc.frequency.exponentialRampToValueAtTime(44, now + 0.82);

  osc.connect(shaper).connect(lp).connect(gain).connect(host.getSfxDest(ctx));
  osc.start(now);
  osc.stop(now + 0.9);

  // Screeching resonant overtone
  const noise = ctx.createBufferSource();
  noise.buffer = host.createNoiseBuffer(ctx, 0.7);
  const bp = ctx.createBiquadFilter();
  bp.type = 'bandpass';
  bp.frequency.setValueAtTime(1450, now);
  bp.frequency.exponentialRampToValueAtTime(420, now + 0.68);
  bp.Q.value = 4.0;
  const nGain = ctx.createGain();
  nGain.gain.setValueAtTime(0.001, now);
  nGain.gain.linearRampToValueAtTime(0.12, now + 0.05);
  nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.7);
  noise.connect(bp).connect(nGain).connect(host.getSfxDest(ctx));
  noise.start(now);
  noise.stop(now + 0.72);

  host.registerHandle(ctx, 'action', gain, [osc, noise], 0.95);
}
