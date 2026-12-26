import type { Metadata } from "next";
import { JsonLd } from "@/components/JsonLd";
import { MARKET_SHAPES } from "@/lib/map/markets";
import { COUNTRY_SLUG, MARKETS, MARKET_NAMES, isMarket } from "@/lib/markets";
import { SITE_URL } from "@/lib/seo";
import LandingClient, { type Market } from "./LandingClient";
import MarketFigures from "./MarketFigures";

/**
 * بوّابة مسكني: اختيار السوق على الخريطة، وتحته ما تقدّمه المنصّة وأسعار
 * عواصم الأسواق.
 *
 * النصّ كلّه يُصيَّر على الخادم، والزاحف والزائر يريان الصفحة نفسها. مفهرسة
 * بخلاف نسختها القديمة، ولا وحدة إعلانية عليها.
 */

const API = process.env.NEXT_PUBLIC_API_URL || "https://api.maskani.homes/api/v1";

export const revalidate = 3600;

const TITLE = "مسكني: عقارات وخدمات وطلبات في ستّة أسواق عربية";
const DESCRIPTION =
  "منصّة عقارية اجتماعية تصلك بصاحب العقار مباشرة: عقارات للبيع والإيجار، " +
  "وطلبات تُعلن فيها ما تريد، وحاسبات وأدلّة لسوق كل بلد. " +
  "اختر سوقك — اليمن أو السعودية أو الأردن أو مصر أو العراق أو عُمان.";

export const metadata: Metadata = {
  title: { absolute: TITLE },
  description: DESCRIPTION,
  keywords: [
    "مسكني", "maskani", "عقارات",
    "عقارات السعودية", "عقارات الأردن", "عقارات مصر",
    "عقارات العراق", "عقارات عُمان", "عقارات اليمن",
    "خدمات عقارية", "طلبات عقارية", "شقق للإيجار", "أراضي للبيع",
  ],
  alternates: { canonical: "/" },
  openGraph: {
    title: TITLE, description: DESCRIPTION, url: "/",
    siteName: "مسكني", locale: "ar_AR", type: "website",
  },
  twitter: { card: "summary_large_image", title: TITLE, description: DESCRIPTION },
};

interface ApiCountry {
  code: string; name_ar: string; name_en: string;
  tagline_ar: string; tagline_en: string; properties_count: number;
}

/**
 * الأسواق من الـAPI، بثلاث محاولات متباعدة: الصفحة ساكنة ساعة كاملة، فتعذّر
 * لحظةٍ وقت البناء لا يجوز أن يُخبز فيها. وإن تعذّر تماماً بقيت الأسواق
 * بأسمائها بلا أعداد، فلا يُقال عن سوق إنه جديد ونحن لا نعرف.
 */
async function getMarkets(): Promise<Market[]> {
  for (let attempt = 0; attempt < 3; attempt++) {
    const rows = await fetchMarkets();
    if (rows.length) return rows;
    await new Promise((r) => setTimeout(r, 1200));
  }
  return MARKETS.map((code) => {
    const cities = MARKET_SHAPES[code].cities.slice(0, 3);
    return {
      code, nameAr: MARKET_NAMES[code], nameEn: COUNTRY_SLUG[code].replace(/(^|-)(\w)/g, (_, dash, c) => (dash ? " " : "") + c.toUpperCase()),
      citiesAr: cities.map((c) => c[2].ar).join("، "), citiesEn: cities.map((c) => c[2].en).join(", "), count: null,
    };
  });
}

async function fetchMarkets(): Promise<Market[]> {
  try {
    const res = await fetch(`${API}/cities/countries/`, { next: { revalidate: 3600 } });
    if (!res.ok) return [];
    const json = await res.json();
    const rows: ApiCountry[] = Array.isArray(json) ? json : json.results || [];
    return rows.flatMap((c) => {
      const code = c.code.toLowerCase();
      if (!isMarket(code)) return [];
      return [{
        code, nameAr: c.name_ar, nameEn: c.name_en,
        citiesAr: c.tagline_ar.replaceAll(" · ", "، "), citiesEn: c.tagline_en.replaceAll(" · ", ", "),
        count: c.properties_count || 0,
      }];
    });
  } catch {
    return [];
  }
}

export default async function GlobalLanding() {
  const markets = await getMarkets();

  return (
    <>
      {/* كيان `WebSite` معرَّف في `app/layout.tsx`، وهذه الصفحة تشير إليه. */}
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "CollectionPage",
          name: "مسكني — منصّة عقارية في ستّة أسواق عربية",
          url: SITE_URL,
          description: DESCRIPTION,
          inLanguage: ["ar", "en"],
          isPartOf: { "@id": "https://maskani.homes/#website" },
          about: { "@id": "https://maskani.homes/#organization" },
          hasPart: markets.map((m) => ({
            "@type": "WebPage",
            name: m.nameAr,
            url: `${SITE_URL}/${m.code.toLowerCase()}`,
          })),
        }}
      />
      <LandingClient markets={markets} />
      <MarketFigures />
    </>
  );
}
