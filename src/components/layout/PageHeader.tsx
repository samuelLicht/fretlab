import type { ReactNode } from "react";
import { PhaseBadge } from "../ui/PhaseBadge";

interface PageHeaderProps {
  title: string;
  description?: string;
  phase?: number;
  actions?: ReactNode;
}

export function PageHeader({ title, description, phase, actions }: PageHeaderProps) {
  return (
    <div className="mb-6 flex items-start justify-between gap-4">
      <div>
        <div className="flex items-center gap-2">
          <h1 className="text-xl font-semibold tracking-tight">{title}</h1>
          {phase !== undefined && <PhaseBadge phase={phase} />}
        </div>
        {description && <p className="mt-1 text-sm text-ink-soft">{description}</p>}
      </div>
      {actions && <div className="flex items-center gap-2">{actions}</div>}
    </div>
  );
}
