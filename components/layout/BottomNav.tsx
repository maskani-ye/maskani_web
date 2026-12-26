"use client";

// شريط التنقّل السفلي على الجوّال واللوحيّ (xl:hidden) — مطابق لتطبيق Flutter:
// الرئيسية / العقارات / أضف / الطلبات / حسابي.
import Link from "@/components/nav/MarketLink";
import { splitMarket } from "@/lib/markets";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { useAuthGate } from "@/context/AuthGate";
import { cn } from "@/lib/utils";
import * as AppIcons from "@/lib/core/themes/app_icons";

const TABS = [
  { href: "/", label: "الرئيسية", icon: AppIcons.home2, exact: true },
  { href: "/properties", label: "العقارات", icon: AppIcons.buildings2 },
  { href: "/properties/create", label: "أضف عقارك", icon: AppIcons.addCircle, add: true },
  // ⚠️ `/jobs` قسمٌ شقيق لـ`/requests` — يُعلّم نفس التبويب (انظر Navbar).
  { href: "/requests", label: "الطلبات", icon: AppIcons.clipboardList, match: ["/requests", "/jobs"] },
  { href: "/profile", label: "حسابي", icon: AppIcons.userRounded, auth: true },
];

export function BottomNav() {
  const pathname = usePathname() || "/";
  const router = useRouter();
  const { user } = useAuth();
  const { requireAuth } = useAuthGate();
  // المقارنة على المسار **منزوع بادئة السوق** — انظر Navbar.
  const rest = splitMarket(pathname).rest || "/";

  return (
    <nav
      aria-label="التنقّل السفلي"
      className="fixed inset-x-0 bottom-0 z-50 border-t border-divider bg-surface pb-[env(safe-area-inset-bottom)] xl:hidden"
    >
      <div className="mx-auto flex max-w-xl items-center justify-between px-2">
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const active = tab.exact
            ? rest === tab.href
            : !tab.add && !rest.startsWith("/properties/create") && (tab.match ?? [tab.href]).some((m) => rest.startsWith(m));
          const onClick = (e: React.MouseEvent) => {
            if (tab.auth && !user) {
              e.preventDefault();
              requireAuth(() => router.push(tab.href));
            }
          };
          if (tab.add) {
            return (
              <Link key={tab.href} href={tab.href} aria-label={tab.label} className="mx-1 inline-flex h-13 w-13 shrink-0 items-center justify-center rounded-full bg-gold text-onGold">
                <AppIcons.addCircle className="h-7 w-7" />
              </Link>
            );
          }
          return (
            <Link
              key={tab.href}
              href={tab.href}
              onClick={onClick}
              aria-current={active ? "page" : undefined}
              className={cn("flex min-h-14 flex-1 flex-col items-center justify-center gap-0.5 py-1.5 transition-colors", active ? "text-primary" : "text-textSecondary")}
            >
              <Icon weight={active ? "Bold" : "Linear"} className="h-6 w-6" />
              <span className={cn("text-micro", active && "font-semibold")}>{tab.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
