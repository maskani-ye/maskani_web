"use client";

import ActivityPanel from "@/components/admin/ActivityPanel";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { useAuthGate } from "@/context/AuthGate";
import { Drawer } from "@/components/ui/Drawer";
import {
  GraphNewUp, UsersGroupRounded, ShieldWarning, MapPoint,
  Buildings2, Settings, Home2, ChatRound, ChatRoundDots, Widget,
  City, Logout2, HamburgerMenu, CloseCircle,
  ShieldCheck, DangerTriangle, Bell,
  Case, ChartSquare, Global, HeadphonesRound, MagniferBug, NotebookBookmark, HashtagSquare, Stars,
  ServerSquare,
  DocumentAdd,
  Dollar,
  Sale,
} from "@solar-icons/react";

// عناصر التنقّل مجمّعة حسب التخصّص/الوظيفة. الترتيب ثابت ومطابق لتطبيق الإدارة.
const NAV_GROUPS = [
  {
    title: "نظرة عامة",
    items: [
      { href: "/admin",           label: "لوحة التحكم", icon: GraphNewUp },
      { href: "/admin/analytics", label: "التحليلات",   icon: ChartSquare },
      { href: "/admin/seo",       label: "الفهرسة وSEO", icon: MagniferBug },
      { href: "/admin/traffic",   label: "حركة النطاق",  icon: Global },
    ],
  },
  {
    title: "المستخدمون",
    items: [
      { href: "/admin/users",        label: "المستخدمون",    icon: UsersGroupRounded },
      { href: "/admin/verification", label: "طلبات التوثيق", icon: ShieldCheck },
    ],
  },
  {
    title: "العقارات",
    items: [
      { href: "/admin/properties", label: "العقارات",    icon: Buildings2 },
      { href: "/admin/properties/import", label: "استيراد جماعي", icon: DocumentAdd },
      { href: "/admin/requests", label: "طلبات عقارية", icon: ChatRound },
    ],
  },
  {
    title: "الخدمات",
    items: [
      { href: "/admin/services", label: "مزودو الخدمة", icon: Settings },
      { href: "/admin/jobs",     label: "طلبات الخدمة", icon: Case },
    ],
  },
  {
    title: "التواصل",
    items: [
      { href: "/admin/conversations", label: "المحادثات",     icon: ChatRoundDots },
      { href: "/admin/assistant",     label: "مساعد مسكني",   icon: Stars },
      { href: "/admin/helpdesk",      label: "مركز المساعدة", icon: HeadphonesRound },
      { href: "/admin/broadcast",     label: "الإشعارات",     icon: Bell },
      { href: "/admin/notification-templates", label: "قوالب الإشعارات", icon: Bell },
      { href: "/admin/campaigns", label: "الإعلانات", icon: Sale },
    ],
  },
  {
    title: "الرقابة والسلامة",
    items: [
      { href: "/admin/reports", label: "البلاغات",         icon: ShieldWarning },
      { href: "/admin/flags",   label: "بلاغات المستخدمين", icon: DangerTriangle },
    ],
  },
  {
    title: "الإعدادات والبيانات",
    items: [
      { href: "/admin/property-types", label: "أنواع العقارات", icon: MapPoint },
      { href: "/admin/categories", label: "أصناف الخدمات",  icon: Widget },
      { href: "/admin/cities",     label: "المدن والدول",   icon: City },
      { href: "/admin/currencies", label: "العملات",        icon: Dollar },
      { href: "/admin/settings",   label: "إعدادات المنصّة", icon: Settings },
    ],
  },
  {
    title: "البنية والخدمات",
    items: [
      { href: "/admin/infrastructure", label: "الخدمات",          icon: ServerSquare },
      { href: "/admin/ai",             label: "الذكاء الاصطناعي", icon: Stars },
      { href: "/admin/agents",         label: "وكلاء الذكاء",     icon: Stars },
    ],
  },
  {
    // قسم ثانوي — في آخر القائمة (ليس أساسياً)
    title: "المدونة",
    items: [
      { href: "/admin/blog",            label: "المقالات",   icon: NotebookBookmark },
      { href: "/admin/blog/categories", label: "التصنيفات", icon: HashtagSquare },
    ],
  },
];

// قائمة مسطّحة مشتقّة — تُستخدم لتحديد العنصر النشط وعنوان الصفحة.
const NAV = NAV_GROUPS.flatMap((g) => g.items);

function isActive(href: string, pathname: string) {
  return href === "/admin" ? pathname === href : pathname.startsWith(href);
}

/** `useLayoutEffect` يحذّر أثناء التصيير على الخادم — نسقط إلى `useEffect` هناك. */
const useIsomorphicLayoutEffect =
  typeof window !== "undefined" ? useLayoutEffect : useEffect;

/**
 * محتوى الشريط الجانبي — مكوّن مستقلّ على مستوى الوحدة لا دالة داخل التخطيط.
 *
 * تعريفه داخل `AdminLayout` كان ينتج **نوع مكوّن جديداً مع كل تصيير**، فتُفكّك
 * شجرته وتُبنى من جديد ويضيع موضع تمريره كلّما تغيّرت أي حالة في التخطيط.
 *
 * ⚠️ يُرسَم **مرّتين**: الشريط الثابت على الشاشات الكبيرة، ودرج الجوال الذي يبقى
 * في الشجرة دائماً (يُخفى بالإزاحة لا بالإزالة). لذلك تعيش مراجع التمرير هنا —
 * نسخةٌ لكل شريط — بدل مراجع مشتركة كانت تُكتب بعناصر الدرج المخفيّ فيبقى
 * الشريط الحقيقيّ في أعلاه مهما فعلنا.
 */
function SidebarInner({
  pathname, activeHref, user, onNavigate, onLogout,
}: {
  pathname: string;
  activeHref?: string;
  user: { full_name?: string | null; phone?: string | null } | null;
  onNavigate?: () => void;
  onLogout: () => void;
}) {
  const navRef = useRef<HTMLElement | null>(null);
  const activeRef = useRef<HTMLAnchorElement | null>(null);

  // زرّ الصفحة الحالية يبقى في وسط المرأى بعد كل انتقال.
  useIsomorphicLayoutEffect(() => {
    const nav = navRef.current;
    const item = activeRef.current;
    // الدرج المخفيّ ارتفاعه صفر — لا نلمسه، وإلا حسبنا موضعاً بلا معنى.
    if (!nav || !item || nav.clientHeight === 0) return;
    const top = item.offsetTop - nav.clientHeight / 2 + item.clientHeight / 2;
    nav.scrollTop = Math.max(0, top);
  }, [pathname]);

  return (
    <>
    {/* الشعار */}
    <div className="flex items-center gap-2 px-5 py-5 border-b border-muted-100">
      <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
        <img src="/brand/mark.png" alt="" className="h-5 w-5 object-contain" />
      </div>
      <div>
        <p className="font-bold text-ink text-body leading-tight">مسكني</p>
        <p className="text-caption text-muted">لوحة الإدارة</p>
      </div>
    </div>

    {/* التنقّل — مجمّع حسب الوظيفة */}
    <nav ref={navRef} className="flex-1 py-4 px-3 overflow-y-auto">
      {NAV_GROUPS.map((group, gi) => (
        <div key={group.title} className={gi === 0 ? "" : "mt-5"}>
          <p className="px-3 pb-1.5 text-micro font-bold uppercase tracking-wide text-muted">
            {group.title}
          </p>
          <div className="space-y-1">
            {group.items.map(({ href, label, icon: Icon }) => {
              // الأطول تطابقاً فقط يُبرَز (وإلا أُبرِزت /admin/blog مع /admin/blog/categories معاً)
              const active = href === activeHref;
              return (
                <Link
                  key={href}
                  href={href}
                  ref={active ? activeRef : undefined}
                  onClick={onNavigate}
                  className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-body font-medium transition-colors ${
                    active
                      ? "bg-primary/10 text-primary"
                      : "text-muted-600 hover:bg-muted-50 hover:text-ink"
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  {label}
                </Link>
              );
            })}
          </div>
        </div>
      ))}
    </nav>

    {/* معلومات المشرف + تسجيل الخروج */}
    <div className="px-4 py-4 border-t border-muted-100 space-y-3">
      <div className="flex items-center gap-2">
        <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold text-caption shrink-0">
          {(user?.full_name ?? "؟").charAt(0)}
        </div>
        <div className="min-w-0">
          <p className="text-caption font-semibold text-ink truncate">{user?.full_name}</p>
          <p className="text-caption text-muted">مشرف</p>
        </div>
      </div>
      <button
        onClick={onLogout}
        className="flex w-full items-center gap-2 px-3 py-2 rounded-xl text-body font-medium text-danger-600 hover:bg-danger-50 transition-colors"
      >
        <Logout2 className="h-4 w-4 shrink-0" />
        تسجيل الخروج
      </button>
    </div>
  </>
  );
}

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const { user, loading, logout } = useAuth();
  const { requireAuth } = useAuthGate();
  const router   = useRouter();
  const pathname = usePathname();
  const [drawerOpen, setDrawerOpen] = useState(false);


  useEffect(() => {
    if (loading) return;
    // زائر → نافذة الدخول المنبثقة (لا شاشة دخول)؛ مستخدم غير مشرف → الرئيسية.
    if (!user) { requireAuth(undefined, () => router.push("/")); return; }
    if (user.role !== "admin") router.push("/");
  }, [user, loading, router]);

  // أغلق الدرج عند التنقّل بين الصفحات
  useEffect(() => {
    setDrawerOpen(false);
  }, [pathname]);

  if (loading || !user || user.role !== "admin") return null;

  const activeItem = [...NAV].sort((a, b) => b.href.length - a.href.length).find((n) => isActive(n.href, pathname));
  const pageTitle  = activeItem?.label ?? "لوحة الإدارة";

  const handleLogout = async () => {
    await logout();
    router.push("/");
  };


  return (
    <div className="flex min-h-screen bg-cream" dir="rtl">
      {/* الشريط الجانبي الثابت — يظهر من lg فأكثر */}
      <aside className="hidden lg:flex w-56 shrink-0 bg-white border-l border-muted-100 flex-col sticky top-0 h-screen">
        <SidebarInner pathname={pathname} activeHref={activeItem?.href}
                      user={user} onLogout={handleLogout} />
      </aside>

      {/* درج الجوال — ينزلق من اليمين (RTL) */}
      <Drawer open={drawerOpen} onClose={() => setDrawerOpen(false)} side="right" className="!bg-white lg:hidden">
        <div className="flex items-center justify-between px-4 py-3 border-b border-muted-100">
          <span className="text-body font-bold text-ink">القائمة</span>
          <button
            onClick={() => setDrawerOpen(false)}
            className="p-1.5 rounded-lg text-muted-500 hover:bg-muted-100"
            aria-label="إغلاق القائمة"
          >
            <CloseCircle className="h-5 w-5" />
          </button>
        </div>
        <SidebarInner pathname={pathname} activeHref={activeItem?.href} user={user}
                      onLogout={handleLogout} onNavigate={() => setDrawerOpen(false)} />
      </Drawer>

      {/* العمود الرئيسي */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* الشريط العلوي */}
        <header className="sticky top-0 z-30 flex items-center gap-3 h-14 px-4 lg:px-6 bg-white/85 glass border-b border-muted-100">
          <button
            onClick={() => setDrawerOpen(true)}
            className="lg:hidden p-2 -mr-2 rounded-lg text-muted-600 hover:bg-muted-100"
            aria-label="فتح القائمة"
          >
            <HamburgerMenu className="h-5 w-5" />
          </button>
          <h1 className="text-body font-bold text-ink truncate">{pageTitle}</h1>
          {/* خانة يمينية للإجراءات المستقبلية */}
          <div className="ms-auto flex items-center gap-2" />
        </header>

        <main className="flex-1 min-w-0 overflow-x-hidden">{children}</main>
      </div>

      <ActivityPanel />
    </div>
  );
}
