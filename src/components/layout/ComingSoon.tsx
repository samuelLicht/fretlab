import type { FeatureModule } from "../../features/registry";
import { GlassCard } from "../ui/GlassCard";
import { PageHeader } from "./PageHeader";

export function ComingSoon({ module }: { module: FeatureModule }) {
  const Icon = module.icon;
  return (
    <>
      <PageHeader title={module.label} description={module.description} phase={module.phase} />
      <GlassCard className="flex flex-col items-center gap-3 py-16 text-center">
        <Icon size={32} strokeWidth={1.5} className="text-ink-muted" />
        <p className="text-sm text-ink-soft">Este módulo llega en la fase {module.phase}.</p>
      </GlassCard>
    </>
  );
}
