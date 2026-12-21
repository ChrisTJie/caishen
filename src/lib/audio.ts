const BGM_SRC = `${import.meta.env.BASE_URL}bgm-lunar-new-year.mp3`;
const BGM_VOLUME = 0.18;

type WebkitWindow = Window & { webkitAudioContext?: typeof AudioContext };

export class AudioService {
  private ctx: AudioContext | null = null;
  private effectsEnabled = false;
  private musicEnabled = false;
  private musicSession = 0;
  private bgm: HTMLAudioElement | null = null;
  private effects = new Set<OscillatorNode>();
  private music = new Set<OscillatorNode>();
  private fallbackTimer: number | null = null;
  private fallbackIndex = 0;
  private usingFallback = false;

  private init() {
    if (this.ctx || typeof window === 'undefined') return;
    const Ctor = window.AudioContext || (window as WebkitWindow).webkitAudioContext;
    if (!Ctor) return;
    this.ctx = new Ctor();
  }

  private async ensureResumed() {
    try {
      this.init();
      if (this.ctx?.state === 'suspended') await this.ctx.resume();
      return !!this.ctx;
    } catch {
      return false;
    }
  }

  private connectOsc(
    type: OscillatorType,
    freq: number,
    gainValue: number,
    duration: number,
    when = 0,
    channel = this.effects,
  ) {
    if (!this.ctx || !(channel === this.effects ? this.effectsEnabled : this.musicEnabled)) return;
    const now = this.ctx.currentTime + when;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(Math.max(gainValue, 0.001), now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    channel.add(osc);
    osc.onended = () => channel.delete(osc);
    osc.start(now);
    osc.stop(now + duration);
  }

  private stopOscillators(channel: Set<OscillatorNode>) {
    channel.forEach((osc) => {
      try {
        osc.stop();
      } catch {
        /* already stopped */
      }
    });
    channel.clear();
  }

  async playGong() {
    if (!this.effectsEnabled || !(await this.ensureResumed())) return;
    [110, 165, 220, 330].forEach((freq, i) => {
      this.connectOsc(i === 0 ? 'sine' : 'triangle', freq, 0.3 / (i + 1), 2.5);
    });
  }

  async playClick() {
    if (!this.effectsEnabled || !(await this.ensureResumed())) return;
    this.connectOsc('square', 1200, 0.03, 0.05);
  }

  async playWin() {
    if (!this.effectsEnabled || !(await this.ensureResumed())) return;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, i) => {
      this.connectOsc('triangle', freq, 0.2, 1.5, i * 0.1);
    });
  }

  private ensureBgmElement() {
    if (this.bgm) return this.bgm;
    const audio = new Audio(BGM_SRC);
    audio.loop = true;
    audio.preload = 'none';
    audio.volume = BGM_VOLUME;
    audio.addEventListener('error', () => {
      if (this.musicEnabled) void this.startFallbackBGM(this.musicSession);
    });
    this.bgm = audio;
    return audio;
  }

  private stopFallback() {
    if (this.fallbackTimer != null) {
      window.clearTimeout(this.fallbackTimer);
      this.fallbackTimer = null;
    }
    this.usingFallback = false;
    this.stopOscillators(this.music);
  }

  private async startFallbackBGM(session: number) {
    if (!(await this.ensureResumed()) || session !== this.musicSession || this.usingFallback)
      return;
    this.usingFallback = true;
    const phrase = [
      { freq: 196.0, duration: 900 },
      { freq: 261.63, duration: 900 },
      { freq: 329.63, duration: 1200 },
      { freq: 392.0, duration: 700 },
      { freq: 329.63, duration: 700 },
      { freq: 293.66, duration: 1100 },
      { freq: 261.63, duration: 1600 },
      { freq: 0, duration: 1400 },
    ];
    this.fallbackIndex = 0;

    const tick = () => {
      if (!this.musicEnabled || !this.usingFallback) return;
      const note = phrase[this.fallbackIndex % phrase.length];
      this.fallbackIndex += 1;
      if (note.freq > 0) {
        this.connectOsc('triangle', note.freq, 0.045, note.duration / 1000 + 0.4, 0, this.music);
        this.connectOsc('sine', note.freq / 2, 0.02, note.duration / 1000 + 0.6, 0, this.music);
      }
      this.fallbackTimer = window.setTimeout(tick, note.duration);
    };
    tick();
  }

  async startBGM() {
    if (this.musicEnabled) return;
    this.musicEnabled = true;
    const session = ++this.musicSession;
    try {
      await this.ensureBgmElement().play();
    } catch {
      if (session === this.musicSession) await this.startFallbackBGM(session);
    }
  }

  stopBGM() {
    this.musicEnabled = false;
    this.musicSession++;
    this.stopFallback();
    if (this.bgm) {
      this.bgm.pause();
    }
  }

  setEffectsEnabled(enabled: boolean) {
    this.effectsEnabled = enabled;
    if (enabled) void this.ensureResumed();
    else this.stopOscillators(this.effects);
  }
}

export const audioService = new AudioService();
