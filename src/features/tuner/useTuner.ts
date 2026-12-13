import { PitchDetector } from "pitchy";
import { useCallback, useEffect, useRef, useState } from "react";
import { GUITAR_MAX_HZ, GUITAR_MIN_HZ } from "./notes";

const MIN_CLARITY = 0.9;
const SMOOTHING = 5;

export interface TunerState {
  listening: boolean;
  frequency: number | null;
  level: number;
  error: string | null;
}

/** Escucha el micrófono y estima la frecuencia de la nota que suena. */
export function useTuner(deviceId: string | null) {
  const [state, setState] = useState<TunerState>({ listening: false, frequency: null, level: 0, error: null });
  const stopRef = useRef<(() => void) | null>(null);

  const stop = useCallback(() => {
    stopRef.current?.();
    stopRef.current = null;
    setState((s) => ({ ...s, listening: false, frequency: null, level: 0 }));
  }, []);

  const start = useCallback(async () => {
    stop();
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          deviceId: deviceId ? { exact: deviceId } : undefined,
          echoCancellation: false,
          noiseSuppression: false,
          autoGainControl: false,
        },
      });
      const ctx = new AudioContext();
      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 4096;
      source.connect(analyser);

      const buffer = new Float32Array(analyser.fftSize);
      const detector = PitchDetector.forFloat32Array(analyser.fftSize);
      const recent: number[] = [];
      let frame = 0;

      const tick = () => {
        analyser.getFloatTimeDomainData(buffer);
        let sum = 0;
        for (const v of buffer) sum += v * v;
        const level = Math.sqrt(sum / buffer.length);
        const [pitch, clarity] = detector.findPitch(buffer, ctx.sampleRate);

        if (clarity >= MIN_CLARITY && pitch >= GUITAR_MIN_HZ && pitch <= GUITAR_MAX_HZ && level > 0.005) {
          recent.push(pitch);
          if (recent.length > SMOOTHING) recent.shift();
          const sorted = [...recent].sort((a, b) => a - b);
          const median = sorted[Math.floor(sorted.length / 2)];
          setState((s) => ({ ...s, frequency: median, level }));
        } else {
          setState((s) => ({ ...s, level }));
        }
        frame = requestAnimationFrame(tick);
      };
      frame = requestAnimationFrame(tick);

      stopRef.current = () => {
        cancelAnimationFrame(frame);
        stream.getTracks().forEach((t) => t.stop());
        void ctx.close();
      };
      setState({ listening: true, frequency: null, level: 0, error: null });
    } catch (e) {
      const message =
        e instanceof DOMException && e.name === "NotAllowedError"
          ? "No hay permiso para usar el micrófono. Revisa la privacidad del micrófono en Windows."
          : "No se pudo abrir el micrófono.";
      setState({ listening: false, frequency: null, level: 0, error: message });
    }
  }, [deviceId, stop]);

  useEffect(() => stop, [stop]);

  return { ...state, start, stop };
}

/** Lista de micrófonos disponibles (los nombres aparecen tras dar permiso). */
export function useAudioInputs(refreshKey: unknown) {
  const [inputs, setInputs] = useState<MediaDeviceInfo[]>([]);
  useEffect(() => {
    if (!navigator.mediaDevices?.enumerateDevices) return;
    void navigator.mediaDevices
      .enumerateDevices()
      .then((devices) => setInputs(devices.filter((d) => d.kind === "audioinput")));
  }, [refreshKey]);
  return inputs;
}
