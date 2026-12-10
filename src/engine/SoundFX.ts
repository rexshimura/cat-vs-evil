import type { MapTheme } from '../types/game';

export type BgmTrack = 'lobby' | MapTheme;

const BGM_URLS: Record<BgmTrack, string> = {
  lobby: '/assets/bgm/BGM-LOBBY-Feline_Prep.mp3',
  grass: '/assets/bgm/BGM-GAME-Patrolling_The_Clover_Patch.mp3',
  desert: '/assets/bgm/BGM-GAME-The_Sandy_Pounce.mp3',
  obsidian: '/assets/bgm/BGM-GAME-Paws_and_Pendulums.mp3',
};

type SoundName =
  | 'scoutShoot'
  | 'sniperShoot'
  | 'demomanShoot'
  | 'explosion'
  | 'place'
  | 'upgrade'
  | 'sell'
  | 'ability'
  | 'waveStart'
  | 'waveClear'
  | 'enemySpawn'
  | 'leak'
  | 'bossDeath'
  | 'victory'
  | 'defeat'
  | 'uiHover'
  | 'uiClick'
  | 'error';

class SoundFXManager {
  private lastEnemySpawnMs = 0;
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private _sfxMuted = false;
  private _bgmMuted = false;
  private _bgmVolume = (() => {
    if (typeof localStorage === 'undefined') return 0.38;
    const saved = Number(localStorage.getItem('cat_vs_evil_bgm_volume_v1'));
    return Number.isFinite(saved) ? Math.max(0, Math.min(1, saved)) : 0.38;
  })();
  private lastPlayed = new Map<SoundName, number>();
  private bgmAudio: HTMLAudioElement | null = null;
  private currentBgm: BgmTrack | null = null;
  private _bgmPlaybackRate = 1;
  private bgmUnlockBound = false;

  public get sfxMuted(): boolean {
    return this._sfxMuted;
  }

  public set sfxMuted(value: boolean) {
    this._sfxMuted = value;
  }

  public get bgmMuted(): boolean {
    return this._bgmMuted;
  }

  public set bgmMuted(value: boolean) {
    this._bgmMuted = value;
    if (this.bgmAudio) {
      this.bgmAudio.muted = value;
      if (!value && this.bgmAudio.paused) {
        this.bgmAudio.play().catch(() => {});
      }
    }
  }

  public get bgmVolume(): number {
    return this._bgmVolume;
  }

  public set bgmVolume(value: number) {
    const clamped = Math.max(0, Math.min(1, value));
    this._bgmVolume = clamped;
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem('cat_vs_evil_bgm_volume_v1', String(clamped));
    }
    if (this.bgmAudio) {
      this.bgmAudio.volume = clamped;
    }
  }

  public get muted(): boolean {
    return this._sfxMuted && this._bgmMuted;
  }

  public set muted(value: boolean) {
    this.sfxMuted = value;
    this.bgmMuted = value;
  }

  public pauseBgm(): void {
    if (this.bgmAudio && !this.bgmAudio.paused) {
      this.bgmAudio.pause();
    }
  }

  public setBgmPlaybackRate(rate: number): void {
    const safeRate = Math.max(0.5, Math.min(4, rate));
    this._bgmPlaybackRate = safeRate;
    if (this.bgmAudio) {
      this.bgmAudio.playbackRate = safeRate;
    }
  }

  public resumeBgm(): void {
    if (this.bgmAudio) {
      this.bgmAudio.playbackRate = this._bgmPlaybackRate;
      if (!this._bgmMuted && this.bgmAudio.paused) {
        this.bgmAudio.play().catch(() => {});
      }
    }
  }

  public stopBgm(): void {
    if (this.bgmAudio) {
      this.bgmAudio.pause();
      this.bgmAudio.currentTime = 0;
      this.bgmAudio = null;
    }
    this._bgmPlaybackRate = 1;
    this.currentBgm = null;
  }

  public playBgm(track: BgmTrack): void {
    if (typeof window === 'undefined' || typeof Audio === 'undefined') return;
    if (this.currentBgm === track && this.bgmAudio) {
      if (!this._bgmMuted && this.bgmAudio.paused) {
        this.bgmAudio.play().catch(() => {});
      }
      return;
    }

    if (this.bgmAudio) {
      this.bgmAudio.pause();
      this.bgmAudio.currentTime = 0;
    }

    this.currentBgm = track;
    const audio = new Audio(BGM_URLS[track]);
    audio.loop = true;
    audio.volume = this._bgmVolume;
    audio.muted = this._bgmMuted;
    audio.playbackRate = this._bgmPlaybackRate;
    this.bgmAudio = audio;

    const tryPlay = () => {
      if (this.bgmAudio !== audio || this._bgmMuted) return;
      audio.play().catch(() => {
        if (!this.bgmUnlockBound) {
          this.bgmUnlockBound = true;
          const unlock = () => {
            this.bgmUnlockBound = false;
            window.removeEventListener('pointerdown', unlock, true);
            window.removeEventListener('keydown', unlock, true);
            if (this.bgmAudio && !this._bgmMuted && this.bgmAudio.paused) {
              this.bgmAudio.play().catch(() => {});
            }
          };
          window.addEventListener('pointerdown', unlock, true);
          window.addEventListener('keydown', unlock, true);
        }
      });
    };

    tryPlay();
  }

  private getOutput(): { ctx: AudioContext; out: AudioNode } | null {
    if (this._sfxMuted || typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this.ctx) {
      this.ctx = new AudioCtx();
      const comp = this.ctx.createDynamicsCompressor();
      comp.threshold.value = -14;
      comp.knee.value = 18;
      comp.ratio.value = 6;
      const gain = this.ctx.createGain();
      gain.gain.value = 1.15;
      gain.connect(comp);
      comp.connect(this.ctx.destination);
      this.masterGain = gain;
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return { ctx: this.ctx, out: this.masterGain ?? this.ctx.destination };
  }

  public play(name: SoundName): void {
    const audio = this.getOutput();
    if (!audio) return;
    const { ctx, out } = audio;

    const nowMs = performance.now();
    const minGap =
      name === 'scoutShoot'
        ? 45
        : name === 'explosion'
          ? 60
          : name === 'uiHover'
            ? 50
            : 25;
    if (nowMs - (this.lastPlayed.get(name) ?? 0) < minGap) return;
    this.lastPlayed.set(name, nowMs);

    const t = ctx.currentTime;

    switch (name) {
      case 'uiHover':
        if (ctx.state === 'running') {
          this.tone(ctx, out, 'sine', 780, 1020, 0.045, 0.1, t);
        }
        break;
      case 'uiClick':
        this.tone(ctx, out, 'sine', 587, 880, 0.06, 0.22, t);
        this.tone(ctx, out, 'triangle', 880, 1046, 0.045, 0.12, t + 0.025);
        break;
      case 'scoutShoot':
        // Cute snappy pew!
        this.tone(ctx, out, 'triangle', 740, 260, 0.075, 0.2, t);
        this.noise(ctx, out, 0.035, 1800, 0.09, t);
        break;
      case 'sniperShoot':
        // Crisp, punchy high-caliber pop
        this.tone(ctx, out, 'triangle', 520, 115, 0.16, 0.28, t);
        this.noise(ctx, out, 0.1, 1400, 0.2, t);
        break;
      case 'demomanShoot':
        // Bubbly mortar thump
        this.tone(ctx, out, 'sine', 260, 95, 0.12, 0.28, t);
        break;
      case 'explosion':
        // Warm rounded boom-poof
        this.tone(ctx, out, 'sine', 150, 44, 0.26, 0.34, t);
        this.noise(ctx, out, 0.22, 650, 0.24, t);
        break;
      case 'bossDeath':
        // Multi-stage crackling tremor followed by deep mega-nova boom
        this.tone(ctx, out, 'sawtooth', 180, 65, 0.35, 0.22, t);
        this.noise(ctx, out, 0.16, 1200, 0.2, t + 0.15);
        this.noise(ctx, out, 0.16, 1400, 0.22, t + 0.48);
        this.noise(ctx, out, 0.16, 1600, 0.24, t + 0.82);
        this.tone(ctx, out, 'sine', 140, 32, 0.95, 0.45, t + 1.15);
        this.noise(ctx, out, 0.75, 520, 0.38, t + 1.15);
        break;
      case 'place':
        // Bouncy cat deploy pop
        this.tone(ctx, out, 'sine', 440, 660, 0.07, 0.24, t);
        this.tone(ctx, out, 'sine', 660, 880, 0.08, 0.2, t + 0.045);
        break;
      case 'upgrade':
        // Bright sparkly golden level-up chime chord
        this.tone(ctx, out, 'sine', 523, 523, 0.09, 0.24, t);
        this.tone(ctx, out, 'sine', 659, 659, 0.09, 0.24, t + 0.055);
        this.tone(ctx, out, 'sine', 784, 784, 0.1, 0.26, t + 0.11);
        this.tone(ctx, out, 'triangle', 1046, 1318, 0.22, 0.28, t + 0.165);
        this.tone(ctx, out, 'sine', 1568, 1568, 0.18, 0.16, t + 0.2);
        break;
      case 'error':
        // Soft gentle low boop when lacking Paws
        this.tone(ctx, out, 'triangle', 240, 195, 0.09, 0.22, t);
        this.tone(ctx, out, 'triangle', 185, 145, 0.12, 0.2, t + 0.085);
        break;
      case 'sell':
        // Cute paw/coin chime
        this.tone(ctx, out, 'sine', 988, 988, 0.06, 0.18, t);
        this.tone(ctx, out, 'sine', 1319, 1319, 0.12, 0.2, t + 0.055);
        break;
      case 'ability':
        // Magical power-up shimmer
        this.tone(ctx, out, 'sine', 523, 1046, 0.18, 0.24, t);
        this.tone(ctx, out, 'triangle', 784, 1568, 0.2, 0.16, t + 0.05);
        break;
      case 'waveStart':
        // Playful horn chime
        this.tone(ctx, out, 'triangle', 392, 523, 0.14, 0.22, t);
        this.tone(ctx, out, 'triangle', 523, 659, 0.18, 0.24, t + 0.11);
        break;
      case 'waveClear':
        // Cheerful clear jingle
        this.tone(ctx, out, 'sine', 523, 523, 0.09, 0.22, t);
        this.tone(ctx, out, 'sine', 659, 659, 0.09, 0.22, t + 0.075);
        this.tone(ctx, out, 'sine', 784, 1046, 0.18, 0.24, t + 0.15);
        break;
      case 'enemySpawn': {
        // Soft, blending dark-portal gate whoosh (throttled so multi-castle packs blend cleanly)
        const nowMs = performance.now();
        if (nowMs - this.lastEnemySpawnMs < 110) break;
        this.lastEnemySpawnMs = nowMs;
        this.tone(ctx, out, 'sine', 110, 195, 0.13, 0.09, t);
        this.tone(ctx, out, 'triangle', 240, 165, 0.11, 0.06, t + 0.025);
        this.noise(ctx, out, 0.11, 750, 0.065, t);
        break;
      }
      case 'leak':
        // Soft cartoonish bonk
        this.tone(ctx, out, 'triangle', 290, 130, 0.18, 0.26, t);
        break;
      case 'victory':
        [523, 659, 784, 1046].forEach((freq, i) => {
          this.tone(ctx, out, 'triangle', freq, freq * 1.01, 0.2, 0.24, t + i * 0.095);
        });
        break;
      case 'defeat':
        [392, 349, 330, 262].forEach((freq, i) => {
          this.tone(ctx, out, 'triangle', freq, freq * 0.96, 0.22, 0.22, t + i * 0.13);
        });
        break;
    }
  }

  private tone(
    ctx: AudioContext,
    out: AudioNode,
    type: OscillatorType,
    startFreq: number,
    endFreq: number,
    duration: number,
    volume: number,
    startTime: number
  ): void {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(startFreq, startTime);
    if (endFreq !== startFreq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), startTime + duration);
    }
    gain.gain.setValueAtTime(0.001, startTime);
    gain.gain.linearRampToValueAtTime(volume, startTime + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);
    osc.connect(gain);
    gain.connect(out);
    osc.start(startTime);
    osc.stop(startTime + duration + 0.01);
  }

  private noise(
    ctx: AudioContext,
    out: AudioNode,
    duration: number,
    cutoffHz: number,
    volume: number,
    startTime: number
  ): void {
    const sampleCount = Math.max(1, Math.floor(ctx.sampleRate * duration));
    const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < sampleCount; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    const src = ctx.createBufferSource();
    src.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(cutoffHz, startTime);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(volume, startTime);
    gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(out);
    src.start(startTime);
    src.stop(startTime + duration + 0.01);
  }
}

export const soundFX = new SoundFXManager();
