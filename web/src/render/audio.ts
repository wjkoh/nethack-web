/**
 * Layered procedural Web Audio tactical SFX & subtle biome ambient soundscape.
 * Zero external audio assets required; all effects synthesize cleanly in real time.
 */

export type DungeonBiome = "main" | "mines" | "gehennom";

export class DungeonAudio {
  private ctx: AudioContext | null = null;
  private noiseBuf: AudioBuffer | null = null;
  private ambGain: GainNode | null = null;
  private ambOscA: OscillatorNode | null = null;
  private ambOscB: OscillatorNode | null = null;
  private currentBiome: DungeonBiome = "main";
  public muted = false;
  public ambience = true;

  private ensureCtx(): AudioContext | null {
    if (this.muted) return null;
    if (!this.ctx && typeof AudioContext !== "undefined") {
      this.ctx = new AudioContext();
    }
    if (this.ctx && this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private getNoiseBuffer(ctx: AudioContext): AudioBuffer {
    if (this.noiseBuf) return this.noiseBuf;
    const len = Math.floor(ctx.sampleRate * 0.45);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuf = buf;
    return buf;
  }

  public setMuted(m: boolean): void {
    this.muted = m;
    if (this.ambGain && this.ctx) {
      this.ambGain.gain.setTargetAtTime(m || !this.ambience ? 0.0001 : 0.016, this.ctx.currentTime, 0.12);
    }
  }

  public setBiome(biome: DungeonBiome): void {
    this.currentBiome = biome;
    if (!this.ambOscA || !this.ambOscB || !this.ctx) return;
    const freqs: Record<DungeonBiome, [number, number]> = {
      main: [65.41, 98.0],     // C2 + G2 cool stone resonance
      mines: [73.42, 110.0],   // D2 + A2 warm cavernous rumble
      gehennom: [61.74, 87.31], // B1 + F2 dark tritone ember hum
    };
    const [f1, f2] = freqs[biome];
    this.ambOscA.frequency.setTargetAtTime(f1, this.ctx.currentTime, 0.6);
    this.ambOscB.frequency.setTargetAtTime(f2, this.ctx.currentTime, 0.6);
  }

  public ensureAmbience(): void {
    if (this.muted || !this.ambience || this.ambOscA) return;
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 180;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.016, ctx.currentTime + 1.2);

    const oscA = ctx.createOscillator();
    const oscB = ctx.createOscillator();
    oscA.type = "sine";
    oscB.type = "triangle";
    oscA.connect(filter);
    oscB.connect(filter);
    filter.connect(gain).connect(ctx.destination);
    oscA.start();
    oscB.start();

    this.ambGain = gain;
    this.ambOscA = oscA;
    this.ambOscB = oscB;
    this.setBiome(this.currentBiome);
  }

  private playNoise(
    ctx: AudioContext,
    duration: number,
    freq: number,
    q: number,
    vol: number,
    filterType: BiquadFilterType = "bandpass"
  ): void {
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.getNoiseBuffer(ctx);
    const flt = ctx.createBiquadFilter();
    flt.type = filterType;
    flt.frequency.setValueAtTime(freq, now);
    flt.Q.value = q;
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + duration);
    src.connect(flt).connect(g).connect(ctx.destination);
    src.start(now);
    src.stop(now + duration + 0.01);
  }

  public playStep(): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    this.ensureAmbience();
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(112 + Math.random() * 24, now);
    osc.frequency.exponentialRampToValueAtTime(46, now + 0.042);
    gain.gain.setValueAtTime(0.045, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.048);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.052);
  }

  public playHit(kill = false): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    // Steel impact transient
    this.playNoise(ctx, kill ? 0.14 : 0.075, kill ? 1600 : 1200, 1.4, kill ? 0.11 : 0.08);
    // Low punch body
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(kill ? 250 : 185, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + (kill ? 0.16 : 0.09));
    gain.gain.setValueAtTime(0.095, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + (kill ? 0.17 : 0.095));
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.18);
    if (kill) {
      // Crisp heroic metallic overtone on slay
      const bell = ctx.createOscillator();
      const bg = ctx.createGain();
      bell.type = "triangle";
      bell.frequency.setValueAtTime(660, now + 0.03);
      bell.frequency.exponentialRampToValueAtTime(880, now + 0.14);
      bg.gain.setValueAtTime(0.06, now + 0.03);
      bg.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
      bell.connect(bg).connect(ctx.destination);
      bell.start(now + 0.03);
      bell.stop(now + 0.19);
    }
  }

  public playDamage(heavy = false): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    this.playNoise(ctx, heavy ? 0.18 : 0.1, 420, 0.9, heavy ? 0.14 : 0.09, "lowpass");
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "square";
    osc.frequency.setValueAtTime(heavy ? 120 : 145, now);
    osc.frequency.exponentialRampToValueAtTime(34, now + (heavy ? 0.2 : 0.11));
    gain.gain.setValueAtTime(heavy ? 0.11 : 0.075, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + (heavy ? 0.21 : 0.12));
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.22);
  }

  public playMiss(): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    this.playNoise(ctx, 0.08, 1900, 2.2, 0.055);
  }

  public playDoor(splinter = false): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    if (splinter) {
      this.playNoise(ctx, 0.22, 680, 0.8, 0.15, "bandpass");
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(160, now);
      osc.frequency.exponentialRampToValueAtTime(38, now + 0.18);
      g.gain.setValueAtTime(0.11, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.19);
      osc.connect(g).connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.2);
      return;
    }
    // Warm wooden creak
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(150, now);
    osc.frequency.linearRampToValueAtTime(210, now + 0.09);
    g.gain.setValueAtTime(0.045, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
    osc.connect(g).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.12);
  }

  public playFountain(): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    [520, 680, 860].forEach((f, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(f, now + i * 0.045);
      osc.frequency.exponentialRampToValueAtTime(f * 1.35, now + i * 0.045 + 0.06);
      g.gain.setValueAtTime(0.055, now + i * 0.045);
      g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.045 + 0.08);
      osc.connect(g).connect(ctx.destination);
      osc.start(now + i * 0.045);
      osc.stop(now + i * 0.045 + 0.09);
    });
  }

  public playPotion(): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    [0, 0.09].forEach((off) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(310, now + off);
      osc.frequency.exponentialRampToValueAtTime(580, now + off + 0.065);
      g.gain.setValueAtTime(0.065, now + off);
      g.gain.exponentialRampToValueAtTime(0.001, now + off + 0.075);
      osc.connect(g).connect(ctx.destination);
      osc.start(now + off);
      osc.stop(now + off + 0.08);
    });
  }

  public playScroll(): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    [587.33, 783.99, 1046.5].forEach((f, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(f, now + i * 0.05);
      g.gain.setValueAtTime(0.06, now + i * 0.05);
      g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.05 + 0.24);
      osc.connect(g).connect(ctx.destination);
      osc.start(now + i * 0.05);
      osc.stop(now + i * 0.05 + 0.25);
    });
  }

  public playWand(): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(880, now);
    osc.frequency.exponentialRampToValueAtTime(320, now + 0.16);
    g.gain.setValueAtTime(0.075, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    osc.connect(g).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.19);
  }

  public playAltar(): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    [220, 440, 659.25].forEach((f) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(f, now);
      g.gain.setValueAtTime(0.045, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.55);
      osc.connect(g).connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.58);
    });
  }

  public playTrap(): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    this.playNoise(ctx, 0.09, 2400, 1.8, 0.14);
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = "square";
    osc.frequency.setValueAtTime(420, now);
    osc.frequency.exponentialRampToValueAtTime(95, now + 0.08);
    g.gain.setValueAtTime(0.09, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    osc.connect(g).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.1);
  }

  public playSearch(): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(640, now);
    osc.frequency.exponentialRampToValueAtTime(920, now + 0.09);
    g.gain.setValueAtTime(0.032, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
    osc.connect(g).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.12);
  }

  public playChime(): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(freq, now + i * 0.065);
      gain.gain.setValueAtTime(0.08, now + i * 0.065);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.065 + 0.28);
      osc.connect(gain).connect(ctx.destination);
      osc.start(now + i * 0.065);
      osc.stop(now + i * 0.065 + 0.3);
    });
  }
}
