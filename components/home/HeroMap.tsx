"use client";

import { useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import Link from "@/components/nav/MarketLink";
import { BrowseMap, useCityCenter } from "@/components/map";
import { STREET_ZOOM } from "@/components/map/constants";
import type { Placeable } from "@/components/map/spread";
import { GroupLabel, Segment, Tiles } from "@/components/ui/Choice";
import { buttonClass } from "@/components/ui/buttonClass";
import { Shell } from "@/components/layout/PageShell";
import { useCity } from "@/context/CityContext";
import { useWide } from "@/lib/hooks/useWide";
import { marketPath, splitMarket } from "@/lib/markets";
import { toEnglishDigits } from "@/lib/digits";
import * as AppIcons from "@/lib/core/themes/app_icons";
import { countText } from "@/lib/utils";

export interface TypeOption { id: number; name_ar: string; slug: string }

const OFFERS = [
  { value: "rent_monthly", label: "إيجار" },
  { value: "sale", label: "شراء" },
];

/** ما يبدأ به أغلب الباحثين. البقية في الفلاتر. */
const TYPES = [
  { value: "apartment", label: "شقة" },
  { value: "house", label: "بيت" },
  { value: "land", label: "أرض" },
  { value: "shop", label: "محل" },
];

const LISTINGS: [string, string, string, string] = ["عقار واحد معروض الآن", "عقاران معروضان الآن", "عقارات معروضة الآن", "عقارًا معروضًا الآن"];

/**
 * صدر الرئيسية: خريطة المدينة الحيّة، وعليها لوحة البحث.
 * على الشاشة العريضة تقف اللوحة بجانب الخريطة، وتحت 1100 بكسل ترتفع فوق أسفلها.
 */
export function HeroMap({ where, country, total, types, listings }: {
  where: string; country: string; total: number; types: TypeOption[];
  /** أحدث عقارات المدينة، تظهر دبابيس على الخريطة */
  listings: Placeable[];
}) {
  const router = useRouter();
  const { market } = splitMarket(usePathname() || "/");
  const { cityId } = useCity();
  const center = useCityCenter();
  const wide = useWide();
  const [offer, setOffer] = useState(OFFERS[0].value);
  const [type, setType] = useState(TYPES[0].value);
  const [area, setArea] = useState("");

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams({ offer_type: offer });
    const typeId = types.find((t) => t.slug === type)?.id;
    if (typeId) params.set("property_type", String(typeId));
    if (cityId) params.set("city", cityId);
    if (area.trim()) params.set("search", area.trim());
    // الوجهة داخل السوق الحاليّ: بلا بادئة يقع تحويلٌ من الحافة يُخرج الزائر.
    router.push(`${marketPath(market ?? "", "properties")}?${params}`);
  };

  return (
    <section aria-label="ابحث عن عقار" className="relative -mt-header overflow-hidden bg-mapLand">
      <div className="map-under-sheet absolute inset-0">
        <BrowseMap
          center={center}
          zoom={wide ? STREET_ZOOM : STREET_ZOOM - 0.5}
          filters={{ country }}
          listings={listings}
          shape={wide ? "city" : "narrow"}
          activeId={listings.find((p) => Number(p.price) > 0)?.id}
          padding={wide ? { top: 88, right: 500, bottom: 28 } : { top: 88, bottom: 600 }}
          controls={false}
          gentle
        />
      </div>
      <Shell className="pointer-events-none relative pb-17 pt-hero-map xl:pt-hero-top">
        <form onSubmit={submit} role="search" className="pointer-events-auto mx-auto w-full max-w-search rounded-2xl bg-surface p-4.5 shadow-raised md:rounded-3xl md:p-6 xl:mx-0">
          <h1 className="text-balance text-hero-panel text-textPrimary">بيتك في {where}، على الخريطة</h1>
          <p className="mb-4.5 mt-2 text-body-lg text-textSecondary">
            {total > 0 ? `${countText(total, LISTINGS)}، من أصحابها مباشرة.` : "كن أول من يعرض عقاره هنا."}
          </p>
          <Segment label="نوع العرض" options={OFFERS} value={offer} onChange={setOffer} />
          <GroupLabel className="mt-4">نوع العقار</GroupLabel>
          <Tiles label="نوع العقار" options={TYPES} value={type} onChange={setType} />
          <label className="relative mt-3.5 block">
            <AppIcons.mapPoint aria-hidden className="absolute start-4 top-1/2 h-5 w-5 -translate-y-1/2 text-textPrimary" />
            <input type="search" value={area} onChange={(e) => setArea(toEnglishDigits(e.target.value))} aria-label="الحي" placeholder={`أي حي في ${where}`}
              className="min-h-13 w-full rounded-xl border border-divider bg-surface pe-4 ps-11.5 text-body text-textPrimary outline-none placeholder:text-textHint focus:border-primary focus:ring-1 focus:ring-primary" />
          </label>
          <button type="submit" className={buttonClass({ variant: "gold", fullWidth: true, className: "mt-3.5" })}>
            اعرض النتائج
            <AppIcons.arrowLeft className="h-5 w-5" />
          </button>
          <Link href="/assistant" className="-mb-2.5 mt-1 flex min-h-12 items-center justify-center gap-2 text-body font-semibold text-primary hover:underline">
            <AppIcons.magicStick3 className="h-5 w-5" />
            أو صف بيتك بكلامك
          </Link>
        </form>
      </Shell>
    </section>
  );
}
