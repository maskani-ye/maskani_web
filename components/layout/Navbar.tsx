"use client";

import { useEffect, useState } from "react";
import Link from "@/components/nav/MarketLink";
import { useRouter, usePathname } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { useAuthGate } from "@/context/AuthGate";
import { useCity } from "@/context/CityContext";
import { useCountry } from "@/context/CountryContext";
import { splitMarket } from "@/lib/markets";
import * as AppIcons from "@/lib/core/themes/app_icons";
import { Logo } from "@/components/brand/Logo";
import { Shell } from "@/components/layout/PageShell";
import { api } from "@/lib/api";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

/**
 * ⚠️ **`/jobs` يُعلّم «الطلبات»**: طلبات الخدمات قسمٌ شقيق لطلبات العقارات
 * (يتنقّل بينهما شريط `RequestsTabs`)، والتعليم يتبع **القسم** لا تطابق النصّ.
 */
const NAV_LINKS = [
  { href: "/properties", label: "العقارات", match: ["/properties", "/favorites"] },
  { href: "/services", label: "الخدمات", match: ["/services"] },
  { href: "/requests", label: "الطلبات", match: ["/requests", "/jobs"] },
  { href: "/reports", label: "البلاغات", match: ["/reports"] },
  { href: "/tools", label: "الأدوات", match: ["/tools"] },
  { href: "/blog", label: "المدونة", match: ["/blog"] },
];

const ACCOUNT_LINKS = [
  { href: "/profile", label: "حسابي", Icon: AppIcons.user },
  { href: "/chat", label: "المحادثات", Icon: AppIcons.chatRound },
  { href: "/notifications", label: "الإشعارات", Icon: AppIcons.bell },
  { href: "/favorites", label: "المفضّلة", Icon: AppIcons.heart },
  { href: "/saved-searches", label: "عمليات البحث المحفوظة", Icon: AppIcons.bookmark },
];

const ROUND = "inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-surface text-textPrimary shadow-e2 transition-shadow hover:shadow-float";

function UnreadDot({ count }: { count: number }) {
  if (count <= 0) return null;
  return (
    <span className="absolute -top-0.5 end-0 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-danger px-1 text-micro font-bold text-surface">
      {count > 99 ? "99+" : count}
    </span>
  );
}

/**
 * ترويسة الموقع فوق البحر: الشعار، الأقسام، الموقع المختار، الحساب، «أضف عقارك».
 *
 * اختيار السوق والمدينة زرٌّ واحد يفتح `/location` بخريطته، بدل قائمتين
 * منسدلتين متجاورتين. و`?next=` تعيد الزائر إلى حيث كان.
 */
export function Navbar({ floating = false }: { floating?: boolean }) {
  const { user, logout } = useAuth();
  const { requireAuth } = useAuthGate();
  const { cityName } = useCity();
  const { country } = useCountry();
  const router = useRouter();
  const pathname = usePathname() || "/";
  const [menuOpen, setMenuOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [chatUnread, setChatUnread] = useState(0);

  useEffect(() => { setMenuOpen(false); setAccountOpen(false); }, [pathname]);

  useEffect(() => {
    if (!menuOpen && !accountOpen) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") { setMenuOpen(false); setAccountOpen(false); } };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [menuOpen, accountOpen]);

  useEffect(() => {
    if (!user) { setChatUnread(0); return; }
    const fetchUnread = async () => {
      try {
        const res = await api.get("/chat/unread-count/");
        setChatUnread(res.data.unread_count ?? res.data.count ?? 0);
      } catch { /* العدّاد تحسينيّ — غيابه لا يعطّل شيئاً */ }
    };
    fetchUnread();
    const interval = setInterval(fetchUnread, 30000);
    return () => clearInterval(interval);
  }, [user]);

  const handleLogout = async () => {
    await logout();
    toast.success("تم تسجيل الخروج");
    router.push("/");
  };

  // المسار يحمل بادئة سوق (`/sa/properties`) والرابط مجرّد، فتُنزع قبل المقارنة.
  const rest = splitMarket(pathname).rest || "/";
  // إعلاني حين أضيفه أو أعدّله من حسابي، لا من تصفّح العقارات.
  const mine = /^\/properties\/(create|[^/]+\/edit)/.test(rest);
  const isActive = (match: string[]) => !mine && match.some((m) => rest.startsWith(m));
  const place = [cityName, country?.name_ar].filter(Boolean).join("، ") || "اختر مدينتك";
  const locationHref = `/location?next=${encodeURIComponent(pathname)}`;

  return (
    <header className="relative z-30">
      <Shell className="flex h-header items-center justify-between gap-3">
        <Link
          href="/"
          aria-label="مسكني، الصفحة الرئيسية"
          className={cn("flex min-h-13 items-center", floating && "rounded-full bg-surface px-5 py-1 shadow-e2")}
        >
          <Logo size={floating ? "pill" : "md"} />
        </Link>

        <nav aria-label="الأقسام" className={cn("hidden items-center gap-0.5 xl:flex", floating && "rounded-full bg-surface p-0.5 shadow-e2")}>
          {NAV_LINKS.map((l) => {
            const active = isActive(l.match);
            return (
              <Link
                key={l.href}
                href={l.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "inline-flex h-12 items-center rounded-full px-4 text-body font-semibold text-textPrimary transition-colors",
                  active ? (floating ? "bg-primary text-onPrimary" : "bg-surface shadow-e2") : "hover:bg-surface/70",
                )}
              >
                {l.label}
              </Link>
            );
          })}
        </nav>

        <div className="hidden items-center gap-2 xl:flex">
          <Link href={locationHref} rel="nofollow" className="inline-flex h-12 max-w-56 items-center gap-1.5 rounded-full bg-surface px-4 text-body font-semibold text-textPrimary shadow-e2 transition-shadow hover:shadow-float">
            <AppIcons.mapPoint weight="Bold" className="h-5 w-5 shrink-0 text-gold" />
            <span className="truncate">{place}</span>
          </Link>

          <div className="relative">
            <button
              type="button"
              aria-label={user ? "حسابي" : "تسجيل الدخول"}
              aria-haspopup={user ? "menu" : undefined}
              aria-expanded={user ? accountOpen : undefined}
              onClick={() => (user ? setAccountOpen((v) => !v) : requireAuth())}
              className={cn(ROUND, "relative")}
            >
              {user?.avatar ? (
                <img src={user.avatar} alt="" className="h-full w-full rounded-full object-cover" />
              ) : (
                <AppIcons.userCircle className="h-6 w-6" />
              )}
              <UnreadDot count={chatUnread} />
            </button>

            {accountOpen && user && (
              <>
                <button type="button" aria-label="إغلاق قائمة الحساب" className="fixed inset-0 z-40 cursor-default" onClick={() => setAccountOpen(false)} />
                <div role="menu" className="absolute end-0 top-14 z-50 w-72 rounded-2xl bg-surface p-2 shadow-panel">
                  <p className="truncate px-3 pb-2 pt-1 text-body font-bold text-textPrimary">{user.full_name}</p>
                  {ACCOUNT_LINKS.map(({ href, label, Icon }) => (
                    <Link key={href} role="menuitem" href={href} className="flex min-h-tap items-center gap-3 rounded-xl px-3 text-body text-textPrimary hover:bg-background">
                      <Icon className="h-5 w-5 text-primary" />
                      <span className="flex-1">{label}</span>
                      {href === "/chat" && chatUnread > 0 && <span className="text-caption font-bold text-danger">{chatUnread}</span>}
                    </Link>
                  ))}
                  {user.role === "admin" && (
                    <Link role="menuitem" href="/admin" /* robots-ok: لا يُعرَض إلا لمن دوره admin فلا يصل زاحفٌ إليه */ className="flex min-h-tap items-center gap-3 rounded-xl px-3 text-body text-textPrimary hover:bg-background">
                      <AppIcons.settings className="h-5 w-5 text-primary" />
                      لوحة الإدارة
                    </Link>
                  )}
                  <button type="button" role="menuitem" onClick={handleLogout} className="mt-1 flex min-h-tap w-full items-center gap-3 rounded-xl border-t border-divider px-3 text-body text-danger hover:bg-danger-50">
                    <AppIcons.logout2 className="h-5 w-5" />
                    تسجيل الخروج
                  </button>
                </div>
              </>
            )}
          </div>

          <Link href="/properties/create" className="inline-flex h-12 items-center rounded-xl bg-gold px-5 text-body font-bold text-onGold transition-colors hover:bg-goldLight">
            أضف عقارك
          </Link>
        </div>

        <button type="button" aria-label="القائمة" aria-expanded={menuOpen} onClick={() => setMenuOpen(true)} className={cn(ROUND, "relative xl:hidden")}>
          <AppIcons.hamburgerMenu className="h-6 w-6" />
          <UnreadDot count={chatUnread} />
        </button>
      </Shell>

      {menuOpen && (
        <div className="fixed inset-0 z-60 xl:hidden">
          <button type="button" aria-label="إغلاق القائمة" onClick={() => setMenuOpen(false)} className="absolute inset-0 h-full w-full bg-primaryDark/45" />
          <div className="absolute inset-x-3 top-3 max-h-menu overflow-y-auto rounded-3xl bg-surface p-4 shadow-panel sm:end-auto sm:w-panel">
            <div className="mb-1 flex items-center justify-between ps-1">
              <Logo size="sm" />
              <button type="button" aria-label="إغلاق" onClick={() => setMenuOpen(false)} className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-background">
                <AppIcons.closeCircle className="h-6 w-6" />
              </button>
            </div>
            <nav aria-label="القائمة">
              {NAV_LINKS.map((l) => (
                <Link key={l.href} href={l.href} aria-current={isActive(l.match) ? "page" : undefined}
                  className="flex min-h-13 items-center justify-between border-b border-divider px-1 text-title text-textPrimary aria-[current=page]:text-primaryLight">
                  {l.label}
                  <AppIcons.altArrowLeft className="h-5 w-5 text-textHint" />
                </Link>
              ))}
            </nav>
            <Link href={locationHref} rel="nofollow" className="flex min-h-13 items-center gap-2 px-1 text-body font-semibold text-textPrimary">
              <AppIcons.mapPoint weight="Bold" className="h-5 w-5 text-gold" />
              <span className="truncate">{place}</span>
              <span className="ms-auto text-caption text-primary">تغيير</span>
            </Link>
            {user ? (
              <div className="mb-2 grid grid-cols-2 gap-2">
                {ACCOUNT_LINKS.slice(0, 4).map(({ href, label, Icon }) => (
                  <Link key={href} href={href} className="flex min-h-13 items-center gap-2 rounded-xl bg-background px-3 text-body font-semibold text-textPrimary">
                    <Icon className="h-5 w-5 text-primary" />
                    <span className="truncate">{label}</span>
                    {href === "/chat" && chatUnread > 0 && <span className="ms-auto text-caption font-bold text-danger">{chatUnread}</span>}
                  </Link>
                ))}
              </div>
            ) : (
              <button type="button" onClick={() => { setMenuOpen(false); requireAuth(); }} className="mb-2 flex min-h-13 w-full items-center justify-center gap-2 rounded-xl bg-primary-100 text-body font-bold text-primary">
                <AppIcons.userRounded className="h-5 w-5" />
                تسجيل الدخول
              </button>
            )}
            <Link href="/properties/create" className="flex min-h-13 w-full items-center justify-center rounded-xl bg-gold text-body font-bold text-onGold">
              أضف عقارك
            </Link>
            {user && (
              <button type="button" onClick={handleLogout} className="mt-1 flex min-h-tap w-full items-center justify-center text-body font-semibold text-danger">
                تسجيل الخروج
              </button>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
