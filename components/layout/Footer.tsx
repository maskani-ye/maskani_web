"use client";

/**
 * التذييل: العلامة والأسواق، ثم ثلاثة أعمدة، ثم الحقوق.
 * الأسواق من السياق لا من قائمة مكتوبة، ففتح سوق جديد يظهر هنا وحده.
 */

import Link from "@/components/nav/MarketLink";
import NextLink from "next/link";
import { usePathname } from "next/navigation";
import { Logo } from "@/components/brand/Logo";
import { Shell } from "@/components/layout/PageShell";
import { useCountry } from "@/context/CountryContext";
import { APK_URL, APPGALLERY_URL } from "@/lib/appDownload";
import { useOnScreen } from "@/components/campaigns/onScreen";
import { cn } from "@/lib/utils";
import { marketPath, splitMarket } from "@/lib/markets";

const COLUMNS = [
  {
    title: "تصفّح",
    links: [
      { href: "/properties", label: "العقارات" },
      { href: "/services", label: "الخدمات" },
      { href: "/requests", label: "الطلبات" },
      { href: "/reports", label: "البلاغات" },
    ],
  },
  {
    title: "أدوات وأدلّة",
    links: [
      { href: "/tools/installment", label: "حاسبة الأقساط" },
      { href: "/tools/area-converter", label: "محوّل المساحات" },
      { href: "/blog", label: "المدونة" },
      { href: "/help", label: "المساعدة" },
    ],
  },
  {
    title: "مسكني",
    links: [
      { href: "/about", label: "عن مسكني" },
      { href: "/offices", label: "للمكاتب العقارية" },
      { href: "/investors", label: "للمستثمرين" },
      { href: "/contact", label: "تواصل معنا" },
    ],
  },
];

const LINK = "inline-flex min-h-10 items-center whitespace-nowrap text-small text-onDarkHigh md:text-body transition-colors hover:text-surface";
const LEGAL = "inline-flex min-h-11 items-center hover:text-surface";

export function Footer() {
  const { countries, code } = useCountry();
  const current = splitMarket(usePathname() || "/").market ?? code.toLowerCase();
  const { ref: rights } = useOnScreen<HTMLDivElement>();

  return (
    <footer className="relative bg-primary pb-5 pt-12 text-surface">
      <Shell>
        <div className="grid grid-cols-[auto_auto_auto] justify-between gap-x-2.5 gap-y-7 md:flex md:flex-wrap md:gap-8 xl:flex-nowrap">
          <div className="col-span-3 md:max-xl:basis-full xl:max-w-brand">
            <Logo size="lg" tone="light" />
            <p className="mb-4.5 mt-3.5 text-small text-onDark md:text-body">ترى العقار على الخريطة، وتكلّم صاحبه مباشرة.</p>
            {countries.length > 0 && (
              <nav aria-label="الأسواق" className="grid grid-cols-3 gap-1.5 md:flex md:flex-wrap">
                {countries.map((c) => {
                  const active = c.code.toLowerCase() === current;
                  return (
                    <NextLink
                      key={c.id}
                      href={marketPath(c.code.toLowerCase())}
                      aria-current={active ? "true" : undefined}
                      className={cn(
                        "inline-flex min-h-10 items-center justify-center rounded-full px-3.5 text-caption font-semibold transition-colors",
                        active ? "bg-gold text-onGold" : "bg-surface/10 text-surface hover:bg-surface/20",
                      )}
                    >
                      {c.name_ar}
                    </NextLink>
                  );
                })}
              </nav>
            )}
          </div>

          {COLUMNS.map((col) => (
            <nav key={col.title} aria-label={col.title}>
              <h2 className="mb-1.5 text-small font-bold md:text-body text-gold">{col.title}</h2>
              <ul>
                {col.links.map((l) => (
                  <li key={l.href}><Link href={l.href} className={LINK}>{l.label}</Link></li>
                ))}
              </ul>
            </nav>
          ))}
        </div>

        <div ref={rights} className="mt-7 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 border-t border-surface/15 pt-3 text-caption text-onDark">
          <span>{`© مسكني ${new Date().getFullYear()}`}</span>
          {/* على الجوّال سطر وحدهما، فتبقى الحقوق في سطر واحد */}
          <span className="flex gap-x-5 max-md:order-first max-md:basis-full md:ms-auto md:me-2">
            <a href={APK_URL} className={LEGAL}>تطبيق أندرويد</a>
            <a href={APPGALLERY_URL} className={LEGAL}>AppGallery</a>
          </span>
          <span className="flex gap-x-5">
            <NextLink href="/terms" className={LEGAL}>شروط الاستخدام</NextLink>
            <NextLink href="/privacy" className={LEGAL}>سياسة الخصوصية</NextLink>
          </span>
        </div>
      </Shell>
    </footer>
  );
}

export default Footer;
