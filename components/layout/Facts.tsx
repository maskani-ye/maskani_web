import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** ثلاثة أرقام تُقرأ بنظرة. `inset` لما يقع داخل لوحة. */
export function Facts({ items, inset = false, className }: { items: { value: ReactNode; label: string }[]; inset?: boolean; className?: string }) {
  return (
    <dl className={cn("grid", inset ? "gap-2.5" : "gap-3", items.length === 2 ? "grid-cols-2" : "grid-cols-3", className)}>
      {items.map((f) => (
        <div key={f.label} className={cn("flex min-w-0 flex-col-reverse justify-end", inset ? "rounded-tile bg-background p-4.5 text-center" : "rounded-2xl border border-divider bg-surface px-4 py-4.5 md:px-5.5")}>
          <dt className="text-caption text-textSecondary">{f.label}</dt>
          <dd className={cn("text-textPrimary", inset ? "text-h1" : "text-h2")}>{f.value}</dd>
        </div>
      ))}
    </dl>
  );
}
