interface PhaseBadgeProps {
  phase: number;
}

export function PhaseBadge({ phase }: PhaseBadgeProps) {
  return (
    <span className="rounded-full bg-white/8 px-2 py-0.5 text-[11px] font-medium text-ink-soft">
      Fase {phase}
    </span>
  );
}
