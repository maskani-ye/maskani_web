import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** وسم صغير فوق صورة أو بجانب عنوان. */
export function Tag({ children, tone = "surface", className }: { children: ReactNode; tone?: "surface" | "soft" | "primary" | "gold" | "danger" | "warning"; className?: string }) {
  const tones = { surface: "bg-surface text-primary", soft: "bg-primary-100 text-primary", primary: "bg-primary text-onPrimary", gold: "bg-gold text-onGold", danger: "bg-danger-50 text-danger-700", warning: "bg-warning-50 text-warning-700" };
  return <span className={cn("inline-flex h-6.5 items-center gap-1 whitespace-nowrap rounded-full px-2.5 text-micro font-semibold", tones[tone], className)}>{children}</span>;
}
