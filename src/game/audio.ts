import bundledSfxUrls from 'virtual:public-sfx';
import { publicUrl } from '../utils/publicUrl';
import { CharacterId } from './types';
import type { SonLamId } from './heroes/sonLamAttacks';
import type { HeroSfxHost } from './audio/heroSfxTypes';
import { playSkillE as w0_playSkillE, playUltimateCharge as w0_playUltimateCharge, playUltimateBlast as w0_playUltimateBlast, playSwordSummon as w0_playSwordSummon, playAlkoneStab as w0_playAlkoneStab, playDaggerThrow as w0_playDaggerThrow, playBlink as w0_playBlink, playAlkoneBloodRage as w0_playAlkoneBloodRage, playGunshot as w0_playGunshot, playCoinToss as w0_playCoinToss, playCoinRicochet as w0_playCoinRicochet, playHighNoonBell as w0_playHighNoonBell, playChainWhip as w0_playChainWhip, playFireSpear as w0_playFireSpear, playSakuraBurst as w0_playSakuraBurst, playChindPetalSlash as w0_playChindPetalSlash, playGrabThrow as w0_playGrabThrow, playPouchThrow as w0_playPouchThrow, playLightningBeam as w0_playLightningBeam, playStaffSlam as w0_playStaffSlam, playThunderStrike as w0_playThunderStrike } from './audio/heroSfxWave0';
import { playKazetsuWindSlash as w1_playKazetsuWindSlash, playKazetsuWindDash as w1_playKazetsuWindDash, playKazetsuTyphoon as w1_playKazetsuTyphoon, playGNyxThreadWhip as w1_playGNyxThreadWhip, playGNyxPuppetYank as w1_playGNyxPuppetYank, playGNyxStageQ as w1_playGNyxStageQ, playJuraenLance as w1_playJuraenLance, playJuraenDagger as w1_playJuraenDagger, playJuraenPressureShot as w1_playJuraenPressureShot, playJuraenTransform as w1_playJuraenTransform, playJuraenHookBlast as w1_playJuraenHookBlast, playJuraenSpearQ as w1_playJuraenSpearQ, playMujinkafuVoidSlash as w1_playMujinkafuVoidSlash, playMujinkafuSheathe as w1_playMujinkafuSheathe, playMujinkafuVoidStep as w1_playMujinkafuVoidStep, playMujinkafuUltQ as w1_playMujinkafuUltQ, playTakayoPunch as w1_playTakayoPunch, playTakayoGrabSlam as w1_playTakayoGrabSlam, playTakayoMissile as w1_playTakayoMissile, playTakayoRobotRoar as w1_playTakayoRobotRoar, playOceanorTridentSlash as w1_playOceanorTridentSlash, playOceanorLightning as w1_playOceanorLightning, playOceanorSharkRoar as w1_playOceanorSharkRoar, playOceanorSplash as w1_playOceanorSplash } from './audio/heroSfxWave1';
import { playFirecrackerPop as w2_playFirecrackerPop, playFireworkLaunch as w2_playFireworkLaunch, playFireworkBurst as w2_playFireworkBurst, playKenseiNodachi as w2_playKenseiNodachi, playKenseiVacuumSlash as w2_playKenseiVacuumSlash, playKenseiParry as w2_playKenseiParry, playKenseiDomain as w2_playKenseiDomain, playChronosCast as w2_playChronosCast, playChronosRewind as w2_playChronosRewind, playChronosTimeStop as w2_playChronosTimeStop, playChronosShatter as w2_playChronosShatter, playNagozaeShadowSlash as w2_playNagozaeShadowSlash, playNagozaeKunai as w2_playNagozaeKunai, playNagozaeSwap as w2_playNagozaeSwap, playNagozaeUlt as w2_playNagozaeUlt, playZhiMingSwordSlash as w2_playZhiMingSwordSlash, playZhiMingBreath as w2_playZhiMingBreath, playZhiMingIgnite as w2_playZhiMingIgnite, playZhiMingDragonRoar as w2_playZhiMingDragonRoar, playHeroBasicAttack as w2_playHeroBasicAttack, playHeroBurst as w2_playHeroBurst, playSwatRifle as w2_playSwatRifle, playSwatSmg as w2_playSwatSmg, playSwatShieldSlam as w2_playSwatShieldSlam, playSwatTaser as w2_playSwatTaser, playSwatReload as w2_playSwatReload, playWallCrash as w2_playWallCrash, playStyleUp as w2_playStyleUp, playFinisherCut as w2_playFinisherCut } from './audio/heroSfxWave2';
import { playStoryBlip as se_playStoryBlip, playStoryAdvance as se_playStoryAdvance, playStorySkip as se_playStorySkip, playStorySceneOpen as se_playStorySceneOpen, playBossDread as se_playBossDread, playEnemyWhisper as se_playEnemyWhisper, playAbyssRoar as se_playAbyssRoar, playEliteHorn as se_playEliteHorn, playEliteGuardBreak as se_playEliteGuardBreak, playElitePhaseCallout as se_playElitePhaseCallout, playEliteVictory as se_playEliteVictory, type StoryBlipSpeaker } from './audio/storyEliteSfx';

export type SoundKey =
  | 'story/blip_hero'
  | 'story/blip_narrator'
  | 'story/blip_boss'
  | 'story/blip_eclipse'
  | 'story/advance'
  | 'story/skip'
  | 'story/scene_open'
  | 'story/boss_dread'
  | 'story/enemy_whisper'
  | 'story/abyss_roar'
  | 'elite/horn'
  | 'elite/guard_break'
  | 'elite/phase_callout'
  | 'elite/victory'
  | `${'centone' | 'boeshoko' | 'pilera' | 'mscapetank' | 'lortencha'}/${'basic' | 'skill_e' | 'skill_q' | 'passive'}`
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
  for (const rawUrl of bundledSfxUrls) {
    const key = rawUrl.slice('/audio/sfx/'.length).replace(/(?:_?[23])?\.(?:mp3|wav|ogg)$/i, '') as SoundKey;
    const url = publicUrl(rawUrl);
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
  private bgmDucked = false;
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
    const duckMult = this.bgmDucked ? 0.25 : this.bgmPaused ? 0.35 : 1;
    const target = this._muted || this.bgmMuted ? 0 : BGM_DEFAULT_VOLUME * duckMult;
    this.masterBgmGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.08);
  }

  public setDialogueDucking(ducked: boolean): void {
    this.bgmDucked = ducked;
    this.syncBgmGain();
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
        const res = await fetch(publicUrl('audio/bgm/tracks.json'));
        const ct = res.headers.get('content-type') || '';
        if (res.ok && ct.includes('application/json')) {
          const manifest = (await res.json()) as BgmManifest;
          if (manifest.bgm) {
            for (const scene of BGM_SCENES) {
              const list = manifest.bgm[scene];
              if (Array.isArray(list)) {
                this.bgmPoolByScene[scene] = list
                  .filter((x): x is string => typeof x === 'string' && x.trim().length > 0)
                  .map((file) => (file.startsWith('/') ? publicUrl(file) : publicUrl(`audio/bgm/${file}`)));
              }
            }
          }
          if (manifest.sfxVariants) {
            for (const [key, files] of Object.entries(manifest.sfxVariants)) {
              if (!Array.isArray(files)) continue;
              const urls = files
                .filter((x): x is string => typeof x === 'string' && x.trim().length > 0)
                .map((file) => (file.startsWith('/') ? publicUrl(file) : publicUrl(`audio/sfx/${file}`)));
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
      publicUrl(`audio/bgm/${scene}.mp3`),
      publicUrl(`audio/bgm/${scene} .mp3`),
      publicUrl(`audio/bgm/${scene}.ogg`),
      publicUrl(`audio/bgm/${scene}.wav`),
    ];
    for (let i = 1; i <= 5; i++) {
      candidates.push(publicUrl(`audio/bgm/${scene}_${i}.mp3`));
      candidates.push(publicUrl(`audio/bgm/${scene}${i}.mp3`));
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
      const base = publicUrl(`audio/sfx/${key}.mp3`);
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
    const base = publicUrl(`audio/sfx/${key}.mp3`);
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
    const baseUrl = publicUrl(`audio/sfx/${key}.mp3`);
    if (this.customBuffers.has(baseUrl)) return;
    this.customBuffers.set(baseUrl, 'loading');
    void this.loadCustomBufferForKey(key, baseUrl, ctx);
  }

  private async loadCustomBufferForKey(key: SoundKey, primaryUrl: string, ctx: AudioContext): Promise<void> {
    for (const ext of ['mp3', 'wav', 'ogg']) {
      const buffer = await this.fetchAudioBuffer(publicUrl(`audio/sfx/${key}.${ext}`), ctx);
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
    const urls = ['_2', '_3', '2', '3'].map((suffix) => publicUrl(`audio/sfx/${key}${suffix}.mp3`));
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

  public playSignature(
    hero: 'centone' | 'boeshoko' | 'pilera' | 'mscapetank' | 'lortencha',
    action: 'basic' | 'skill_e' | 'skill_q' | 'passive'
  ): void {
    const channel = action === 'basic' || action === 'passive' ? 'action' : action;
    if (this.tryPlayCustom(`${hero}/${action}`, 0.61, 0.035, { channel, maxDurationSec: 0.9 })) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;
    const ultimate = action === 'skill_q';
    const duration = ultimate ? 0.68 : action === 'skill_e' ? 0.34 : 0.17;

    if (hero === 'pilera' || hero === 'lortencha') {
      // Crystalline harmonic triad (Pilera) or hollow spirit-lantern bell chord (Lortencha)
      const baseFreq =
        hero === 'pilera'
          ? ultimate ? 523.25 : action === 'skill_e' ? 659.25 : 880
          : ultimate ? 392.0 : action === 'skill_e' ? 493.88 : 622.25;
      const ratios = hero === 'pilera' ? [1, 1.25, 1.5] : [1, 1.189, 1.5];
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(ultimate ? 0.11 : 0.068, t + 0.014);
      gain.gain.exponentialRampToValueAtTime(0.001, t + duration);
      gain.connect(this.getSfxDest(ctx));
      const notes = ratios.map((ratio) => {
        const note = ctx.createOscillator();
        note.type = hero === 'pilera' ? 'sine' : 'triangle';
        note.frequency.setValueAtTime(baseFreq * ratio, t);
        note.frequency.exponentialRampToValueAtTime(
          baseFreq * ratio * (hero === 'pilera' ? 1.06 : 0.92),
          t + duration
        );
        note.connect(gain);
        note.start(t);
        note.stop(t + duration);
        return note;
      });
      this.registerHandle(ctx, channel, gain, notes, duration, true);
      return;
    }

    if (hero === 'mscapetank') {
      // Heavy armored hydraulic lock, hex-shield chime, or deep siege-tank cannon/ignition boom
      const baseFreq = ultimate ? 96 : action === 'skill_e' ? 260 : 165;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(ultimate ? 0.16 : 0.095, t + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.001, t + duration);
      gain.connect(this.getSfxDest(ctx));
      const notes = [1, ultimate ? 2.0 : 1.48].map((ratio, idx) => {
        const note = ctx.createOscillator();
        note.type = idx === 0 ? 'sawtooth' : 'triangle';
        note.frequency.setValueAtTime(baseFreq * ratio, t);
        note.frequency.exponentialRampToValueAtTime(
          baseFreq * ratio * (action === 'skill_e' ? 1.32 : 0.42),
          t + duration
        );
        note.connect(gain);
        note.start(t);
        note.stop(t + duration);
        return note;
      });
      this.registerHandle(ctx, channel, gain, notes, duration, true);
      return;
    }

    const fork = hero === 'centone';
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

  private heroSfxHost: HeroSfxHost | null = null;
  private getHeroSfxHost(): HeroSfxHost {
    if (!this.heroSfxHost) {
      this.heroSfxHost = {
        ensureContext: (allowWhenMuted, resume) => this.ensureContext(allowWhenMuted, resume),
        getSfxDest: (ctx) => this.getSfxDest(ctx),
        createNoiseBuffer: (ctx, duration) => this.createNoiseBuffer(ctx, duration),
        registerHandle: (ctx, channel, gain, nodes, maxDurationSec, replaceChannel) => this.registerHandle(ctx, channel, gain, nodes, maxDurationSec, replaceChannel),
        tryPlayCustom: (key, volume, pitchJitter, options) => this.tryPlayCustom(key, volume, pitchJitter, options),
        playSlash: (comboStep, opts) => this.playSlash(comboStep, opts),
        playHit: (heavy) => this.playHit(heavy),
        playBlock: () => this.playBlock(),
        playGuardBreak: () => this.playGuardBreak(),
        playDash: (isDodge) => this.playDash(isDodge),
        playJump: () => this.playJump(),
        playPerfectDeflect: (streak) => this.playPerfectDeflect(streak),
        playUiClick: () => this.playUiClick(),
        playSignature: (hero, action) => this.playSignature(hero, action),
        playSonLam: (hero, action) => this.playSonLam(hero, action),
        playSkillE: () => this.playSkillE(),
        playUltimateCharge: () => this.playUltimateCharge(),
        playUltimateBlast: () => this.playUltimateBlast(),
        playSwordSummon: () => this.playSwordSummon(),
        playAlkoneStab: (heavy) => this.playAlkoneStab(heavy),
        playDaggerThrow: () => this.playDaggerThrow(),
        playBlink: () => this.playBlink(),
        playAlkoneBloodRage: () => this.playAlkoneBloodRage(),
        playGunshot: (heavy) => this.playGunshot(heavy),
        playCoinToss: () => this.playCoinToss(),
        playCoinRicochet: () => this.playCoinRicochet(),
        playHighNoonBell: () => this.playHighNoonBell(),
        playChainWhip: (heavy) => this.playChainWhip(heavy),
        playFireSpear: () => this.playFireSpear(),
        playSakuraBurst: () => this.playSakuraBurst(),
        playChindPetalSlash: () => this.playChindPetalSlash(),
        playGrabThrow: () => this.playGrabThrow(),
        playPouchThrow: () => this.playPouchThrow(),
        playLightningBeam: () => this.playLightningBeam(),
        playStaffSlam: () => this.playStaffSlam(),
        playThunderStrike: () => this.playThunderStrike(),
        playKazetsuWindSlash: (heavy) => this.playKazetsuWindSlash(heavy),
        playKazetsuWindDash: () => this.playKazetsuWindDash(),
        playKazetsuTyphoon: () => this.playKazetsuTyphoon(),
        playGNyxThreadWhip: (heavy) => this.playGNyxThreadWhip(heavy),
        playGNyxPuppetYank: () => this.playGNyxPuppetYank(),
        playGNyxStageQ: () => this.playGNyxStageQ(),
        playJuraenLance: (heavy) => this.playJuraenLance(heavy),
        playJuraenDagger: () => this.playJuraenDagger(),
        playJuraenPressureShot: (heavy) => this.playJuraenPressureShot(heavy),
        playJuraenTransform: () => this.playJuraenTransform(),
        playJuraenHookBlast: () => this.playJuraenHookBlast(),
        playJuraenSpearQ: () => this.playJuraenSpearQ(),
        playMujinkafuVoidSlash: (heavy) => this.playMujinkafuVoidSlash(heavy),
        playMujinkafuSheathe: () => this.playMujinkafuSheathe(),
        playMujinkafuVoidStep: () => this.playMujinkafuVoidStep(),
        playMujinkafuUltQ: () => this.playMujinkafuUltQ(),
        playTakayoPunch: (heavy) => this.playTakayoPunch(heavy),
        playTakayoGrabSlam: () => this.playTakayoGrabSlam(),
        playTakayoMissile: () => this.playTakayoMissile(),
        playTakayoRobotRoar: () => this.playTakayoRobotRoar(),
        playOceanorTridentSlash: (heavy) => this.playOceanorTridentSlash(heavy),
        playOceanorLightning: () => this.playOceanorLightning(),
        playOceanorSharkRoar: () => this.playOceanorSharkRoar(),
        playOceanorSplash: () => this.playOceanorSplash(),
        playFirecrackerPop: (big) => this.playFirecrackerPop(big),
        playFireworkLaunch: () => this.playFireworkLaunch(),
        playFireworkBurst: () => this.playFireworkBurst(),
        playKenseiNodachi: (heavy) => this.playKenseiNodachi(heavy),
        playKenseiVacuumSlash: (heavy) => this.playKenseiVacuumSlash(heavy),
        playKenseiParry: () => this.playKenseiParry(),
        playKenseiDomain: () => this.playKenseiDomain(),
        playChronosCast: () => this.playChronosCast(),
        playChronosRewind: () => this.playChronosRewind(),
        playChronosTimeStop: () => this.playChronosTimeStop(),
        playChronosShatter: () => this.playChronosShatter(),
        playNagozaeShadowSlash: (heavy) => this.playNagozaeShadowSlash(heavy),
        playNagozaeKunai: () => this.playNagozaeKunai(),
        playNagozaeSwap: () => this.playNagozaeSwap(),
        playNagozaeUlt: () => this.playNagozaeUlt(),
        playZhiMingSwordSlash: (heavy) => this.playZhiMingSwordSlash(heavy),
        playZhiMingBreath: () => this.playZhiMingBreath(),
        playZhiMingIgnite: () => this.playZhiMingIgnite(),
        playZhiMingDragonRoar: () => this.playZhiMingDragonRoar(),
        playSwatRifle: (heavy) => this.playSwatRifle(heavy),
        playSwatSmg: () => this.playSwatSmg(),
        playSwatShieldSlam: (heavy) => this.playSwatShieldSlam(heavy),
        playSwatTaser: () => this.playSwatTaser(),
        playSwatReload: () => this.playSwatReload(),
        playWallCrash: (shattered) => this.playWallCrash(shattered),
        playStyleUp: (gradeIdx) => this.playStyleUp(gradeIdx),
        playFinisherCut: (climax) => this.playFinisherCut(climax),
      };
    }
    return this.heroSfxHost;
  }

  // ==================== HERO-SPECIFIC SFX DELEGATORS ====================
  public playSkillE(): void { w0_playSkillE(this.getHeroSfxHost()); }
  public playUltimateCharge(): void { w0_playUltimateCharge(this.getHeroSfxHost()); }
  public playUltimateBlast(): void { w0_playUltimateBlast(this.getHeroSfxHost()); }
  public playSwordSummon(): void { w0_playSwordSummon(this.getHeroSfxHost()); }
  public playAlkoneStab(heavy = false): void { w0_playAlkoneStab(this.getHeroSfxHost(), heavy); }
  public playDaggerThrow(): void { w0_playDaggerThrow(this.getHeroSfxHost()); }
  public playBlink(): void { w0_playBlink(this.getHeroSfxHost()); }
  public playAlkoneBloodRage(): void { w0_playAlkoneBloodRage(this.getHeroSfxHost()); }
  public playGunshot(heavy = false): void { w0_playGunshot(this.getHeroSfxHost(), heavy); }
  public playCoinToss(): void { w0_playCoinToss(this.getHeroSfxHost()); }
  public playCoinRicochet(): void { w0_playCoinRicochet(this.getHeroSfxHost()); }
  public playHighNoonBell(): void { w0_playHighNoonBell(this.getHeroSfxHost()); }
  public playChainWhip(heavy = false): void { w0_playChainWhip(this.getHeroSfxHost(), heavy); }
  public playFireSpear(): void { w0_playFireSpear(this.getHeroSfxHost()); }
  public playSakuraBurst(): void { w0_playSakuraBurst(this.getHeroSfxHost()); }
  public playChindPetalSlash(): void { w0_playChindPetalSlash(this.getHeroSfxHost()); }
  public playGrabThrow(): void { w0_playGrabThrow(this.getHeroSfxHost()); }
  public playPouchThrow(): void { w0_playPouchThrow(this.getHeroSfxHost()); }
  public playLightningBeam(): void { w0_playLightningBeam(this.getHeroSfxHost()); }
  public playStaffSlam(): void { w0_playStaffSlam(this.getHeroSfxHost()); }
  public playThunderStrike(): void { w0_playThunderStrike(this.getHeroSfxHost()); }
  public playKazetsuWindSlash(heavy = false): void { w1_playKazetsuWindSlash(this.getHeroSfxHost(), heavy); }
  public playKazetsuWindDash(): void { w1_playKazetsuWindDash(this.getHeroSfxHost()); }
  public playKazetsuTyphoon(): void { w1_playKazetsuTyphoon(this.getHeroSfxHost()); }
  public playGNyxThreadWhip(heavy = false): void { w1_playGNyxThreadWhip(this.getHeroSfxHost(), heavy); }
  public playGNyxPuppetYank(): void { w1_playGNyxPuppetYank(this.getHeroSfxHost()); }
  public playGNyxStageQ(): void { w1_playGNyxStageQ(this.getHeroSfxHost()); }
  public playJuraenLance(heavy = false): void { w1_playJuraenLance(this.getHeroSfxHost(), heavy); }
  public playJuraenDagger(): void { w1_playJuraenDagger(this.getHeroSfxHost()); }
  public playJuraenPressureShot(heavy = false): void { w1_playJuraenPressureShot(this.getHeroSfxHost(), heavy); }
  public playJuraenTransform(): void { w1_playJuraenTransform(this.getHeroSfxHost()); }
  public playJuraenHookBlast(): void { w1_playJuraenHookBlast(this.getHeroSfxHost()); }
  public playJuraenSpearQ(): void { w1_playJuraenSpearQ(this.getHeroSfxHost()); }
  public playMujinkafuVoidSlash(heavy = false): void { w1_playMujinkafuVoidSlash(this.getHeroSfxHost(), heavy); }
  public playMujinkafuSheathe(): void { w1_playMujinkafuSheathe(this.getHeroSfxHost()); }
  public playMujinkafuVoidStep(): void { w1_playMujinkafuVoidStep(this.getHeroSfxHost()); }
  public playMujinkafuUltQ(): void { w1_playMujinkafuUltQ(this.getHeroSfxHost()); }
  public playTakayoPunch(heavy = false): void { w1_playTakayoPunch(this.getHeroSfxHost(), heavy); }
  public playTakayoGrabSlam(): void { w1_playTakayoGrabSlam(this.getHeroSfxHost()); }
  public playTakayoMissile(): void { w1_playTakayoMissile(this.getHeroSfxHost()); }
  public playTakayoRobotRoar(): void { w1_playTakayoRobotRoar(this.getHeroSfxHost()); }
  public playOceanorTridentSlash(heavy = false): void { w1_playOceanorTridentSlash(this.getHeroSfxHost(), heavy); }
  public playOceanorLightning(): void { w1_playOceanorLightning(this.getHeroSfxHost()); }
  public playOceanorSharkRoar(): void { w1_playOceanorSharkRoar(this.getHeroSfxHost()); }
  public playOceanorSplash(): void { w1_playOceanorSplash(this.getHeroSfxHost()); }
  public playFirecrackerPop(big = false): void { w2_playFirecrackerPop(this.getHeroSfxHost(), big); }
  public playFireworkLaunch(): void { w2_playFireworkLaunch(this.getHeroSfxHost()); }
  public playFireworkBurst(): void { w2_playFireworkBurst(this.getHeroSfxHost()); }
  public playKenseiNodachi(heavy = false): void { w2_playKenseiNodachi(this.getHeroSfxHost(), heavy); }
  public playKenseiVacuumSlash(heavy = false): void { w2_playKenseiVacuumSlash(this.getHeroSfxHost(), heavy); }
  public playKenseiParry(): void { w2_playKenseiParry(this.getHeroSfxHost()); }
  public playKenseiDomain(): void { w2_playKenseiDomain(this.getHeroSfxHost()); }
  public playChronosCast(): void { w2_playChronosCast(this.getHeroSfxHost()); }
  public playChronosRewind(): void { w2_playChronosRewind(this.getHeroSfxHost()); }
  public playChronosTimeStop(): void { w2_playChronosTimeStop(this.getHeroSfxHost()); }
  public playChronosShatter(): void { w2_playChronosShatter(this.getHeroSfxHost()); }
  public playNagozaeShadowSlash(heavy = false): void { w2_playNagozaeShadowSlash(this.getHeroSfxHost(), heavy); }
  public playNagozaeKunai(): void { w2_playNagozaeKunai(this.getHeroSfxHost()); }
  public playNagozaeSwap(): void { w2_playNagozaeSwap(this.getHeroSfxHost()); }
  public playNagozaeUlt(): void { w2_playNagozaeUlt(this.getHeroSfxHost()); }
  public playZhiMingSwordSlash(heavy = false): void { w2_playZhiMingSwordSlash(this.getHeroSfxHost(), heavy); }
  public playZhiMingBreath(): void { w2_playZhiMingBreath(this.getHeroSfxHost()); }
  public playZhiMingIgnite(): void { w2_playZhiMingIgnite(this.getHeroSfxHost()); }
  public playZhiMingDragonRoar(): void { w2_playZhiMingDragonRoar(this.getHeroSfxHost()); }
  public playHeroBasicAttack(heroId: CharacterId, heavy = false, comboStep = 1, maxDurationSec?: number): void { w2_playHeroBasicAttack(this.getHeroSfxHost(), heroId, heavy, comboStep, maxDurationSec); }
  public playHeroBurst(heroId: CharacterId): void { w2_playHeroBurst(this.getHeroSfxHost(), heroId); }
  public playSwatRifle(heavy = false): void { w2_playSwatRifle(this.getHeroSfxHost(), heavy); }
  public playSwatSmg(): void { w2_playSwatSmg(this.getHeroSfxHost()); }
  public playSwatShieldSlam(heavy = true): void { w2_playSwatShieldSlam(this.getHeroSfxHost(), heavy); }
  public playSwatTaser(): void { w2_playSwatTaser(this.getHeroSfxHost()); }
  public playSwatReload(): void { w2_playSwatReload(this.getHeroSfxHost()); }
  public playWallCrash(shattered: boolean): void { w2_playWallCrash(this.getHeroSfxHost(), shattered); }
  public playStyleUp(gradeIdx: number): void { w2_playStyleUp(this.getHeroSfxHost(), gradeIdx); }
  public playFinisherCut(climax: boolean): void { w2_playFinisherCut(this.getHeroSfxHost(), climax); }
  public playStoryBlip(speaker: StoryBlipSpeaker): void { se_playStoryBlip(this.getHeroSfxHost(), speaker); }
  public playStoryAdvance(): void { se_playStoryAdvance(this.getHeroSfxHost()); }
  public playStorySkip(): void { se_playStorySkip(this.getHeroSfxHost()); }
  public playStorySceneOpen(): void { se_playStorySceneOpen(this.getHeroSfxHost()); }
  public playBossDread(): void { se_playBossDread(this.getHeroSfxHost()); }
  public playEnemyWhisper(): void { se_playEnemyWhisper(this.getHeroSfxHost()); }
  public playAbyssRoar(): void { se_playAbyssRoar(this.getHeroSfxHost()); }
  public playEliteHorn(): void { se_playEliteHorn(this.getHeroSfxHost()); }
  public playEliteGuardBreak(): void { se_playEliteGuardBreak(this.getHeroSfxHost()); }
  public playElitePhaseCallout(): void { se_playElitePhaseCallout(this.getHeroSfxHost()); }
  public playEliteVictory(): void { se_playEliteVictory(this.getHeroSfxHost()); }
}

export const sound = new SoundEngine();
