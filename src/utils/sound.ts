// Procedural Web Audio API synthesizer for The Gilded Christmas.
// Zero external audio files — everything is sculpted live after user interaction.

export class FestiveAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private ambienceGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private enabled = true;
  private unlocked = false;
  private ambienceStarted = false;
  private fireplaceTimer: number | null = null;
  private distantBellTimer: number | null = null;

  public isEnabled(): boolean {
    return this.enabled;
  }

  public unlock(): void {
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.enabled ? 0.85 : 0;
      this.masterGain.connect(this.ctx.destination);
      this.noiseBuffer = this.createSoftNoiseBuffer(this.ctx);
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    this.unlocked = true;
    if (this.enabled && !this.ambienceStarted) {
      this.startWinterAmbience();
    }
  }

  public setEnabled(next: boolean): void {
    this.enabled = next;
    if (next && !this.unlocked) {
      this.unlock();
      return;
    }
    if (this.ctx && this.masterGain) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(next ? 0.85 : 0, now, 0.12);
    }
    if (next && this.unlocked && !this.ambienceStarted) {
      this.startWinterAmbience();
    }
  }

  private createSoftNoiseBuffer(ctx: AudioContext): AudioBuffer {
    const sampleRate = ctx.sampleRate;
    const length = sampleRate * 3;
    const buffer = ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.969 * b2 + white * 0.153852;
      b3 = 0.8665 * b3 + white * 0.3104856;
      b4 = 0.55 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.016898;
      data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.05;
      b6 = white * 0.115926;
    }
    return buffer;
  }

  private startWinterAmbience(): void {
    if (!this.ctx || !this.masterGain || !this.noiseBuffer || this.ambienceStarted) return;
    this.ambienceStarted = true;
    const ctx = this.ctx;

    this.ambienceGain = ctx.createGain();
    this.ambienceGain.gain.value = 0.001;
    this.ambienceGain.connect(this.masterGain);

    // Soft filtered winter breeze
    const noise = ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;
    noise.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 340;
    filter.Q.value = 1.6;

    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.frequency.value = 0.08;
    lfoGain.gain.value = 120;
    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);

    noise.connect(filter);
    filter.connect(this.ambienceGain);
    noise.start();
    lfo.start();

    // Very soft warm harmonic pad (low Fmaj9 shimmer)
    const freqs = [174.61, 261.63, 329.63];
    for (let i = 0; i < freqs.length; i++) {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = freqs[i];
      const g = ctx.createGain();
      g.gain.value = i === 0 ? 0.016 : 0.009;
      osc.connect(g);
      g.connect(this.ambienceGain);
      osc.start();
    }

    const now = ctx.currentTime;
    this.ambienceGain.gain.exponentialRampToValueAtTime(0.32, now + 2.2);

    // Gentle distant fireplace crackles
    const scheduleCrackle = () => {
      if (this.fireplaceTimer !== null) window.clearTimeout(this.fireplaceTimer);
      this.fireplaceTimer = window.setTimeout(() => {
        if (this.enabled && this.unlocked && this.ctx && this.ambienceGain && this.noiseBuffer) {
          this.playFireplaceCrackle();
        }
        scheduleCrackle();
      }, 280 + Math.random() * 1150);
    };
    scheduleCrackle();

    // Distant muted Christmas bells drifting across the snowy night
    const scheduleBell = () => {
      if (this.distantBellTimer !== null) window.clearTimeout(this.distantBellTimer);
      this.distantBellTimer = window.setTimeout(() => {
        if (this.enabled && this.unlocked && this.ctx && this.masterGain) {
          this.playDistantBellPhrase();
        }
        scheduleBell();
      }, 15000 + Math.random() * 14000);
    };
    scheduleBell();
  }

  private playFireplaceCrackle(): void {
    if (!this.ctx || !this.ambienceGain || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 1400 + Math.random() * 2200;
    filter.Q.value = 3.2;

    const g = this.ctx.createGain();
    const peak = 0.018 + Math.random() * 0.032;
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(peak, now + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.025 + Math.random() * 0.025);

    src.connect(filter);
    filter.connect(g);
    g.connect(this.ambienceGain);
    src.start(now, Math.random() * 2, 0.08);
  }

  private playDistantBellPhrase(): void {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    // Soft far-away Carol chime motif
    const notes = [659.25, 587.33, 523.25, 659.25];
    notes.forEach((f, i) => {
      this.playBellNote(f * 0.5, now + i * 0.72, 0.014, 2.8);
    });
  }

  public playHoverChime(): void {
    if (!this.enabled || !this.unlocked || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    this.playBellNote(1046.5, now, 0.042, 0.65);
    this.playBellNote(1318.5, now + 0.045, 0.03, 0.6);
  }

  public playAnticipationTap(): void {
    if (!this.enabled || !this.unlocked || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.exponentialRampToValueAtTime(110, now + 0.14);
    gain.gain.setValueAtTime(0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.2);

    this.playBellNote(880, now + 0.02, 0.055, 0.9);
  }

  // Playful mischievous knock for shaking parcels
  public playBoxKnock(): void {
    if (!this.enabled || !this.unlocked || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    [0, 0.11].forEach((offset, idx) => {
      if (!this.ctx || !this.masterGain) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      const base = idx === 0 ? 195 : 230;
      osc.frequency.setValueAtTime(base, now + offset);
      osc.frequency.exponentialRampToValueAtTime(88, now + offset + 0.075);
      gain.gain.setValueAtTime(0.001, now + offset);
      gain.gain.linearRampToValueAtTime(0.11, now + offset + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.09);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now + offset);
      osc.stop(now + offset + 0.1);
    });
  }

  public playBowPop(): void {
    if (!this.enabled || !this.unlocked || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(280, now);
    osc.frequency.exponentialRampToValueAtTime(760, now + 0.09);
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.18, now + 0.01);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.16);
    this.playBellNote(1396.91, now + 0.04, 0.055, 0.85);
  }

  public playDrumroll(durationSec = 1.2): void {
    if (!this.enabled || !this.unlocked || !this.ctx || !this.masterGain || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    let t = 0;
    let step = 0.09;
    let idx = 0;
    while (t < durationSec) {
      const progress = t / durationSec;
      const hitTime = now + t;
      const intensity = 0.05 + progress * 0.14;

      const noise = this.ctx.createBufferSource();
      noise.buffer = this.noiseBuffer;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 180 + progress * 240 + (idx % 2 === 0 ? 0 : 45);
      filter.Q.value = 2.0;

      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.001, hitTime);
      g.gain.linearRampToValueAtTime(intensity, hitTime + 0.008);
      g.gain.exponentialRampToValueAtTime(0.001, hitTime + 0.065);

      noise.connect(filter);
      filter.connect(g);
      g.connect(this.masterGain);
      noise.start(hitTime);
      noise.stop(hitTime + 0.075);

      if (progress > 0.65 && idx % 3 === 0) {
        const pitch = 659.25 * Math.pow(1.06, Math.floor((progress - 0.6) * 14));
        this.playBellNote(pitch, hitTime, 0.032, 0.35);
      }

      step = Math.max(0.036, 0.092 - progress * 0.052);
      t += step;
      idx++;
    }
  }

  public playRibbonUnwrap(): void {
    if (!this.enabled || !this.unlocked || !this.ctx || !this.masterGain || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;

    const noise = this.ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(520, now);
    filter.frequency.exponentialRampToValueAtTime(2200, now + 0.45);
    filter.frequency.exponentialRampToValueAtTime(900, now + 0.85);
    filter.Q.value = 2.2;

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.28, now + 0.22);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.85);

    noise.connect(filter);
    filter.connect(g);
    g.connect(this.masterGain);
    noise.start(now);
    noise.stop(now + 0.9);

    this.playBellNote(1174.66, now + 0.12, 0.04, 0.8);
    this.playBellNote(1567.98, now + 0.32, 0.035, 0.85);
  }

  public playLidOpen(): void {
    if (!this.enabled || !this.unlocked || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(160, now);
    osc.frequency.exponentialRampToValueAtTime(340, now + 0.18);
    osc.frequency.exponentialRampToValueAtTime(190, now + 0.35);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.24, now + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.4);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.42);

    const chord = [349.23, 440.0, 523.25, 659.25, 783.99];
    chord.forEach((f, idx) => {
      this.playWarmPadNote(f, now + idx * 0.055, 0.052, 2.2);
    });
  }

  public playRevealArpeggio(isRare = false): void {
    if (!this.enabled || !this.unlocked || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    if (isRare) {
      // Distinctive radiant golden cathedral shimmer
      const goldenNotes = [523.25, 659.25, 783.99, 987.77, 1174.66, 1318.51, 1567.98, 2093.0];
      goldenNotes.forEach((freq, i) => {
        this.playBellNote(freq, now + i * 0.085, 0.078 - i * 0.005, 2.9);
      });
      this.playWarmPadNote(261.63, now, 0.065, 3.2);
      this.playWarmPadNote(392.0, now + 0.08, 0.055, 3.0);
      return;
    }

    const notes = [523.25, 659.25, 783.99, 987.77, 1046.5, 1318.51, 1567.98];
    notes.forEach((freq, i) => {
      this.playBellNote(freq, now + i * 0.075, 0.068 - i * 0.005, 1.8);
    });
  }

  public playEasterEggChime(): void {
    if (!this.enabled || !this.unlocked || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const notes = [783.99, 1046.5, 1318.51, 1567.98];
    notes.forEach((freq, i) => {
      this.playBellNote(freq, now + i * 0.06, 0.058, 1.5);
    });
  }

  public playSleighBell(): void {
    if (!this.enabled || !this.unlocked || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    [0, 0.09, 0.17, 0.27].forEach((offset, i) => {
      const f = 1760 + (i % 2 === 0 ? 110 : 280);
      this.playBellNote(f, now + offset, 0.036, 0.42);
      this.playBellNote(f * 1.5, now + offset + 0.01, 0.018, 0.28);
    });
  }

  public playSnowGlobeChime(): void {
    if (!this.enabled || !this.unlocked || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const boxNotes = [1318.51, 1567.98, 1975.53, 1760.0, 2093.0];
    boxNotes.forEach((f, i) => {
      this.playBellNote(f, now + i * 0.095, 0.04, 1.6);
    });
  }

  public playLanternGlow(): void {
    if (!this.enabled || !this.unlocked || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    this.playWarmPadNote(392.0, now, 0.05, 1.4);
    this.playBellNote(783.99, now + 0.06, 0.038, 1.5);
  }

  public playRewrapChime(): void {
    if (!this.enabled || !this.unlocked || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const notes = [1174.66, 987.77, 783.99, 659.25, 523.25];
    notes.forEach((freq, i) => {
      this.playBellNote(freq, now + i * 0.065, 0.045, 1.1);
    });
  }

  private playBellNote(freq: number, startTime: number, volume: number, duration: number): void {
    if (!this.ctx || !this.masterGain) return;
    const ctx = this.ctx;

    const osc1 = ctx.createOscillator();
    osc1.type = 'sine';
    osc1.frequency.value = freq;

    const osc2 = ctx.createOscillator();
    osc2.type = 'triangle';
    osc2.frequency.value = freq * 2.002;

    const gain1 = ctx.createGain();
    gain1.gain.setValueAtTime(0.0001, startTime);
    gain1.gain.linearRampToValueAtTime(volume, startTime + 0.012);
    gain1.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    const gain2 = ctx.createGain();
    gain2.gain.setValueAtTime(0.0001, startTime);
    gain2.gain.linearRampToValueAtTime(volume * 0.25, startTime + 0.008);
    gain2.gain.exponentialRampToValueAtTime(0.0001, startTime + duration * 0.45);

    osc1.connect(gain1);
    osc2.connect(gain2);
    gain1.connect(this.masterGain);
    gain2.connect(this.masterGain);

    osc1.start(startTime);
    osc2.start(startTime);
    osc1.stop(startTime + duration + 0.05);
    osc2.stop(startTime + duration * 0.5 + 0.05);
  }

  private playWarmPadNote(freq: number, startTime: number, volume: number, duration: number): void {
    if (!this.ctx || !this.masterGain) return;
    const ctx = this.ctx;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.value = freq;

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, startTime);
    g.gain.linearRampToValueAtTime(volume, startTime + 0.28);
    g.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(startTime);
    osc.stop(startTime + duration + 0.05);
  }

  public dispose(): void {
    if (this.fireplaceTimer !== null) window.clearTimeout(this.fireplaceTimer);
    if (this.distantBellTimer !== null) window.clearTimeout(this.distantBellTimer);
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
    this.ambienceStarted = false;
    this.unlocked = false;
  }
}

export const festiveAudio = new FestiveAudioEngine();
