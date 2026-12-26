"use client";

/**
 * بوّابة الأسواق: خريطة ستّ دول، ولوحة يختار منها الزائر سوقه.
 *
 * الاختيار يرفع الدولة على الخريطة ويُظهر مدنها وصورة منها، والدخول بزرّ واحد:
 * إلى السوق مباشرة لمن له مدينة فيه، وإلى اختيار المدينة لغيره.
 *
 * كل دولة رابط إلى سوقها، في القائمة وعلى الخريطة: على اتصال بطيء تظهر الصفحة
 * قبل أن يصل كودها بثوانٍ، والنقر حينها يدخل السوق بدل أن يضيع.
 */

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Logo } from "@/components/brand/Logo";
import { MarketsMap, type MarketLinkProps } from "@/components/map/MarketsMap";
import { buttonClass } from "@/components/ui/buttonClass";
import { useCity } from "@/context/CityContext";
import { useCountry } from "@/context/CountryContext";
import type { MarketCode } from "@/lib/markets";
import * as AppIcons from "@/lib/core/themes/app_icons";
import { cn, countText } from "@/lib/utils";

export interface Market {
  code: MarketCode;
  nameAr: string; nameEn: string;
  citiesAr: string; citiesEn: string;
  /** عدد العقارات المعروضة، وnull حين يتعذّر جلبه */
  count: number | null;
}

type Lang = "ar" | "en";
const LANG_KEY = "maskani_landing_lang";

const T = {
  ar: {
    links: [["المدونة", "/blog"], ["عن مسكني", "/about"]], other: "English",
    title: "اختر سوقك", lead: "كل ما ستراه بعد هذه الخطوة يخصّ البلد الذي تختاره.",
    fresh: "سوق جديد", count: (n: number) => countText(n, ["عقار واحد", "عقاران", "عقارات", "عقارًا"]),
    enter: (name: string) => `ادخل سوق ${name}`,
  },
  en: {
    links: [["Blog", "/blog"], ["About", "/about"]], other: "العربية",
    title: "Choose your market", lead: "Everything after this step is for the country you pick.",
    fresh: "New market", count: (n: number) => (n === 1 ? "1 listing" : `${n} listings`),
    enter: (name: string) => `Enter ${name}`,
  },
};

export default function LandingClient({ markets }: { markets: Market[] }) {
  const { code } = useCountry();
  const { cityId } = useCity();
  const [picked, setPicked] = useState<MarketCode | null>(null);
  const [over, setOver] = useState<MarketCode | null>(null);
  const [lang, setLang] = useState<Lang>("ar");
  const t = T[lang];

  // اللغة تُقرأ بعد الترطيب: الخادم يكتب العربية دائماً.
  useEffect(() => {
    try {
      if (localStorage.getItem(LANG_KEY) === "en") setLang("en");
    } catch { /* تخزين محجوب: تبقى العربية */ }
  }, []);

  const switchLang = () => {
    const next = lang === "ar" ? "en" : "ar";
    setLang(next);
    try { localStorage.setItem(LANG_KEY, next); } catch { /* لا شيء */ }
  };

  // بلد الزائر مختار مسبقاً حتى يختار غيره.
  const home = code.toLowerCase();
  const active = markets.find((m) => m.code === (picked ?? home)) ?? markets[0];
  const name = (m: Market) => (lang === "ar" ? m.nameAr : m.nameEn);
  const hrefOf = (m: MarketCode) => (cityId && m === home ? `/${m}` : `/location?market=${m}&next=/${m}`);
  // المرور لا يختار: لو اختار لتبدّل السوق في الطريق إلى زرّ الدخول. واللمس لا مرور فيه.
  const linkOf = (m: MarketCode): MarketLinkProps => ({
    href: hrefOf(m),
    onClick: (e) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey) return; // فتح في تبويب جديد
      e.preventDefault();
      setPicked(m);
    },
    onPointerEnter: (e) => { if (e.pointerType === "mouse") setOver(m); },
    onPointerLeave: () => setOver(null),
  });

  return (
    <main dir={lang === "ar" ? "rtl" : "ltr"} lang={lang} className="markets">
      <MarketsMap active={active.code} over={over} names={Object.fromEntries(markets.map((m) => [m.code, name(m)]))} lang={lang} linkOf={linkOf} />

      <div className="pointer-events-none relative mx-auto h-full w-full max-w-shell px-4 lg:px-10">
        <header className="flex h-header items-center justify-between">
          <Logo size="gate" className="pointer-events-auto" />
          <nav aria-label={lang === "ar" ? "روابط" : "Links"} className="pointer-events-auto hidden gap-1 md:flex">
            {t.links.map(([label, to]) => <Link key={to} href={to} className={LINK}>{label}</Link>)}
            <button type="button" onClick={switchLang} lang={lang === "ar" ? "en" : "ar"} className={LINK}>{t.other}</button>
          </nav>
        </header>

        <section aria-labelledby="markets-title" className="pointer-events-auto relative mt-125 rounded-3xl bg-surface px-4 pb-4 pt-5.5 shadow-panel lg:absolute lg:right-10 lg:top-24 lg:mt-0 lg:w-panel">
          <div className="px-3 pb-4.5 pt-2">
            <h1 id="markets-title" className="text-h1">{t.title}</h1>
            <p className="mt-1.5 text-body text-textSecondary">{t.lead}</p>
          </div>
          <div className="flex flex-col gap-1">
            {markets.map((m) => {
              const on = m.code === active.code;
              return (
                <a
                  key={m.code}
                  aria-current={on || undefined}
                  {...linkOf(m.code)}
                  className={cn("flex w-full items-center gap-3.5 rounded-panel p-2 pe-4 text-start transition-colors duration-300", on ? "bg-primary text-surface" : "text-textPrimary", !on && over === m.code && "bg-primary-100")}
                >
                  <Image src={`/photos/market-${m.code}.webp`} alt="" width={120} height={120} className="h-15 w-15 shrink-0 rounded-xl object-cover" />
                  <span className="min-w-0 flex-1">
                    <b className="block text-title">{name(m)}</b>
                    <span className={cn("block truncate text-caption", on ? "text-surface/80" : "text-textSecondary")}>{lang === "ar" ? m.citiesAr : m.citiesEn}</span>
                  </span>
                  {m.count !== null && <span className="shrink-0 text-caption font-semibold">{m.count ? t.count(m.count) : t.fresh}</span>}
                </a>
              );
            })}
          </div>
          <Link href={hrefOf(active.code)} className={buttonClass({ variant: "gold", fullWidth: true, className: "mt-4.5" })}>
            <span>{t.enter(name(active))}</span>
            <AppIcons.arrowLeft className="h-5 w-5 ltr:rotate-180" />
          </Link>
        </section>
      </div>

      <p dir="ltr" className="markets-credit text-tiny text-textSecondary">Borders: Natural Earth. Photos: Wikimedia Commons</p>
    </main>
  );
}

const LINK = "inline-flex min-h-11 items-center px-3.5 text-body font-semibold text-primary";
