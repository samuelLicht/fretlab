import { PitchDetector } from "pitchy";
import { frequencyToNote } from "../tuner/notes";
import { bandEnergy, logBars, rms, smooth, type AudioFrame } from "./bands";

export const BAR_COUNT = 96;

/** Lee el micrófono o un archivo de audio y entrega cuadros listos para animar. */
export class AudioEngine {
  private ctx: AudioContext | null = null;
  private analyser: AnalyserNode | null = null;
  private stream: MediaStream | null = null;
  private source: AudioBufferSourceNode | MediaStreamAudioSourceNode | null = null;
  private freq = new Uint8Array(0);
  private wave = new Float32Array(0);
  private detector: PitchDetector<Float32Array> | null = null;
  private last: AudioFrame = { bass: 0, mid: 0, treble: 0, level: 0, bars: new Float32Array(BAR_COUNT), pitchClass: null };
  private heldPitch: { pc: number; until: number } | null = null;

  get active() {
    return this.ctx !== null;
  }

  private async setup() {
    this.stop();
    const ctx = new AudioContext();
    const analyser = ctx.createAnalyser();
    analyser.fftSize = 4096;
    analyser.smoothingTimeConstant = 0.75;
    this.ctx = ctx;
    this.analyser = analyser;
    this.freq = new Uint8Array(analyser.frequencyBinCount);
    this.wave = new Float32Array(analyser.fftSize);
    this.detector = PitchDetector.forFloat32Array(analyser.fftSize);
    return { ctx, analyser };
  }

  async useMicrophone(deviceId: string | null) {
    const stream = await navigator.mediaDevices.getUserMedia({
      audio: {
        deviceId: deviceId ? { exact: deviceId } : undefined,
        echoCancellation: false,
        noiseSuppression: false,
        autoGainControl: false,
      },
    });
    const { ctx, analyser } = await this.setup();
    this.stream = stream;
    const source = ctx.createMediaStreamSource(stream);
    source.connect(analyser); // no se conecta a los parlantes para evitar acople
    this.source = source;
  }

  async useFile(bytes: Uint8Array) {
    const { ctx, analyser } = await this.setup();
    const buffer = await ctx.decodeAudioData(bytes.slice().buffer);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    source.connect(analyser);
    analyser.connect(ctx.destination);
    source.start();
    this.source = source;
  }

  stop() {
    if (this.source instanceof AudioBufferSourceNode) {
      try {
        this.source.stop();
      } catch {
        // ya estaba detenido
      }
    }
    this.source?.disconnect();
    this.stream?.getTracks().forEach((t) => t.stop());
    void this.ctx?.close();
    this.ctx = null;
    this.analyser = null;
    this.stream = null;
    this.source = null;
    this.heldPitch = null;
  }

  /** Cuadro actual con sensibilidad aplicada (1 = normal). */
  frame(sensitivity: number): AudioFrame {
    const { analyser, ctx } = this;
    if (!analyser || !ctx) {
      // Se apaga suavemente cuando no hay audio.
      const fade = (v: number) => smooth(v, 0);
      this.last = {
        bass: fade(this.last.bass),
        mid: fade(this.last.mid),
        treble: fade(this.last.treble),
        level: fade(this.last.level),
        bars: this.last.bars.map((b) => fade(b)),
        pitchClass: null,
      };
      return this.last;
    }
    analyser.getByteFrequencyData(this.freq);
    analyser.getFloatTimeDomainData(this.wave);
    const sr = ctx.sampleRate;
    const boost = (v: number) => Math.min(1, v * sensitivity);
    const bars = logBars(this.freq, sr, BAR_COUNT);
    const level = boost(rms(this.wave) * 4);

    let pitchClass: number | null = null;
    if (this.detector && level > 0.05) {
      const [hz, clarity] = this.detector.findPitch(this.wave, sr);
      const note = clarity > 0.85 && hz > 60 && hz < 1400 ? frequencyToNote(hz) : null;
      if (note) this.heldPitch = { pc: ((note.midi % 12) + 12) % 12, until: performance.now() + 600 };
    }
    if (this.heldPitch && this.heldPitch.until > performance.now()) pitchClass = this.heldPitch.pc;

    this.last = {
      bass: smooth(this.last.bass, boost(bandEnergy(this.freq, sr, 40, 250) * 1.4)),
      mid: smooth(this.last.mid, boost(bandEnergy(this.freq, sr, 250, 2000) * 1.6)),
      treble: smooth(this.last.treble, boost(bandEnergy(this.freq, sr, 2000, 9000) * 2.2)),
      level: smooth(this.last.level, level),
      bars: bars.map((b, i) => smooth(this.last.bars[i] ?? 0, boost(b * 1.3), 0.6, 0.15)),
      pitchClass,
    };
    return this.last;
  }
}
