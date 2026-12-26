"use client";

import { LiveMap, useCenterOf } from "@/components/map";
import { STREET_ZOOM } from "@/components/map/constants";
import { cn } from "@/lib/utils";

/** ناحية من مدينة بدائرة: «هنا تقريباً». مشهد لا أداة، فلا تتحرّك تحت دائرتها. */
export function AreaMap({ cityId, cityName, label, tone = "gold", className }: { cityId?: number | null; cityName?: string | null; label: string; tone?: "gold" | "danger"; className?: string }) {
  return (
    <div className={cn("relative overflow-hidden rounded-3xl bg-mapLand", className)}>
      <div aria-hidden className="pointer-events-none absolute inset-0"><LiveMap center={useCenterOf(cityId, cityName)} zoom={STREET_ZOOM} controls={false} /></div>
      <span aria-hidden className={cn("absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border-3", tone === "gold" ? "h-57.5 w-57.5 border-gold bg-gold/25" : "h-52.5 w-52.5 border-danger bg-danger/15")} />
      <span className="absolute bottom-4 start-4 rounded-full bg-surface px-4 py-2 text-caption font-semibold text-textPrimary shadow-e2">{label}</span>
    </div>
  );
}
