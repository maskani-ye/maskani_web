"use client";

// «مركز الطلبات» — قسمان شقيقان: طلبات العقارات وطلبات الخدمات، كما في التطبيق.
import Link from "@/components/nav/MarketLink";
import { cn } from "@/lib/utils";

const TABS = [
  { href: "/requests", label: "عقارات", key: "property" },
  { href: "/jobs", label: "خدمات", key: "service" },
] as const;

export function RequestsTabs({ active }: { active: "property" | "service" }) {
  return (
    <nav aria-label="أقسام الطلبات" className="flex w-full max-w-tabs gap-1 rounded-panel bg-track p-1">
      {TABS.map((t) => (
        <Link
          key={t.key}
          href={t.href}
          aria-current={active === t.key ? "page" : undefined}
          className={cn(
            "flex min-h-12 flex-1 items-center justify-center rounded-card text-body font-bold transition-colors",
            active === t.key ? "bg-primary text-onPrimary" : "text-textPrimary hover:bg-surface/60",
          )}
        >
          {t.label}
        </Link>
      ))}
    </nav>
  );
}
