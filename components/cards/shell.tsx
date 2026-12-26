import type { ReactNode } from "react";
import { Tag } from "@/components/ui/Tag";
import { cn, countText, formatBudget } from "@/lib/utils";

export const offersText = (n: number) => (n ? countText(n, ["عرض واحد", "عرضان", "عروض", "عرضًا"]) : "لا عروض");

/** «6 أيام» حتى الانتهاء، أو `null` حين انتهى أو لا تاريخ له. */
export function daysTo(expiresAt?: string | null): string | null {
  const days = expiresAt ? Math.ceil((new Date(expiresAt).getTime() - Date.now()) / 86_400_000) : 0;
  return days > 0 ? countText(days, ["يوم", "يومان", "أيام", "يومًا"]) : null;
}

/** «بقي 6 أيام» من تاريخ الانتهاء. */
export function daysLeft(expiresAt?: string | null): string {
  if (!expiresAt) return "";
  const days = daysTo(expiresAt);
  return days ? `بقي ${days}` : "انتهى";
}

/** رقعة من خريطة ودائرة: «في هذه الناحية تقريباً». ستّ رقع، وكل طلب يثبت على واحدة. */
export function ZoneMap({ seed, className, large = false }: { seed: number; className?: string; large?: boolean }) {
  return (
    <span aria-hidden className={cn("relative block overflow-hidden bg-mapLand", className)}>
      <img src={`/map/zone-${(seed % 6) + 1}.webp`} alt="" width={520} height={360} loading="lazy"
        className={cn("absolute left-1/2 top-1/2 max-w-none -translate-x-1/2 -translate-y-1/2", large && "min-h-full min-w-full object-cover")} />
      <span className={cn("absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-gold bg-gold/25", large ? "h-48 w-48" : "h-23 w-23")} />
    </span>
  );
}

const ROW = "flex flex-col items-stretch gap-4.5 rounded-2xl border border-divider bg-surface p-3 sm:min-h-34 sm:flex-row";

/** صفّ الطلب: أين، ثم ما المطلوب، وبكم. لطلب العقار وطلب الخدمة معاً. */
export function RequestRow({ id, title, subtitle, budget, currency, offers, expiresAt }: {
  id: number; title: string; subtitle: string; budget?: string | number | null; currency?: string | null; offers: number; expiresAt?: string | null;
}) {
  return (
    <span className={cn(ROW, "transition-shadow hover:shadow-float")}>
      <ZoneMap seed={id} className="h-32.5 shrink-0 rounded-tile sm:h-auto sm:w-47.5" />
      <span className="flex min-w-0 flex-1 flex-col justify-between gap-2.5 py-1.5">
        <span className="block">
          <span className="line-clamp-2 text-title text-textPrimary">{title}</span>
          <span className="line-clamp-1 text-body text-textSecondary">{subtitle}</span>
        </span>
        <span className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5">
          <span className="text-title text-textPrimary">{budget && Number(budget) > 0 ? `حتى ${formatBudget(budget, currency)}` : "قابل للتفاوض"}</span>
          <span className="flex items-center gap-2.5 text-caption font-semibold text-textSecondary">
            {daysLeft(expiresAt)}
            <Tag tone="soft" className="h-7.5">{offersText(offers)}</Tag>
          </span>
        </span>
      </span>
    </span>
  );
}

export function RowSkeleton() {
  return (
    <div className={cn(ROW, "animate-pulse")} aria-hidden>
      <div className="h-32.5 rounded-tile bg-divider sm:h-auto sm:w-47.5" />
      <div className="flex-1 space-y-3 py-1.5">
        <div className="h-5 w-3/5 rounded-full bg-divider" />
        <div className="h-4 w-2/5 rounded-full bg-divider" />
        <div className="h-5 w-1/3 rounded-full bg-divider" />
      </div>
    </div>
  );
}
