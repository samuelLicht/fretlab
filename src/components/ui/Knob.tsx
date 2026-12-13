import { useRef, type KeyboardEvent, type PointerEvent, type WheelEvent } from "react";

interface KnobProps {
  label: string;
  value: number;
  min?: number;
  max?: number;
  step?: number;
  onChange: (value: number) => void;
  /** Texto bajo la perilla; por defecto el valor numérico. */
  display?: string;
}

const SWEEP = 270;

/** Perilla giratoria: arrastra arriba/abajo, usa la rueda o las flechas. */
export function Knob({ label, value, min = 0, max = 10, step = 0.5, onChange, display }: KnobProps) {
  const drag = useRef<{ y: number; start: number } | null>(null);
  const clamp = (v: number) => Math.min(max, Math.max(min, Math.round(v / step) * step));
  const angle = ((value - min) / (max - min)) * SWEEP - SWEEP / 2;

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { y: e.clientY, start: value };
  };
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (!drag.current) return;
    const delta = ((drag.current.y - e.clientY) / 150) * (max - min);
    onChange(clamp(drag.current.start + delta));
  };
  const onPointerUp = () => {
    drag.current = null;
  };
  const onWheel = (e: WheelEvent<HTMLDivElement>) => onChange(clamp(value + (e.deltaY < 0 ? step : -step)));
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "ArrowUp" || e.key === "ArrowRight") onChange(clamp(value + step));
    if (e.key === "ArrowDown" || e.key === "ArrowLeft") onChange(clamp(value - step));
  };

  return (
    <div className="flex flex-col items-center gap-2">
      <div
        role="slider"
        tabIndex={0}
        aria-label={label}
        aria-valuemin={min}
        aria-valuemax={max}
        aria-valuenow={value}
        className="relative h-16 w-16 cursor-ns-resize touch-none rounded-full bg-gradient-to-b from-neutral-600 to-neutral-900 shadow-[inset_0_1px_0_rgb(255_255_255/0.15),0_6px_16px_rgb(0_0_0/0.4)] outline-none focus-visible:ring-2 focus-visible:ring-white/40"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onWheel={onWheel}
        onKeyDown={onKeyDown}
      >
        <div className="absolute inset-0" style={{ transform: `rotate(${angle}deg)` }}>
          <div className="absolute left-1/2 top-1.5 h-4 w-0.5 -translate-x-1/2 rounded-full bg-ink" />
        </div>
      </div>
      <div className="text-center">
        <div className="text-xs font-medium text-ink">{label}</div>
        <div className="text-[11px] text-ink-muted tabular-nums">{display ?? value.toFixed(1)}</div>
      </div>
    </div>
  );
}
