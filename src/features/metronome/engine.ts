import { clickInterval, clickKind, type ClickKind, type Subdivision } from "./timing";

export interface MetronomeConfig {
  bpm: number;
  beatsPerBar: number;
  subdivision: Subdivision;
  volume: number;
}

const FREQUENCIES: Record<ClickKind, number> = { accent: 1760, beat: 1320, sub: 990 };
const GAINS: Record<ClickKind, number> = { accent: 1, beat: 0.7, sub: 0.35 };

/**
 * Metrónomo con programación anticipada sobre el reloj de Web Audio
 * (no depende de la precisión de setTimeout).
 */
export class MetronomeEngine {
  private ctx: AudioContext | null = null;
  private timer: number | null = null;
  private nextTime = 0;
  private clickIndex = 0;
  private readonly lookahead = 0.1;
  private readonly tickMs = 25;

  constructor(
    private config: MetronomeConfig,
    private readonly onClick?: (clickIndex: number, kind: ClickKind, atMs: number) => void,
  ) {}

  get running() {
    return this.timer !== null;
  }

  setConfig(config: MetronomeConfig) {
    this.config = config;
  }

  async start() {
    if (this.running) return;
    this.ctx ??= new AudioContext();
    await this.ctx.resume();
    this.clickIndex = 0;
    this.nextTime = this.ctx.currentTime + 0.05;
    this.timer = window.setInterval(() => this.schedule(), this.tickMs);
    this.schedule();
  }

  stop() {
    if (this.timer !== null) window.clearInterval(this.timer);
    this.timer = null;
  }

  dispose() {
    this.stop();
    void this.ctx?.close();
    this.ctx = null;
  }

  private schedule() {
    const ctx = this.ctx;
    if (!ctx) return;
    const { bpm, beatsPerBar, subdivision, volume } = this.config;
    while (this.nextTime < ctx.currentTime + this.lookahead) {
      const kind = clickKind(this.clickIndex, beatsPerBar, subdivision);
      this.playClick(ctx, this.nextTime, kind, volume);
      if (this.onClick) {
        const delayMs = Math.max(0, (this.nextTime - ctx.currentTime) * 1000);
        const index = this.clickIndex;
        window.setTimeout(() => this.onClick?.(index, kind, performance.now()), delayMs);
      }
      this.nextTime += clickInterval(bpm, subdivision);
      this.clickIndex++;
    }
  }

  private playClick(ctx: AudioContext, time: number, kind: ClickKind, volume: number) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.frequency.value = FREQUENCIES[kind];
    const peak = GAINS[kind] * volume;
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.exponentialRampToValueAtTime(Math.max(peak, 0.0002), time + 0.002);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.05);
    osc.connect(gain).connect(ctx.destination);
    osc.start(time);
    osc.stop(time + 0.06);
  }
}
