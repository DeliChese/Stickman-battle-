import bundledSfxUrls from 'virtual:public-sfx';
import { CharacterId } from './types';
import type { SonLamId } from './heroes/sonLamAttacks';

export type SoundKey =
  | `${'centone' | 'boeshoko'}/${'basic' | 'skill_e' | 'skill_q' | 'passive'}`
  | `${SonLamId}/${'basic' | 'skill_e' | 'skill_q'}`
  | 'common/hit_light'
  | 'common/hit_heavy'
  | 'common/block'
  | 'common/guard_break'
  | 'common/dash'
  | 'common/dodge'
  | 'common/jump'
  | 'common/ui_click'
  | 'ronin/slash_1'
  | 'ronin/slash_heavy'
  | 'ronin/skill_e'
  | 'ronin/sword_summon'
  | 'ronin/ult_blast'
  | 'alkone/stab'
  | 'alkone/dagger_throw'
  | 'alkone/blink'
  | 'alkone/blood_rage'
  | 'denrai/shoot'
  | 'denrai/shoot_crit'
  | 'denrai/coin_toss'
  | 'denrai/coin_ricochet'
  | 'denrai/high_noon_bell'
  | 'chind/chain_whip'
  | 'chind/fire_spear'
  | 'chind/sakura_sub'
  | 'chind/petal_slash'
  | 'chind/grab_throw'
  | 'aether/pouch_throw'
  | 'aether/lightning_beam'
  | 'aether/staff_slam'
  | 'aether/thunder_strike'
  | 'kazetsu/wind_slash'
  | 'kazetsu/wind_dash'
  | 'kazetsu/typhoon_q'
  | 'gnyx/thread_whip'
  | 'gnyx/puppet_yank'
  | 'gnyx/stage_q'
  | 'juraen/lance_thrust'
  | 'juraen/dagger_slash'
  | 'juraen/pressure_shot'
  | 'juraen/transform'
  | 'juraen/hook_blast'
  | 'juraen/twin_cannon_q'
  | 'mujinkafu/void_slash'
  | 'mujinkafu/sheathe_click'
  | 'mujinkafu/void_step_e'
  | 'mujinkafu/void_ult_q'
  | 'takayo/punch'
  | 'takayo/grab_slam'
  | 'takayo/missile'
  | 'takayo/robot_roar'
  | 'oceanor/trident_slash'
  | 'oceanor/ocean_lightning'
  | 'oceanor/shark_roar'
  | 'oceanor/splash'
  | 'huyiyang/cracker_pop'
  | 'huyiyang/firework_launch'
  | 'huyiyang/firework_burst'
  | 'kensei/nodachi_slash'
  | 'kensei/parry_clang'
  | 'kensei/vacuum_slash'
  | 'kensei/domain_open'
  | 'chronos/sand_cast'
  | 'chronos/rewind'
  | 'chronos/time_stop'
  | 'chronos/time_shatter'
  | 'nagozae/shadow_slash'
  | 'nagozae/kunai'
  | 'nagozae/shadow_swap'
  | 'nagozae/shadow_ult'
  | 'zhiming/sword_slash'
  | 'zhiming/dragon_breath'
  | 'zhiming/wine_ignite'
  | 'zhiming/dragon_roar';

export type AudioChannel =
  | 'action'
  | 'skill_e'
  | 'skill_q'
  | 'skill_r'
  | 'channel_loop'
  | 'hit'
  | 'movement'
  | 'ui';

export type BgmScene = 'lobby' | 'battle' | 'boss' | 'duel';

export interface PlayOptions {
  channel?: AudioChannel;
  maxDurationSec?: number;
  replaceChannel?: boolean;
  volume?: number;
  pitchJitter?: number;
}

interface ActiveAudioHandle {
  channel: AudioChannel;
  gain: GainNode;
  nodes: AudioScheduledSourceNode[];
  timerId: number | null;
  stopped: boolean;
}

interface BgmManifest {
  bgm?: Partial<Record<BgmScene, string[]>>;
  sfxVariants?: Partial<Record<SoundKey, string[]>>;
}

interface ActiveBgmTrack {
  url: string;
  label: string;
  source: AudioBufferSourceNode;
  gain: GainNode;
}

const BGM_DEFAULT_VOLUME = 0.28;
const SFX_DEFAULT_VOLUME = 0.65;
const BGM_SCENES: readonly BgmScene[] = ['lobby', 'battle', 'boss', 'duel'];

function indexBundledSfx(): Map<SoundKey, string[]> {
  const files = new Map<SoundKey, string[]>();
  for (const url of bundledSfxUrls) {
    const key = url.slice('/audio/sfx/'.length).replace(/(?:_?[23])?\.(?:mp3|wav|ogg)$/i, '') as SoundKey;
    const variants = files.get(key) ?? [];
    variants.push(url);
    files.set(key, variants);
  }
  return files;
}

export class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterSfxGain: GainNode | null = null;
  private masterBgmGain: GainNode | null = null;

  // Multi-variant custom SFX cache: key -> list of decoded AudioBuffers (or loading/missing state)
  private customBuffers = new Map<string, AudioBuffer | 'missing' | 'loading'>();
  private sfxVariantsByKey = indexBundledSfx();
  private lastVariantUrlByKey = new Map<SoundKey, string>();
  private probedSfxVariants = new Set<SoundKey>();

  // Active channel handles for automatic skill-end cutoff
  private activeChannels = new Map<AudioChannel, Set<ActiveAudioHandle>>();

  // BGM Playlist & Crossfader state
  private bgmManifestLoaded = false;
  private bgmManifestPromise: Promise<void> | null = null;
  private bgmDiscovery = new Map<BgmScene, Promise<void>>();
  private preloaded = false;
  private bgmPoolByScene: Record<BgmScene, string[]> = {
    lobby: [],
    battle: [],
    boss: [],
    duel: [],
  };
  private bgmDecodedCache = new Map<string, Promise<AudioBuffer | null>>();
  private currentBgmScene: BgmScene = 'lobby';
  private desiredBgmScene: BgmScene = 'lobby';
  private currentBgm: ActiveBgmTrack | null = null;
  private bgmPaused = false;
  private bgmPlaySeq = 0;
  private lastPlayedUrlByScene = new Map<BgmScene, string>();
  private unlockBound = false;

  private _muted = false;
  public bgmMuted = false;

  public get muted(): boolean {
    return this._muted;
  }

  public set muted(val: boolean) {
    this._muted = val;
    if (this.masterSfxGain && this.ctx) {
      this.masterSfxGain.gain.setTargetAtTime(val ? 0 : 1, this.ctx.currentTime, 0.03);
    }
    this.syncBgmGain();
    if (val) {
      this.stopAllSkillAudio(0.04);
    }
  }

  constructor() {
    if (typeof window !== 'undefined') {
      this.bindUserGestureUnlock();
    }
  }

  private bindUserGestureUnlock(): void {
    if (this.unlockBound) return;
    this.unlockBound = true;
    const unlock = () => {
      const ctx = this.ensureContext(true, false);
      if (!ctx) return;
      const start = () => {
        if (!this.unlockBound || ctx.state !== 'running') return;
        this.unlockBound = false;
        window.removeEventListener('pointerdown', unlock, true);
        window.removeEventListener('pointerup', unlock, true);
        window.removeEventListener('keydown', unlock, true);
        if (!this.currentBgm && !this._muted && !this.bgmMuted) {
          void this.playSceneTrack(this.desiredBgmScene);
        }
      };
      if (ctx.state === 'running') start();
      else {
        // Touch browsers may only grant activation on pointerup.
        void ctx.resume().then(start).catch(() => {});
      }
    };
    window.addEventListener('pointerdown', unlock, { capture: true, passive: true });
    window.addEventListener('pointerup', unlock, { capture: true, passive: true });
    window.addEventListener('keydown', unlock, { capture: true, passive: true });
  }

  private ensureContext(allowWhenMuted = false, resume = true): AudioContext | null {
    if (this._muted && !allowWhenMuted) return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      try {
        this.ctx = new AudioCtx();
      } catch {
        return null;
      }
      this.masterSfxGain = this.ctx.createGain();
      this.masterSfxGain.gain.value = this._muted ? 0 : 1;
      this.masterSfxGain.connect(this.ctx.destination);

      this.masterBgmGain = this.ctx.createGain();
      this.masterBgmGain.gain.value = this._muted || this.bgmMuted ? 0 : BGM_DEFAULT_VOLUME;
      this.masterBgmGain.connect(this.ctx.destination);
    }
    if (resume && this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private getSfxDest(ctx: AudioContext): AudioNode {
    return this.masterSfxGain ?? ctx.destination;
  }

  private syncBgmGain(): void {
    if (!this.ctx || !this.masterBgmGain) return;
    const target = this._muted || this.bgmMuted ? 0 : this.bgmPaused ? BGM_DEFAULT_VOLUME * 0.35 : BGM_DEFAULT_VOLUME;
    this.masterBgmGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.08);
  }

  // ==================== CHANNEL LIFECYCLE & AUTO-CUTOFF ====================

  private registerHandle(
    ctx: AudioContext,
    channel: AudioChannel,
    gain: GainNode,
    nodes: AudioScheduledSourceNode[],
    maxDurationSec?: number,
    replaceChannel = false
  ): ActiveAudioHandle {
    if (replaceChannel) {
      this.stopChannel(channel, 0.05);
    }

    const handle: ActiveAudioHandle = {
      channel,
      gain,
      nodes,
      timerId: null,
      stopped: false,
    };

    let set = this.activeChannels.get(channel);
    if (!set) {
      set = new Set();
      this.activeChannels.set(channel, set);
    }
    set.add(handle);

    const cleanup = () => {
      if (handle.timerId !== null) {
        window.clearTimeout(handle.timerId);
        handle.timerId = null;
      }
      set?.delete(handle);
    };

    if (nodes[0]) {
      nodes[0].onended = () => {
        handle.stopped = true;
        cleanup();
      };
    }

    if (maxDurationSec && maxDurationSec > 0.05) {
      const fadeStartMs = Math.max(20, Math.round((maxDurationSec - 0.08) * 1000));
      handle.timerId = window.setTimeout(() => {
        this.fadeOutAndStopHandle(ctx, handle, 0.09);
      }, fadeStartMs);
    }

    return handle;
  }

  private fadeOutAndStopHandle(ctx: AudioContext, handle: ActiveAudioHandle, fadeSec: number): void {
    if (handle.stopped) return;
    handle.stopped = true;
    if (handle.timerId !== null) {
      window.clearTimeout(handle.timerId);
      handle.timerId = null;
    }
    const set = this.activeChannels.get(handle.channel);
    set?.delete(handle);

    const now = ctx.currentTime;
    const safeFade = Math.max(0.025, fadeSec);
    try {
      handle.gain.gain.cancelScheduledValues(now);
      handle.gain.gain.setValueAtTime(Math.max(0.0001, handle.gain.gain.value), now);
      handle.gain.gain.linearRampToValueAtTime(0.0001, now + safeFade);
    } catch {
      // Ignore gain automation edge cases
    }

    for (const node of handle.nodes) {
      try {
        node.stop(now + safeFade + 0.01);
      } catch {
        // Node may already have stopped
      }
    }
  }

  /** Smoothly fades out & stops every sound on a specific channel (e.g. when a skill finishes or is cancelled). */
  public stopChannel(channel: AudioChannel, fadeSec = 0.08): void {
    const ctx = this.ctx;
    const set = this.activeChannels.get(channel);
    if (!ctx || !set || set.size === 0) return;
    for (const handle of [...set]) {
      this.fadeOutAndStopHandle(ctx, handle, fadeSec);
    }
  }

  /** Stops all active skill & attack channels (on stun, death, lobby return, restart, pause). */
  public stopAllSkillAudio(fadeSec = 0.08): void {
    this.stopChannel('action', fadeSec);
    this.stopChannel('skill_e', fadeSec);
    this.stopChannel('skill_q', fadeSec);
    this.stopChannel('skill_r', fadeSec);
    this.stopChannel('channel_loop', fadeSec);
  }

  // ==================== BGM PLAYLIST ENGINE ====================

  private async ensureManifestLoaded(): Promise<void> {
    if (this.bgmManifestLoaded) return;
    if (this.bgmManifestPromise) return this.bgmManifestPromise;

    this.bgmManifestPromise = (async () => {
      try {
        const res = await fetch('/audio/bgm/tracks.json');
        const ct = res.headers.get('content-type') || '';
        if (res.ok && ct.includes('application/json')) {
          const manifest = (await res.json()) as BgmManifest;
          if (manifest.bgm) {
            for (const scene of BGM_SCENES) {
              const list = manifest.bgm[scene];
              if (Array.isArray(list)) {
                this.bgmPoolByScene[scene] = list
                  .filter((x): x is string => typeof x === 'string' && x.trim().length > 0)
                  .map((file) => (file.startsWith('/') ? file : `/audio/bgm/${file}`));
              }
            }
          }
          if (manifest.sfxVariants) {
            for (const [key, files] of Object.entries(manifest.sfxVariants)) {
              if (!Array.isArray(files)) continue;
              const urls = files
                .filter((x): x is string => typeof x === 'string' && x.trim().length > 0)
                .map((file) => (file.startsWith('/') ? file : `/audio/sfx/${file}`));
              if (urls.length > 0) {
                const soundKey = key as SoundKey;
                this.sfxVariantsByKey.set(soundKey, [...new Set([...(this.sfxVariantsByKey.get(soundKey) ?? []), ...urls])]);
              }
            }
          }
        }
      } catch {
        // Manifest optional
      }

      this.bgmManifestLoaded = true;
    })();

    return this.bgmManifestPromise;
  }

  private discoverSceneTracks(scene: BgmScene): Promise<void> {
    const pending = this.bgmDiscovery.get(scene);
    if (pending) return pending;

    const existing = new Set(this.bgmPoolByScene[scene]);
    const candidates: string[] = [
      `/audio/bgm/${scene}.mp3`,
      `/audio/bgm/${scene} .mp3`,
      `/audio/bgm/${scene}.ogg`,
      `/audio/bgm/${scene}.wav`,
    ];
    for (let i = 1; i <= 5; i++) {
      candidates.push(`/audio/bgm/${scene}_${i}.mp3`);
      candidates.push(`/audio/bgm/${scene}${i}.mp3`);
    }

    const toCheck = candidates.filter((c) => !existing.has(c));
    const discovery = Promise.all(toCheck.map((url) => this.checkAudioUrlExists(url))).then((found) => {
      toCheck.forEach((url, index) => { if (found[index]) existing.add(url); });
      this.bgmPoolByScene[scene] = [...existing];
    });
    this.bgmDiscovery.set(scene, discovery);
    return discovery;
  }

  /** Load and decode audio before the first action, even while playback is suspended. */
  public preload(): void {
    if (this.preloaded) return;
    const ctx = this.ensureContext(true, false);
    if (!ctx) return;
    this.preloaded = true;

    const manifest = this.ensureManifestLoaded();
    this.preloadKnownSfx(ctx);
    void manifest.then(async () => {
      this.preloadKnownSfx(ctx);

      // Prioritize the lobby song, then warm the first song for each match scene.
      for (const scene of BGM_SCENES) {
        const discovery = this.discoverSceneTracks(scene);
        if (this.bgmPoolByScene[scene].length === 0) await discovery;
        const first = this.getPoolForScene(scene)[0];
        if (first) await this.decodeBgmUrl(first, ctx);
      }
    });
  }

  private preloadKnownSfx(ctx: AudioContext): void {
    for (const [key, urls] of this.sfxVariantsByKey) {
      const base = `/audio/sfx/${key}.mp3`;
      for (const url of urls) {
        if (url === base) this.loadBaseSfx(key, ctx);
        else void this.loadSfxVariant(url, ctx);
      }
    }
  }

  private async checkAudioUrlExists(url: string): Promise<boolean> {
    try {
      const res = await fetch(encodeURI(url), { method: 'HEAD' });
      if (!res.ok) return false;
      const ct = (res.headers.get('content-type') || '').toLowerCase();
      if (ct.includes('text/html') || ct.includes('application/json')) return false;
      return ct.startsWith('audio/') || ct.includes('octet-stream') || ct === '';
    } catch {
      return false;
    }
  }

  public setBgmPaused(paused: boolean): void {
    this.bgmPaused = paused;
    this.syncBgmGain();
  }

  public toggleBgmMute(): boolean {
    this.bgmMuted = !this.bgmMuted;
    this.syncBgmGain();
    if (!this.bgmMuted && !this.currentBgm && !this._muted) {
      void this.playSceneTrack(this.desiredBgmScene);
    }
    return this.bgmMuted;
  }

  public setBgmScene(scene: BgmScene): void {
    this.desiredBgmScene = scene;
    if (this.currentBgmScene === scene && this.currentBgm) return;
    void this.playSceneTrack(scene);
  }

  public nextBgmTrack(): void {
    void this.playSceneTrack(this.desiredBgmScene, true);
  }

  public getCurrentBgmLabel(): string | null {
    return this.currentBgm?.label ?? null;
  }

  public getSceneTrackCount(scene: BgmScene): number {
    const pool = this.getPoolForScene(scene);
    return pool.length;
  }

  private getPoolForScene(scene: BgmScene): string[] {
    const direct = this.bgmPoolByScene[scene];
    if (direct.length > 0) return direct;
    if (scene === 'duel' && this.bgmPoolByScene.battle.length > 0) {
      return this.bgmPoolByScene.battle;
    }
    return [];
  }

  private decodeBgmUrl(url: string, ctx: AudioContext): Promise<AudioBuffer | null> {
    const cached = this.bgmDecodedCache.get(url);
    if (cached) return cached;
    const loading = this.fetchAudioBuffer(url, ctx);
    this.bgmDecodedCache.set(url, loading);
    return loading;
  }

  private async fetchAudioBuffer(url: string, ctx: AudioContext): Promise<AudioBuffer | null> {
    try {
      const res = await fetch(encodeURI(url));
      const ct = (res.headers.get('content-type') || '').toLowerCase();
      if (!res.ok || ct.includes('text/html') || ct.includes('application/json')) return null;
      return await ctx.decodeAudioData(await res.arrayBuffer());
    } catch {
      return null;
    }
  }

  private async playSceneTrack(scene: BgmScene, forceNext = false): Promise<void> {
    const seq = ++this.bgmPlaySeq;
    await this.ensureManifestLoaded();
    const discovery = this.discoverSceneTracks(scene);
    if (!this.bgmPoolByScene[scene].length) await discovery;
    if (seq !== this.bgmPlaySeq) return;

    const ctx = this.ensureContext(true, false);
    if (!ctx || !this.masterBgmGain) return;
    if (ctx.state === 'suspended') {
      // Wait for user interaction unlock
      this.currentBgmScene = scene;
      return;
    }

    const pool = this.getPoolForScene(scene);
    if (pool.length === 0) {
      this.stopCurrentBgm(0.5);
      this.currentBgmScene = scene;
      return;
    }

    const lastUrl = this.lastPlayedUrlByScene.get(scene);
    const candidates =
      pool.length > 1 && lastUrl ? pool.filter((u) => u !== lastUrl) : pool;
    const chosenUrl = candidates[Math.floor(Math.random() * candidates.length)] ?? pool[0];

    if (
      !forceNext &&
      this.currentBgm &&
      this.currentBgmScene === scene &&
      this.currentBgm.url === chosenUrl
    ) {
      return;
    }

    const buffer = await this.decodeBgmUrl(chosenUrl, ctx);
    if (seq !== this.bgmPlaySeq || !buffer || !this.masterBgmGain) return;

    this.stopCurrentBgm(0.65);

    const source = ctx.createBufferSource();
    source.buffer = buffer;
    // If only 1 track exists in this scene, loop it seamlessly; if >=2 tracks, shuffle next track when it finishes!
    source.loop = pool.length === 1;

    const trackGain = ctx.createGain();
    const now = ctx.currentTime;
    trackGain.gain.setValueAtTime(0.0001, now);
    trackGain.gain.linearRampToValueAtTime(1.0, now + 0.75);

    source.connect(trackGain).connect(this.masterBgmGain);
    source.start(now);

    const rawName = decodeURIComponent(chosenUrl.split('/').pop() ?? chosenUrl).replace(/\.[^.]+$/, '').trim();
    const active: ActiveBgmTrack = {
      url: chosenUrl,
      label: rawName,
      source,
      gain: trackGain,
    };
    this.currentBgm = active;
    this.currentBgmScene = scene;
    this.lastPlayedUrlByScene.set(scene, chosenUrl);
    this.syncBgmGain();

    if (!source.loop) {
      source.onended = () => {
        if (this.currentBgm === active) {
          this.currentBgm = null;
          void this.playSceneTrack(this.desiredBgmScene, true);
        }
      };
    }
  }

  private stopCurrentBgm(fadeSec = 0.5): void {
    const cur = this.currentBgm;
    const ctx = this.ctx;
    if (!cur || !ctx) return;
    this.currentBgm = null;
    cur.source.onended = null;
    const now = ctx.currentTime;
    try {
      cur.gain.gain.cancelScheduledValues(now);
      cur.gain.gain.setValueAtTime(Math.max(0.0001, cur.gain.gain.value), now);
      cur.gain.gain.linearRampToValueAtTime(0.0001, now + fadeSec);
      cur.source.stop(now + fadeSec + 0.03);
    } catch {
      // Ignore
    }
  }

  // ==================== CUSTOM MULTI-VARIANT SFX LOADER ====================

  private getCustomCandidatesForKey(key: SoundKey): string[] {
    const registered = this.sfxVariantsByKey.get(key);
    const base = `/audio/sfx/${key}.mp3`;
    if (registered && registered.length > 0) {
      return registered.includes(base) ? registered : [base, ...registered];
    }
    return [base];
  }

  /**
   * Attempts to play a custom audio file (with multi-variant discovery & auto-cutoff channel tracking).
   * Returns true if a custom file was played (or muted), false to run Web Audio synth fallback.
   */
  private tryPlayCustom(
    key: SoundKey,
    volume = SFX_DEFAULT_VOLUME,
    pitchJitter = 0.06,
    opts?: PlayOptions
  ): boolean {
    const ctx = this.ensureContext();
    if (!ctx) return true; // Muted -> swallow cleanly

    this.preload();
    const channel: AudioChannel = opts?.channel ?? 'action';
    const replaceChannel = opts?.replaceChannel ?? (channel !== 'hit' && channel !== 'ui');
    const effVol = opts?.volume ?? volume;
    const effJitter = opts?.pitchJitter ?? pitchJitter;

    // Unlisted drop-in variants remain discoverable when their sound key is used.
    if (!this.probedSfxVariants.has(key)) {
      this.probedSfxVariants.add(key);
      void this.ensureManifestLoaded().then(() => this.probeExtraSfxVariants(key, ctx));
    }

    const candidates = this.getCustomCandidatesForKey(key);
    const loadedUrls = candidates.filter((u) => this.customBuffers.get(u) instanceof AudioBuffer);

    if (loadedUrls.length > 0) {
      const last = this.lastVariantUrlByKey.get(key);
      const pool = loadedUrls.length > 1 && last ? loadedUrls.filter((u) => u !== last) : loadedUrls;
      const chosenUrl = pool[Math.floor(Math.random() * pool.length)] ?? loadedUrls[0];
      const buffer = this.customBuffers.get(chosenUrl) as AudioBuffer;
      this.lastVariantUrlByKey.set(key, chosenUrl);

      const src = ctx.createBufferSource();
      src.buffer = buffer;
      if (effJitter > 0) {
        src.playbackRate.value = 1 + (Math.random() - 0.5) * 2 * effJitter;
      }
      const gain = ctx.createGain();
      gain.gain.value = effVol;
      src.connect(gain).connect(this.getSfxDest(ctx));

      this.registerHandle(ctx, channel, gain, [src], opts?.maxDurationSec, replaceChannel);
      src.start();
      return true;
    }

    this.loadBaseSfx(key, ctx);
    return false;
  }

  private loadBaseSfx(key: SoundKey, ctx: AudioContext): void {
    const baseUrl = `/audio/sfx/${key}.mp3`;
    if (this.customBuffers.has(baseUrl)) return;
    this.customBuffers.set(baseUrl, 'loading');
    void this.loadCustomBufferForKey(key, baseUrl, ctx);
  }

  private async loadCustomBufferForKey(key: SoundKey, primaryUrl: string, ctx: AudioContext): Promise<void> {
    for (const ext of ['mp3', 'wav', 'ogg']) {
      const buffer = await this.fetchAudioBuffer(`/audio/sfx/${key}.${ext}`, ctx);
      if (buffer) {
        this.customBuffers.set(primaryUrl, buffer);
        return;
      }
    }
    this.customBuffers.set(primaryUrl, 'missing');
  }

  private async loadSfxVariant(url: string, ctx: AudioContext): Promise<void> {
    if (this.customBuffers.has(url)) return;
    this.customBuffers.set(url, 'loading');
    this.customBuffers.set(url, (await this.fetchAudioBuffer(url, ctx)) ?? 'missing');
  }

  private async probeExtraSfxVariants(key: SoundKey, ctx: AudioContext): Promise<void> {
    const registered = this.sfxVariantsByKey.get(key) ?? [];
    const urls = ['_2', '_3', '2', '3'].map((suffix) => `/audio/sfx/${key}${suffix}.mp3`);
    const found = await Promise.all(urls.filter((url) => !registered.includes(url)).map(async (url) => {
      if (!await this.checkAudioUrlExists(url)) return null;
      await this.loadSfxVariant(url, ctx);
      return this.customBuffers.get(url) instanceof AudioBuffer ? url : null;
    }));
    this.sfxVariantsByKey.set(key, [...registered, ...found.filter((url): url is string => url !== null)]);
  }

  private createNoiseBuffer(ctx: AudioContext, duration: number): AudioBuffer {
    const length = Math.max(1, Math.floor(ctx.sampleRate * duration));
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buffer;
  }

  // ==================== COMMON & UI SOUNDS ====================

  public playGachaReveal(impact: 0 | 1 | 2): void {
    const opts: PlayOptions = { channel: 'ui', replaceChannel: false, maxDurationSec: 0.95 };
    if (impact === 2 && this.tryPlayCustom('ronin/sword_summon', 0.6, 0.015, opts)) return;
    if (impact === 0 && this.tryPlayCustom('common/ui_click', 0.38, 0.025, opts)) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const notes = impact === 2 ? [392, 587, 784, 1175] : impact === 1 ? [523, 659, 988] : [660, 880];
    const duration = impact === 2 ? 0.46 : 0.23;
    notes.forEach((frequency, index) => {
      const time = ctx.currentTime + index * 0.055;
      const oscillator = ctx.createOscillator();
      const envelope = ctx.createGain();
      oscillator.type = impact === 2 && index === 0 ? 'triangle' : 'sine';
      oscillator.frequency.setValueAtTime(frequency, time);
      envelope.gain.setValueAtTime(0.0001, time);
      envelope.gain.exponentialRampToValueAtTime(0.12 / (1 + index * 0.3), time + 0.028);
      envelope.gain.exponentialRampToValueAtTime(0.0001, time + duration);
      oscillator.connect(envelope).connect(this.getSfxDest(ctx));
      oscillator.start(time);
      oscillator.stop(time + duration);
    });
  }

  public playUiClick(): void {
    if (this.tryPlayCustom('common/ui_click', 0.4, 0.04, { channel: 'ui', replaceChannel: false })) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(780, now);
    osc.frequency.exponentialRampToValueAtTime(1180, now + 0.06);
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
    osc.connect(gain).connect(this.getSfxDest(ctx));
    this.registerHandle(ctx, 'ui', gain, [osc], undefined, false);
    osc.start(now);
    osc.stop(now + 0.075);
  }

  public playSignature(hero: 'centone' | 'boeshoko', action: 'basic' | 'skill_e' | 'skill_q' | 'passive'): void {
    const channel = action === 'basic' || action === 'passive' ? 'action' : action;
    if (this.tryPlayCustom(`${hero}/${action}`, 0.61, 0.035, { channel, maxDurationSec: 0.9 })) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;
    const fork = hero === 'centone';
    const ultimate = action === 'skill_q';
    const duration = ultimate ? 0.68 : action === 'skill_e' ? 0.32 : 0.16;
    const pitch = (fork ? 620 : 188) * (ultimate ? 0.65 : action === 'passive' ? 1.5 : 1);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, t);
    gain.gain.linearRampToValueAtTime(ultimate ? 0.11 : 0.068, t + 0.009);
    gain.gain.exponentialRampToValueAtTime(0.001, t + duration);
    gain.connect(this.getSfxDest(ctx));
    const notes = [1, fork ? 1.5 : 2.7].map(ratio => {
      const note = ctx.createOscillator();
      note.type = fork ? 'sine' : 'triangle';
      note.frequency.setValueAtTime(pitch * ratio, t);
      note.frequency.exponentialRampToValueAtTime(pitch * ratio * (fork ? 1.12 : 0.27), t + duration);
      note.connect(gain);
      note.start(t);
      note.stop(t + duration);
      return note;
    });
    this.registerHandle(ctx, channel, gain, notes, duration, true);
  }

  public playSonLam(hero: SonLamId, action: 'basic' | 'skill_e' | 'skill_q'): void {
    const channel = action === 'basic' ? 'action' : action;
    if (this.tryPlayCustom(`${hero}/${action}`, 0.64, 0.05, { channel, maxDurationSec: 0.8 })) return;
    if (hero === 'achiko') {
      this.playAchikoBow(action);
    } else if (hero === 'aodawa' && action !== 'basic') {
      if (action === 'skill_e') this.playSlash(4, { maxDurationSec: 0.35 });
      else this.playUltimateCharge();
    } else if (action === 'skill_q') {
      this.playUltimateBlast();
    } else if (hero === 'futugo') {
      this.playPouchThrow();
    } else {
      this.playSlash(hero === 'aodawa' ? 4 : 2, { maxDurationSec: 0.42 });
    }
  }

  private playAchikoBow(action: 'basic' | 'skill_e' | 'skill_q'): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const ultimate = action === 'skill_q';
    const duration = ultimate ? 0.56 : action === 'skill_e' ? 0.31 : 0.17;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(ultimate ? 0.26 : 0.14, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    const air = ctx.createBufferSource();
    air.buffer = this.createNoiseBuffer(ctx, duration);
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(ultimate ? 440 : 3400, now);
    filter.frequency.exponentialRampToValueAtTime(ultimate ? 1600 : 700, now + duration);
    filter.Q.value = 1.5;
    air.connect(filter).connect(gain);
    const string = ctx.createOscillator();
    string.type = 'triangle';
    string.frequency.setValueAtTime(ultimate ? 130 : action === 'skill_e' ? 830 : 540, now);
    string.frequency.exponentialRampToValueAtTime(ultimate ? 44 : 140, now + duration);
    const stringGain = ctx.createGain();
    stringGain.gain.value = ultimate ? 0.46 : 0.38;
    string.connect(stringGain).connect(gain);
    gain.connect(this.getSfxDest(ctx));
    this.registerHandle(ctx, action === 'basic' ? 'action' : action, gain, [air, string], duration, true);
    air.start(now);
    air.stop(now + duration);
    string.start(now);
    string.stop(now + duration);
  }

  public playSlash(comboStep: number, opts?: PlayOptions): void {
    if (
      this.tryPlayCustom(
        comboStep >= 4 ? 'ronin/slash_heavy' : 'ronin/slash_1',
        0.6,
        0.07,
        { channel: 'action', ...opts }
      )
    ) {
      return;
    }
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const dur = comboStep >= 5 ? 0.24 : 0.14;

    const src = ctx.createBufferSource();
    src.buffer = this.createNoiseBuffer(ctx, dur);

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    const baseFreq = 650 + comboStep * 160;
    filter.frequency.setValueAtTime(baseFreq * 1.8, now);
    filter.frequency.exponentialRampToValueAtTime(baseFreq * 0.45, now + dur);
    filter.Q.value = comboStep >= 5 ? 1.8 : 2.8;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(comboStep >= 5 ? 0.26 : 0.16, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(240 + comboStep * 45, now);
    osc.frequency.exponentialRampToValueAtTime(90, now + dur);
    const oscGain = ctx.createGain();
    oscGain.gain.setValueAtTime(0.06, now);
    oscGain.gain.exponentialRampToValueAtTime(0.001, now + dur);

    src.connect(filter).connect(gain).connect(this.getSfxDest(ctx));
    osc.connect(oscGain).connect(gain);
    this.registerHandle(ctx, opts?.channel ?? 'action', gain, [src, osc], opts?.maxDurationSec, opts?.replaceChannel ?? true);
    src.start(now);
    src.stop(now + dur);
    osc.start(now);
    osc.stop(now + dur);
  }

  public playHit(heavy = false): void {
    if (
      this.tryPlayCustom(heavy ? 'common/hit_heavy' : 'common/hit_light', heavy ? 0.72 : 0.58, 0.06, {
        channel: 'hit',
        replaceChannel: false,
      })
    ) {
      return;
    }
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const dur = heavy ? 0.28 : 0.14;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = heavy ? 'sawtooth' : 'sine';
    osc.frequency.setValueAtTime(heavy ? 180 : 150, now);
    osc.frequency.exponentialRampToValueAtTime(34, now + dur);
    gain.gain.setValueAtTime(heavy ? 0.32 : 0.22, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(heavy ? 700 : 450, now);

    osc.connect(lp).connect(gain).connect(this.getSfxDest(ctx));
    this.registerHandle(ctx, 'hit', gain, [osc], undefined, false);
    osc.start(now);
    osc.stop(now + dur);

    const noise = ctx.createBufferSource();
    noise.buffer = this.createNoiseBuffer(ctx, 0.09);
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.setValueAtTime(1200, now);
    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(heavy ? 0.22 : 0.14, now);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
    noise.connect(hp).connect(nGain).connect(this.getSfxDest(ctx));
    noise.start(now);
    noise.stop(now + 0.09);
  }

  public playDash(isDodge = false): void {
    if (
      this.tryPlayCustom(isDodge ? 'common/dodge' : 'common/dash', 0.55, 0.06, {
        channel: 'movement',
        replaceChannel: true,
        maxDurationSec: 0.45,
      })
    ) {
      return;
    }
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const dur = 0.16;

    const src = ctx.createBufferSource();
    src.buffer = this.createNoiseBuffer(ctx, dur);
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(isDodge ? 1400 : 900, now);
    filter.frequency.exponentialRampToValueAtTime(320, now + dur);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

    src.connect(filter).connect(gain).connect(this.getSfxDest(ctx));
    this.registerHandle(ctx, 'movement', gain, [src], undefined, true);
    src.start(now);
    src.stop(now + dur);

    if (isDodge) {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(620, now);
      osc.frequency.exponentialRampToValueAtTime(1240, now + 0.12);
      g.gain.setValueAtTime(0.09, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
      osc.connect(g).connect(this.getSfxDest(ctx));
      osc.start(now);
      osc.stop(now + 0.14);
    }
  }

  public playJump(): void {
    if (this.tryPlayCustom('common/jump', 0.45, 0.06, { channel: 'movement', maxDurationSec: 0.35 })) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(180, now);
    osc.frequency.exponentialRampToValueAtTime(390, now + 0.11);
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    osc.connect(gain).connect(this.getSfxDest(ctx));
    this.registerHandle(ctx, 'movement', gain, [osc], undefined, false);
    osc.start(now);
    osc.stop(now + 0.12);
  }

  public playBlock(): void {
    if (this.tryPlayCustom('common/block', 0.65, 0.06, { channel: 'hit', replaceChannel: false })) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    for (const freq of [1380, 2140, 3250]) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.86, now + 0.18);
      gain.gain.setValueAtTime(0.09, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.19);
      osc.connect(gain).connect(this.getSfxDest(ctx));
      osc.start(now);
      osc.stop(now + 0.2);
    }
  }

  public playGuardBreak(): void {
    if (this.tryPlayCustom('common/guard_break', 0.75, 0.04, { channel: 'hit', replaceChannel: false })) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const sub = ctx.createOscillator();
    const subGain = ctx.createGain();
    sub.type = 'sawtooth';
    sub.frequency.setValueAtTime(220, now);
    sub.frequency.exponentialRampToValueAtTime(42, now + 0.36);
    subGain.gain.setValueAtTime(0.28, now);
    subGain.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 900;
    sub.connect(lp).connect(subGain).connect(this.getSfxDest(ctx));
    sub.start(now);
    sub.stop(now + 0.39);
  }

  public playPerfectDeflect(streak = 1): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const pitchScale = 1 + Math.min(4, Math.max(0, streak - 1)) * 0.08;
    // Razor-sharp metallic steel clash ring (Sekiro-inspired harmonic chime)
    for (const [freq, dur, vol] of [
      [1760 * pitchScale, 0.28, 0.14],
      [2640 * pitchScale, 0.24, 0.12],
      [3980 * pitchScale, 0.16, 0.08],
    ] as const) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.94, now + dur);
      gain.gain.setValueAtTime(vol, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
      osc.connect(gain).connect(this.getSfxDest(ctx));
      osc.start(now);
      osc.stop(now + dur + 0.02);
    }
    // Crisp percussive spark snap
    const snap = ctx.createBufferSource();
    snap.buffer = this.createNoiseBuffer(ctx, 0.07);
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 2600;
    const snapGain = ctx.createGain();
    snapGain.gain.setValueAtTime(0.24, now);
    snapGain.gain.exponentialRampToValueAtTime(0.001, now + 0.065);
    snap.connect(hp).connect(snapGain).connect(this.getSfxDest(ctx));
    snap.start(now);
  }

  public playTelegraphWarning(unblockable: boolean): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    if (unblockable) {
      // Unmistakable Perilous Red Warning Horn (low resonant danger pulse)
      for (const [f0, f1, vol] of [
        [310, 175, 0.17],
        [465, 260, 0.1],
      ] as const) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(f0, now);
        osc.frequency.exponentialRampToValueAtTime(f1, now + 0.22);
        const lp = ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.value = 1100;
        gain.gain.setValueAtTime(0.01, now);
        gain.gain.linearRampToValueAtTime(vol, now + 0.025);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
        osc.connect(lp).connect(gain).connect(this.getSfxDest(ctx));
        osc.start(now);
        osc.stop(now + 0.25);
      }
    } else {
      // Short crisp Gold Flash Glint ping (readable parry cue)
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(1480, now);
      osc.frequency.exponentialRampToValueAtTime(2220, now + 0.075);
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.085);
      osc.connect(gain).connect(this.getSfxDest(ctx));
      osc.start(now);
      osc.stop(now + 0.09);
    }
  }

  // ==================== HERO-SPECIFIC SFX (ALL 16 HEROES) ====================

  // --- 1. RONIN ---
  public playSkillE(): void {
    if (this.tryPlayCustom('ronin/skill_e', 0.7, 0.05, { channel: 'skill_e', maxDurationSec: 0.75 })) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const noise = ctx.createBufferSource();
    noise.buffer = this.createNoiseBuffer(ctx, 0.38);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(320, now);
    bp.frequency.exponentialRampToValueAtTime(2200, now + 0.1);
    bp.frequency.exponentialRampToValueAtTime(420, now + 0.36);
    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.01, now);
    nGain.gain.linearRampToValueAtTime(0.28, now + 0.08);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
    noise.connect(bp).connect(nGain).connect(this.getSfxDest(ctx));
    this.registerHandle(ctx, 'skill_e', nGain, [noise], undefined, true);
    noise.start(now);
    noise.stop(now + 0.38);
  }

  public playUltimateCharge(): void {
    const ctx = this.ensureContext();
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
    osc.connect(lp).connect(gain).connect(this.getSfxDest(ctx));
    this.registerHandle(ctx, 'skill_q', gain, [osc], undefined, false);
    osc.start(now);
    osc.stop(now + 0.45);
  }

  public playUltimateBlast(): void {
    if (this.tryPlayCustom('ronin/ult_blast', 0.8, 0.04, { channel: 'skill_q', maxDurationSec: 1.4 })) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const sub = ctx.createOscillator();
    const subGain = ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(130, now);
    sub.frequency.exponentialRampToValueAtTime(28, now + 0.7);
    subGain.gain.setValueAtTime(0.42, now);
    subGain.gain.exponentialRampToValueAtTime(0.001, now + 0.75);
    sub.connect(subGain).connect(this.getSfxDest(ctx));
    this.registerHandle(ctx, 'skill_q', subGain, [sub], undefined, false);
    sub.start(now);
    sub.stop(now + 0.76);
  }

  public playSwordSummon(): void {
    if (this.tryPlayCustom('ronin/sword_summon', 0.72, 0.04, { channel: 'skill_q', maxDurationSec: 1.5 })) return;
    const ctx = this.ensureContext();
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
      osc.connect(gain).connect(this.getSfxDest(ctx));
      osc.start(now + idx * 0.04);
      osc.stop(now + idx * 0.04 + 0.3);
    }
  }

  // --- 2. ALKONE ---
  public playAlkoneStab(heavy = false): void {
    if (this.tryPlayCustom('alkone/stab', heavy ? 0.72 : 0.58, 0.08, { channel: 'action' })) return;
    const ctx = this.ensureContext();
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
    osc.connect(hp).connect(gain).connect(this.getSfxDest(ctx));
    this.registerHandle(ctx, 'action', gain, [osc], undefined, true);
    osc.start(now);
    osc.stop(now + dur);
  }

  public playDaggerThrow(): void {
    if (this.tryPlayCustom('alkone/dagger_throw', 0.65, 0.07, { channel: 'skill_e', maxDurationSec: 0.65 })) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(1650, now);
    osc.frequency.exponentialRampToValueAtTime(520, now + 0.13);
    gain.gain.setValueAtTime(0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    osc.connect(gain).connect(this.getSfxDest(ctx));
    this.registerHandle(ctx, 'skill_e', gain, [osc], undefined, true);
    osc.start(now);
    osc.stop(now + 0.15);
  }

  public playBlink(): void {
    if (this.tryPlayCustom('alkone/blink', 0.65, 0.06, { channel: 'skill_r', maxDurationSec: 0.5 })) return;
    const ctx = this.ensureContext();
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
    osc.connect(lp).connect(gain).connect(this.getSfxDest(ctx));
    this.registerHandle(ctx, 'skill_r', gain, [osc], undefined, true);
    osc.start(now);
    osc.stop(now + 0.13);
  }

  public playAlkoneBloodRage(): void {
    if (this.tryPlayCustom('alkone/blood_rage', 0.8, 0.03, { channel: 'skill_q', maxDurationSec: 1.5 })) return;
    const ctx = this.ensureContext();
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
    osc.connect(gain).connect(this.getSfxDest(ctx));
    this.registerHandle(ctx, 'skill_q', gain, [osc], undefined, true);
    osc.start(now);
    osc.stop(now + 0.57);
  }

  // --- 3. DENRAI ---
  public playGunshot(heavy = false): void {
    if (
      this.tryPlayCustom(heavy ? 'denrai/shoot_crit' : 'denrai/shoot', heavy ? 0.78 : 0.62, 0.06, {
        channel: 'action',
        replaceChannel: false,
        maxDurationSec: 0.7,
      })
    ) {
      return;
    }
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const dur = heavy ? 0.34 : 0.19;
    const noise = ctx.createBufferSource();
    noise.buffer = this.createNoiseBuffer(ctx, dur);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(heavy ? 1400 : 1900, now);
    bp.frequency.exponentialRampToValueAtTime(280, now + dur);
    bp.Q.value = 1.2;
    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(heavy ? 0.36 : 0.24, now);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    noise.connect(bp).connect(nGain).connect(this.getSfxDest(ctx));
    this.registerHandle(ctx, 'action', nGain, [noise], undefined, false);
    noise.start(now);
    noise.stop(now + dur);
  }

  public playCoinToss(): void {
    if (this.tryPlayCustom('denrai/coin_toss', 0.62, 0.05, { channel: 'skill_e', maxDurationSec: 0.75 })) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    for (const freq of [2950, 4420]) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.09, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.34);
      osc.connect(gain).connect(this.getSfxDest(ctx));
      osc.start(now);
      osc.stop(now + 0.36);
    }
  }

  public playCoinRicochet(): void {
    if (this.tryPlayCustom('denrai/coin_ricochet', 0.75, 0.05, { channel: 'hit', replaceChannel: false })) return;
    const ctx = this.ensureContext();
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
      osc.connect(gain).connect(this.getSfxDest(ctx));
      osc.start(now);
      osc.stop(now + 0.38);
    }
  }

  public playHighNoonBell(): void {
    if (this.tryPlayCustom('denrai/high_noon_bell', 0.8, 0.02, { channel: 'skill_q', maxDurationSec: 1.9 })) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    for (const freq of [220, 440, 659.25]) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(freq === 220 ? 0.22 : 0.1, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 1.1);
      osc.connect(gain).connect(this.getSfxDest(ctx));
      this.registerHandle(ctx, 'skill_q', gain, [osc], undefined, false);
      osc.start(now);
      osc.stop(now + 1.12);
    }
  }

  // --- 4. CHIND ---
  public playChainWhip(heavy = false): void {
    if (this.tryPlayCustom('chind/chain_whip', heavy ? 0.72 : 0.6, 0.06, { channel: 'action' })) return;
    const ctx = this.ensureContext();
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
      osc.connect(gain).connect(this.getSfxDest(ctx));
      osc.start(t);
      osc.stop(t + 0.06);
    }
  }

  public playFireSpear(): void {
    if (this.tryPlayCustom('chind/fire_spear', 0.82, 0.04, { channel: 'skill_e', maxDurationSec: 1.1 })) return;
    this.playSkillE();
  }

  public playSakuraBurst(): void {
    if (this.tryPlayCustom('chind/sakura_sub', 0.76, 0.04, { channel: 'skill_q', maxDurationSec: 1.2 })) return;
    const ctx = this.ensureContext();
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
      osc.connect(gain).connect(this.getSfxDest(ctx));
      osc.start(t);
      osc.stop(t + 0.47);
    }
  }

  public playChindPetalSlash(): void {
    if (this.tryPlayCustom('chind/petal_slash', 0.72, 0.08, { channel: 'action' })) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(1480, now);
    osc.frequency.exponentialRampToValueAtTime(420, now + 0.14);
    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
    osc.connect(gain).connect(this.getSfxDest(ctx));
    this.registerHandle(ctx, 'action', gain, [osc], undefined, true);
    osc.start(now);
    osc.stop(now + 0.16);
  }

  public playGrabThrow(): void {
    if (this.tryPlayCustom('chind/grab_throw', 0.72, 0.05, { channel: 'skill_r', maxDurationSec: 0.7 })) return;
    this.playHit(true);
  }

  // --- 5. AETHER ---
  public playPouchThrow(): void {
    if (this.tryPlayCustom('aether/pouch_throw', 0.62, 0.07, { channel: 'action', replaceChannel: false })) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(1180, now + 0.14);
    gain.gain.setValueAtTime(0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    osc.connect(gain).connect(this.getSfxDest(ctx));
    this.registerHandle(ctx, 'action', gain, [osc], undefined, false);
    osc.start(now);
    osc.stop(now + 0.19);
  }

  public playLightningBeam(): void {
    if (
      this.tryPlayCustom('aether/lightning_beam', 0.68, 0.04, {
        channel: 'channel_loop',
        replaceChannel: true,
        maxDurationSec: 5.8,
      })
    ) {
      return;
    }
    const ctx = this.ensureContext();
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
    osc.connect(bp).connect(gain).connect(this.getSfxDest(ctx));
    this.registerHandle(ctx, 'channel_loop', gain, [osc], undefined, true);
    osc.start(now);
    osc.stop(now + dur);
  }

  public playStaffSlam(): void {
    if (this.tryPlayCustom('aether/staff_slam', 0.85, 0.03, { channel: 'skill_q', maxDurationSec: 1.5 })) return;
    this.playHighNoonBell();
  }

  public playThunderStrike(): void {
    if (
      this.tryPlayCustom('aether/thunder_strike', 0.78, 0.08, {
        channel: 'hit',
        replaceChannel: false,
        maxDurationSec: 1.2,
      })
    ) {
      return;
    }
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const dur = 0.34;
    const noise = ctx.createBufferSource();
    noise.buffer = this.createNoiseBuffer(ctx, dur);
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(3400, now);
    lp.frequency.exponentialRampToValueAtTime(240, now + dur);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.32, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    noise.connect(lp).connect(gain).connect(this.getSfxDest(ctx));
    this.registerHandle(ctx, 'hit', gain, [noise], undefined, false);
    noise.start(now);
    noise.stop(now + dur);
  }

  // --- 6. KAZETSU ---
  public playKazetsuWindSlash(heavy = false): void {
    if (this.tryPlayCustom('kazetsu/wind_slash', heavy ? 0.7 : 0.56, 0.09, { channel: 'action' })) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const dur = heavy ? 0.22 : 0.14;
    const noise = ctx.createBufferSource();
    noise.buffer = this.createNoiseBuffer(ctx, dur);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(heavy ? 1800 : 2200, now);
    bp.frequency.exponentialRampToValueAtTime(750, now + dur);
    bp.Q.value = 3.2;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(heavy ? 0.22 : 0.15, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    noise.connect(bp).connect(gain).connect(this.getSfxDest(ctx));
    this.registerHandle(ctx, 'action', gain, [noise], undefined, true);
    noise.start(now);
    noise.stop(now + dur);
  }

  public playKazetsuWindDash(): void {
    if (this.tryPlayCustom('kazetsu/wind_dash', 0.68, 0.07, { channel: 'skill_e', maxDurationSec: 0.7 })) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const dur = 0.26;
    const noise = ctx.createBufferSource();
    noise.buffer = this.createNoiseBuffer(ctx, dur);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1100, now);
    bp.frequency.exponentialRampToValueAtTime(2800, now + 0.1);
    bp.frequency.exponentialRampToValueAtTime(600, now + dur);
    bp.Q.value = 2.0;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.22, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    noise.connect(bp).connect(gain).connect(this.getSfxDest(ctx));
    this.registerHandle(ctx, 'skill_e', gain, [noise], undefined, true);
    noise.start(now);
    noise.stop(now + dur);
  }

  public playKazetsuTyphoon(): void {
    if (this.tryPlayCustom('kazetsu/typhoon_q', 0.82, 0.04, { channel: 'skill_q', maxDurationSec: 2.2 })) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const dur = 0.75;
    const noise = ctx.createBufferSource();
    noise.buffer = this.createNoiseBuffer(ctx, dur);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(420, now);
    bp.frequency.exponentialRampToValueAtTime(1900, now + 0.35);
    bp.frequency.exponentialRampToValueAtTime(480, now + dur);
    bp.Q.value = 1.6;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.26, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    noise.connect(bp).connect(gain).connect(this.getSfxDest(ctx));
    this.registerHandle(ctx, 'skill_q', gain, [noise], undefined, true);
    noise.start(now);
    noise.stop(now + dur);
  }

  // --- 7. G-NYX ---
  public playGNyxThreadWhip(heavy = false): void {
    if (this.tryPlayCustom('gnyx/thread_whip', heavy ? 0.68 : 0.56, 0.07, { channel: 'action' })) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(heavy ? 1240 : 1580, now);
    osc.frequency.exponentialRampToValueAtTime(460, now + 0.14);
    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
    osc.connect(gain).connect(this.getSfxDest(ctx));
    this.registerHandle(ctx, 'action', gain, [osc], undefined, true);
    osc.start(now);
    osc.stop(now + 0.16);
  }

  public playGNyxPuppetYank(): void {
    if (this.tryPlayCustom('gnyx/puppet_yank', 0.72, 0.06, { channel: 'skill_e', maxDurationSec: 0.75 })) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(420, now);
    osc.frequency.exponentialRampToValueAtTime(1680, now + 0.18);
    gain.gain.setValueAtTime(0.17, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
    osc.connect(gain).connect(this.getSfxDest(ctx));
    this.registerHandle(ctx, 'skill_e', gain, [osc], undefined, true);
    osc.start(now);
    osc.stop(now + 0.21);
  }

  public playGNyxStageQ(): void {
    if (this.tryPlayCustom('gnyx/stage_q', 0.8, 0.03, { channel: 'skill_q', maxDurationSec: 4.0 })) return;
    const ctx = this.ensureContext();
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
      osc.connect(gain).connect(this.getSfxDest(ctx));
      osc.start(t);
      osc.stop(t + 0.44);
    }
  }

  // --- 8. JURAEN ---
  public playJuraenLance(heavy = false): void {
    if (this.tryPlayCustom('juraen/lance_thrust', heavy ? 0.72 : 0.6, 0.06, { channel: 'action' })) return;
    const ctx = this.ensureContext();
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
    osc.connect(lp).connect(gain).connect(this.getSfxDest(ctx));
    this.registerHandle(ctx, 'action', gain, [osc], undefined, true);
    osc.start(now);
    osc.stop(now + dur);
  }

  public playJuraenDagger(): void {
    if (this.tryPlayCustom('juraen/dagger_slash', 0.58, 0.08, { channel: 'action' })) return;
    this.playAlkoneStab(false);
  }

  public playJuraenPressureShot(heavy = false): void {
    if (
      this.tryPlayCustom('juraen/pressure_shot', heavy ? 0.78 : 0.64, 0.06, {
        channel: 'action',
        replaceChannel: false,
      })
    ) {
      return;
    }
    const ctx = this.ensureContext();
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
    osc.connect(lp).connect(gain).connect(this.getSfxDest(ctx));
    this.registerHandle(ctx, 'action', gain, [osc], undefined, false);
    osc.start(now);
    osc.stop(now + dur);
  }

  public playJuraenTransform(): void {
    if (this.tryPlayCustom('juraen/transform', 0.68, 0.04, { channel: 'skill_r', maxDurationSec: 0.55 })) return;
    const ctx = this.ensureContext();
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
      osc.connect(gain).connect(this.getSfxDest(ctx));
      osc.start(t);
      osc.stop(t + 0.08);
    }
  }

  public playJuraenHookBlast(): void {
    if (this.tryPlayCustom('juraen/hook_blast', 0.78, 0.05, { channel: 'skill_e', maxDurationSec: 1.1 })) return;
    this.playJuraenPressureShot(true);
  }

  public playJuraenSpearQ(): void {
    if (this.tryPlayCustom('juraen/twin_cannon_q', 0.82, 0.04, { channel: 'skill_q', maxDurationSec: 1.5 })) return;
    this.playJuraenPressureShot(true);
  }

  // --- 9. MUJINKAFU ---
  public playMujinkafuVoidSlash(heavy = false): void {
    if (this.tryPlayCustom('mujinkafu/void_slash', heavy ? 0.68 : 0.54, 0.09, { channel: 'action' })) return;
    const ctx = this.ensureContext();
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
    osc.connect(gain).connect(this.getSfxDest(ctx));
    this.registerHandle(ctx, 'action', gain, [osc], undefined, true);
    osc.start(now);
    osc.stop(now + dur);
  }

  public playMujinkafuSheathe(): void {
    if (this.tryPlayCustom('mujinkafu/sheathe_click', 0.78, 0.03, { channel: 'skill_r', maxDurationSec: 0.9 })) return;
    const ctx = this.ensureContext();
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
      osc.connect(gain).connect(this.getSfxDest(ctx));
      osc.start(now);
      osc.stop(now + 0.19);
    }
  }

  public playMujinkafuVoidStep(): void {
    if (this.tryPlayCustom('mujinkafu/void_step_e', 0.7, 0.05, { channel: 'skill_e', maxDurationSec: 0.7 })) return;
    this.playMujinkafuVoidSlash(true);
  }

  public playMujinkafuUltQ(): void {
    if (this.tryPlayCustom('mujinkafu/void_ult_q', 0.84, 0.03, { channel: 'skill_q', maxDurationSec: 3.7 })) return;
    this.playMujinkafuSheathe();
    this.playUltimateBlast();
  }

  // --- 10. TAKAYO ---
  public playTakayoPunch(heavy = false): void {
    if (this.tryPlayCustom('takayo/punch', heavy ? 0.76 : 0.64, 0.06, { channel: 'action' })) return;
    const ctx = this.ensureContext();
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
    osc.connect(gain).connect(this.getSfxDest(ctx));
    this.registerHandle(ctx, 'action', gain, [osc], undefined, true);
    osc.start(now);
    osc.stop(now + dur);
  }

  public playTakayoGrabSlam(): void {
    if (this.tryPlayCustom('takayo/grab_slam', 0.78, 0.05, { channel: 'skill_e', maxDurationSec: 0.9 })) return;
    this.playTakayoPunch(true);
  }

  public playTakayoMissile(): void {
    if (
      this.tryPlayCustom('takayo/missile', 0.65, 0.1, {
        channel: 'channel_loop',
        replaceChannel: false,
        maxDurationSec: 0.65,
      })
    ) {
      return;
    }
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(160, now + 0.16);
    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.17);
    osc.connect(gain).connect(this.getSfxDest(ctx));
    this.registerHandle(ctx, 'channel_loop', gain, [osc], undefined, false);
    osc.start(now);
    osc.stop(now + 0.18);
  }

  public playTakayoRobotRoar(): void {
    if (this.tryPlayCustom('takayo/robot_roar', 0.85, 0.03, { channel: 'skill_q', maxDurationSec: 1.6 })) return;
    const ctx = this.ensureContext();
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
    osc.connect(lp).connect(gain).connect(this.getSfxDest(ctx));
    this.registerHandle(ctx, 'skill_q', gain, [osc], undefined, true);
    osc.start(now);
    osc.stop(now + 0.6);
  }

  // --- 11. OCEANOR ---
  public playOceanorTridentSlash(heavy = false): void {
    if (this.tryPlayCustom('oceanor/trident_slash', heavy ? 0.7 : 0.58, 0.07, { channel: 'action' })) return;
    this.playOceanorSplash();
  }

  public playOceanorLightning(): void {
    if (this.tryPlayCustom('oceanor/ocean_lightning', 0.78, 0.05, { channel: 'skill_e', maxDurationSec: 0.9 })) return;
    const ctx = this.ensureContext();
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
    osc.connect(gain).connect(this.getSfxDest(ctx));
    this.registerHandle(ctx, 'skill_e', gain, [osc], undefined, true);
    osc.start(now);
    osc.stop(now + dur);
  }

  public playOceanorSharkRoar(): void {
    if (this.tryPlayCustom('oceanor/shark_roar', 0.85, 0.04, { channel: 'skill_q', maxDurationSec: 1.8 })) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(190, now);
    osc.frequency.exponentialRampToValueAtTime(58, now + 0.42);
    gain.gain.setValueAtTime(0.24, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
    osc.connect(gain).connect(this.getSfxDest(ctx));
    this.registerHandle(ctx, 'skill_q', gain, [osc], undefined, true);
    osc.start(now);
    osc.stop(now + 0.46);
  }

  public playOceanorSplash(): void {
    if (this.tryPlayCustom('oceanor/splash', 0.65, 0.1, { channel: 'action', replaceChannel: false })) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const dur = 0.24;
    const noise = ctx.createBufferSource();
    noise.buffer = this.createNoiseBuffer(ctx, dur);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1800, now);
    bp.frequency.exponentialRampToValueAtTime(500, now + dur);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    noise.connect(bp).connect(gain).connect(this.getSfxDest(ctx));
    this.registerHandle(ctx, 'action', gain, [noise], undefined, false);
    noise.start(now);
    noise.stop(now + dur);
  }

  // --- 12. HUYIYANG ---
  public playFirecrackerPop(big = false): void {
    if (
      this.tryPlayCustom('huyiyang/cracker_pop', big ? 0.82 : 0.6, 0.12, {
        channel: big ? 'skill_e' : 'action',
        replaceChannel: false,
        maxDurationSec: 0.7,
      })
    ) {
      return;
    }
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const dur = big ? 0.22 : 0.09;
    const noise = ctx.createBufferSource();
    noise.buffer = this.createNoiseBuffer(ctx, dur);
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.setValueAtTime(big ? 450 : 1200, now);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(big ? 0.34 : 0.22, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    noise.connect(hp).connect(gain).connect(this.getSfxDest(ctx));
    this.registerHandle(ctx, big ? 'skill_e' : 'action', gain, [noise], undefined, false);
    noise.start(now);
    noise.stop(now + dur);
  }

  public playFireworkLaunch(): void {
    if (this.tryPlayCustom('huyiyang/firework_launch', 0.75, 0.04, { channel: 'skill_q', maxDurationSec: 1.2 })) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(340, now);
    osc.frequency.exponentialRampToValueAtTime(1650, now + 0.34);
    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
    osc.connect(gain).connect(this.getSfxDest(ctx));
    this.registerHandle(ctx, 'skill_q', gain, [osc], undefined, true);
    osc.start(now);
    osc.stop(now + 0.37);
  }

  public playFireworkBurst(): void {
    if (
      this.tryPlayCustom('huyiyang/firework_burst', 0.82, 0.08, {
        channel: 'skill_q',
        replaceChannel: false,
        maxDurationSec: 1.0,
      })
    ) {
      return;
    }
    this.playFirecrackerPop(true);
  }

  // --- 13. KENSEI ---
  public playKenseiNodachi(heavy = false): void {
    if (this.tryPlayCustom('kensei/nodachi_slash', heavy ? 0.72 : 0.6, 0.07, { channel: 'action' })) return;
    const ctx = this.ensureContext();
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
    osc.connect(gain).connect(this.getSfxDest(ctx));
    this.registerHandle(ctx, 'action', gain, [osc], undefined, true);
    osc.start(now);
    osc.stop(now + dur);
  }

  public playKenseiVacuumSlash(heavy = false): void {
    if (this.tryPlayCustom('kensei/vacuum_slash', heavy ? 0.78 : 0.65, 0.06, { channel: 'skill_e', maxDurationSec: 0.8 })) return;
    this.playKenseiNodachi(true);
  }

  public playKenseiParry(): void {
    if (this.tryPlayCustom('kensei/parry_clang', 0.88, 0.03, { channel: 'skill_e', maxDurationSec: 0.9 })) return;
    const ctx = this.ensureContext();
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
      osc.connect(gain).connect(this.getSfxDest(ctx));
      osc.start(now);
      osc.stop(now + 0.45);
    }
  }

  public playKenseiDomain(): void {
    if (this.tryPlayCustom('kensei/domain_open', 0.82, 0.03, { channel: 'skill_q', maxDurationSec: 4.5 })) return;
    this.playKenseiParry();
  }

  // --- 14. CHRONOS ---
  public playChronosCast(): void {
    if (this.tryPlayCustom('chronos/sand_cast', 0.65, 0.08, { channel: 'action', replaceChannel: false })) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(980, now);
    osc.frequency.exponentialRampToValueAtTime(420, now + 0.16);
    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.17);
    osc.connect(gain).connect(this.getSfxDest(ctx));
    this.registerHandle(ctx, 'action', gain, [osc], undefined, false);
    osc.start(now);
    osc.stop(now + 0.18);
  }

  public playChronosRewind(): void {
    if (this.tryPlayCustom('chronos/rewind', 0.8, 0.04, { channel: 'skill_e', maxDurationSec: 1.0 })) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(240, now);
    osc.frequency.exponentialRampToValueAtTime(1480, now + 0.26);
    gain.gain.setValueAtTime(0.16, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
    osc.connect(gain).connect(this.getSfxDest(ctx));
    this.registerHandle(ctx, 'skill_e', gain, [osc], undefined, true);
    osc.start(now);
    osc.stop(now + 0.29);
  }

  public playChronosTimeStop(): void {
    if (this.tryPlayCustom('chronos/time_stop', 0.88, 0.02, { channel: 'skill_q', maxDurationSec: 3.5 })) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(420, now);
    osc.frequency.exponentialRampToValueAtTime(46, now + 0.55);
    gain.gain.setValueAtTime(0.32, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.58);
    osc.connect(gain).connect(this.getSfxDest(ctx));
    this.registerHandle(ctx, 'skill_q', gain, [osc], undefined, true);
    osc.start(now);
    osc.stop(now + 0.6);
  }

  public playChronosShatter(): void {
    if (this.tryPlayCustom('chronos/time_shatter', 0.88, 0.03, { channel: 'skill_q', maxDurationSec: 1.2 })) return;
    this.playKenseiParry();
  }

  // --- 15. NAGOZAE ---
  public playNagozaeShadowSlash(heavy = false): void {
    if (this.tryPlayCustom('nagozae/shadow_slash', heavy ? 0.72 : 0.58, 0.08, { channel: 'action' })) return;
    const ctx = this.ensureContext();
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
    osc.connect(gain).connect(this.getSfxDest(ctx));
    this.registerHandle(ctx, 'action', gain, [osc], undefined, true);
    osc.start(now);
    osc.stop(now + dur);
  }

  public playNagozaeKunai(): void {
    if (this.tryPlayCustom('nagozae/kunai', 0.62, 0.1, { channel: 'action', replaceChannel: false })) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(1850, now);
    osc.frequency.exponentialRampToValueAtTime(620, now + 0.08);
    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    osc.connect(gain).connect(this.getSfxDest(ctx));
    this.registerHandle(ctx, 'action', gain, [osc], undefined, false);
    osc.start(now);
    osc.stop(now + 0.1);
  }

  public playNagozaeSwap(): void {
    if (this.tryPlayCustom('nagozae/shadow_swap', 0.72, 0.06, { channel: 'skill_e', maxDurationSec: 0.8 })) return;
    this.playDash(true);
  }

  public playNagozaeUlt(): void {
    if (this.tryPlayCustom('nagozae/shadow_ult', 0.82, 0.04, { channel: 'skill_q', maxDurationSec: 1.8 })) return;
    this.playNagozaeShadowSlash(true);
  }

  // --- 16. ZHIMING ---
  public playZhiMingSwordSlash(heavy = false): void {
    if (this.tryPlayCustom('zhiming/sword_slash', heavy ? 0.7 : 0.58, 0.08, { channel: 'action' })) return;
    const ctx = this.ensureContext();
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
    osc.connect(gain).connect(this.getSfxDest(ctx));
    this.registerHandle(ctx, 'action', gain, [osc], undefined, true);
    osc.start(now);
    osc.stop(now + dur);
  }

  public playZhiMingBreath(): void {
    if (
      this.tryPlayCustom('zhiming/dragon_breath', 0.78, 0.05, {
        channel: 'channel_loop',
        replaceChannel: true,
        maxDurationSec: 1.45,
      })
    ) {
      return;
    }
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const dur = 0.75;
    const noise = ctx.createBufferSource();
    noise.buffer = this.createNoiseBuffer(ctx, dur);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(520, now);
    bp.frequency.exponentialRampToValueAtTime(1150, now + 0.25);
    bp.frequency.exponentialRampToValueAtTime(340, now + dur);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.24, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    noise.connect(bp).connect(gain).connect(this.getSfxDest(ctx));
    this.registerHandle(ctx, 'channel_loop', gain, [noise], undefined, true);
    noise.start(now);
    noise.stop(now + dur);
  }

  public playZhiMingIgnite(): void {
    if (this.tryPlayCustom('zhiming/wine_ignite', 0.8, 0.06, { channel: 'hit', replaceChannel: false })) return;
    this.playFirecrackerPop(true);
  }

  public playZhiMingDragonRoar(): void {
    if (this.tryPlayCustom('zhiming/dragon_roar', 0.9, 0.03, { channel: 'skill_q', maxDurationSec: 2.2 })) return;
    const ctx = this.ensureContext();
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
    osc.connect(lp).connect(gain).connect(this.getSfxDest(ctx));
    this.registerHandle(ctx, 'skill_q', gain, [osc], undefined, true);
    osc.start(now);
    osc.stop(now + 0.7);
  }

  // ==================== UNIFIED HERO DISPATCHERS (NO MORE SHARED RONIN SLASHES!) ====================

  public playHeroBasicAttack(heroId: CharacterId, heavy = false, comboStep = 1, maxDurationSec?: number): void {
    const opts: PlayOptions = { channel: 'action', maxDurationSec, replaceChannel: true };
    switch (heroId) {
      case 'alkone':
        this.playAlkoneStab(heavy);
        break;
      case 'denrai':
        this.playGunshot(heavy);
        break;
      case 'chind':
        this.playChainWhip(heavy);
        break;
      case 'aether':
        this.playPouchThrow();
        break;
      case 'kazetsu':
        this.playKazetsuWindSlash(heavy);
        break;
      case 'gnyx':
        this.playGNyxThreadWhip(heavy);
        break;
      case 'juraen':
        this.playJuraenLance(heavy);
        break;
      case 'mujinkafu':
        this.playMujinkafuVoidSlash(heavy);
        break;
      case 'takayo':
        this.playTakayoPunch(heavy);
        break;
      case 'oceanor':
        this.playOceanorTridentSlash(heavy);
        break;
      case 'huyiyang':
        this.playFirecrackerPop(heavy);
        break;
      case 'kensei':
        this.playKenseiNodachi(heavy);
        break;
      case 'chronos':
        this.playChronosCast();
        break;
      case 'nagozae':
        this.playNagozaeShadowSlash(heavy);
        break;
      case 'zhiming':
        this.playZhiMingSwordSlash(heavy);
        break;
      case 'tfuneon':
        this.playSwatShieldSlam(heavy);
        break;
      case 'veldris':
        this.playSwatRifle(heavy);
        break;
      case 'ronin':
      default:
        this.playSlash(heavy ? 5 : comboStep, opts);
        break;
    }
  }

  public playHeroBurst(heroId: CharacterId): void {
    switch (heroId) {
      case 'alkone':
        this.playAlkoneBloodRage();
        break;
      case 'denrai':
        this.playHighNoonBell();
        break;
      case 'chind':
        this.playSakuraBurst();
        break;
      case 'aether':
        this.playStaffSlam();
        break;
      case 'kazetsu':
        this.playKazetsuTyphoon();
        break;
      case 'gnyx':
        this.playGNyxStageQ();
        break;
      case 'juraen':
        this.playJuraenSpearQ();
        break;
      case 'mujinkafu':
        this.playMujinkafuUltQ();
        break;
      case 'takayo':
        this.playTakayoRobotRoar();
        break;
      case 'oceanor':
        this.playOceanorSharkRoar();
        break;
      case 'huyiyang':
        this.playFireworkBurst();
        break;
      case 'kensei':
        this.playKenseiDomain();
        break;
      case 'chronos':
        this.playChronosShatter();
        break;
      case 'nagozae':
        this.playNagozaeUlt();
        break;
      case 'zhiming':
        this.playZhiMingDragonRoar();
        break;
      case 'tfuneon':
        this.playSwatShieldSlam(true);
        break;
      case 'veldris':
        this.playStaffSlam();
        break;
      case 'ronin':
      default:
        this.playUltimateBlast();
        break;
    }
  }

  // --- TFUNEON SWAT 100% Procedural Web Audio Synth (No external audio files required!) ---

  public playSwatRifle(heavy = false): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const dur = heavy ? 0.2 : 0.14;
    const noise = ctx.createBufferSource();
    noise.buffer = this.createNoiseBuffer(ctx, dur);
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

  public playSwatSmg(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const dur = 0.065;
    const noise = ctx.createBufferSource();
    noise.buffer = this.createNoiseBuffer(ctx, dur);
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

  public playSwatShieldSlam(heavy = true): void {
    const ctx = this.ensureContext();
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

  public playSwatTaser(): void {
    const ctx = this.ensureContext();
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

  public playSwatReload(): void {
    const ctx = this.ensureContext();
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

  public playWallCrash(shattered: boolean): void {
    const ctx = this.ensureContext();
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

  public playStyleUp(gradeIdx: number): void {
    const ctx = this.ensureContext();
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

  public playFinisherCut(climax: boolean): void {
    const ctx = this.ensureContext();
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
}

export const sound = new SoundEngine();
