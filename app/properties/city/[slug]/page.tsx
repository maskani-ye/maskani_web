import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "@/components/nav/MarketLink";
import { JsonLd } from "@/components/JsonLd";
import { breadcrumbList, itemList, citySlug, SITE_URL } from "@/lib/seo";
import { countText, formatNumber, propertyTypeName, CURRENCY_SYMBOLS } from "@/lib/utils";
import { COUNTRY_SLUG, DEFAULT_MARKET, MARKET_NAMES, marketPath, type MarketCode } from "@/lib/markets";
import { getRelief } from "@/lib/map/relief";
import { fetchRetry } from "@/lib/fetchRetry";
import { Grid, PageShell, Panel, PanelTitle, Section } from "@/components/layout/PageShell";
import { AddTile } from "@/components/cards/AddTile";
import { CityLiveMap } from "@/components/map/CityLiveMap";
import { ReliefMap } from "@/components/map/ReliefMap";
import type { Placeable } from "@/components/map/spread";
import { PropertyCard } from "@/components/properties/PropertyCard";
import { titleAndPlace } from "@/lib/propertyTitle";
import { MarketStats, getMarketStats } from "@/components/properties/MarketStats";
import { ShareBar } from "@/components/blog/ShareBar";
import CityAlertButton from "@/components/properties/CityAlertButton";
import CityNeighborhoods from "@/components/properties/CityNeighborhoods";

/**
 * ⚠️ درسٌ من عطل حيّ (2026-08-23): بُني الويب بينما كانت القاعدة ساقطة، فثُبِّتت
 * صفحاتٌ على **404 دائم** وزارها جوجل فسجّلها «غير موجودة». بلا `revalidate` لا
 * تُعيد الصفحة المحاولة أبداً مهما تعافى الخادم — فيتحوّل عطلٌ عابر إلى ضرر
 * دائم في نتائج البحث.
 */
export const revalidate = 3600;


const API = process.env.NEXT_PUBLIC_API_URL || "https://api.maskani.homes/api/v1";

interface City {
  id: number;
  name_ar: string;
  name_en: string;
  /** اسم الدولة من الخادم — تُبنى منه الكلمة المفتاحية بدل «اليمن» الثابتة. */
  country_name?: string | null;
  latitude?: string | null;
  longitude?: string | null;
  /** المخزون — يقرّر أيّ مدينة تُبنى سلفاً وأيّها تُؤجَّل. */
  properties_count?: number;
}

interface PropertyRow {
  id: number;
  title: string;
  price?: string | number | null;
  currency?: string | null;
  main_image?: string | null;
  property_type?: string;
  offer_type?: string;
  rooms?: number | null;
  area?: number | null;
}

/**
 * ⚠️ درسٌ من عطل حيّ (2026-08-24): سجّل جوجل صفحة مصر **404**، وكانت عُمان ترجع
 * 404 بعد إضافتها بيوم كامل. السبب ليس `dynamicParams` — بل أنّ تخزين هذا الجلب
 * (86400) كان يفوق `revalidate` الصفحة (3600): تُعاد بناء الصفحة كل ساعة لكنها
 * تقرأ قائمةً محفوظةً لا يظهر فيها الكيان الجديد، فتُعلن 404 وتُثبّتها.
 *
 * الإصلاح شقّان: مواءمة التخزين مع الصفحة، ثم **إعادة محاولة بلا تخزين قبل
 * إعلان الغياب** — فالـ404 قرارٌ لا رجعة فيه في نتائج البحث، ولا يجوز اتّخاذه
 * من نسخةٍ قد تكون قديمة.
 */
async function getCities(): Promise<City[]> {
  try {
    const res = await fetch(`${API}/cities/?limit=1000`, { next: { revalidate: 3600 } });
    if (!res.ok) return [];
    return (await res.json()).results ?? [];
  } catch {
    return [];
  }
}

async function resolveCity(slug: string): Promise<City | null> {
  // ⚠️ **لا `no-store` هنا.** كانت هذه الدالّة تُعيد المحاولة بجلبٍ بلا تخزين
  // قبل إعلان الغياب (تفادياً لـ404 كاذب لمدينة أُضيفت للتوّ)، لكنها تعمل **وقت
  // التشغيل** داخل تصيير ISR — فيُخرج `no-store` الصفحةَ من التوليد الساكن
  // ويرفضه Next صراحةً: «Page changed from static to dynamic at runtime …
  // reason: no-store fetch» (رصده Sentry).
  //
  // البديل كافٍ: عمر الجلب (3600) = عمر الصفحة، فالمدينة الجديدة تظهر خلال
  // ساعة على الأكثر بدل أن تُثبَّت على 404. وقائمة المسارات الثابتة تقرأ من المصدر نفسه وقت البناء.
  const hit = (list: City[]) =>
    list.find((c) => citySlug(c.name_en) === slug) ?? null;
  return hit(await getCities());
}

async function getCityProperties(cityId: number): Promise<{ items: PropertyRow[]; count: number }> {
  try {
    // ⚠️ بإعادة المحاولة: ٤٢٩ أثناء البناء كان يُعيد «صفر عقارات» فتُخبَز
    // المدينة فارغةً وتُمنَع من الفهرسة (`stock < 3`) وهي عامرة.
    const res = await fetchRetry(`${API}/properties/?city=${cityId}&limit=12&offset=0`, {
      next: { revalidate: 600 },
    });
    if (!res || !res.ok) return { items: [], count: 0 };
    const data = await res.json();
    return { items: data.results ?? [], count: data.count ?? 0 };
  } catch {
    return { items: [], count: 0 };
  }
}

// توليد المسارات الثابتة لكل مدينة (أداء أفضل + أرشفة أشمل).
// مدن دولة جديدة لا توجد في قائمة البناء السابقة — تُبنى عند أوّل طلب.
export const dynamicParams = true;

/**
 * نولّد مسبقاً المدن **ذات المخزون** فقط — والبقية عند الطلب.
 *
 * ⚠️ **هذا ما أسقط نشرتين متتاليتين (2026-09-01).** بعد فتح ستّة أسواق صار
 * الجدول 372 مدينة، فطلب البناء 591 صفحة ساكنة بعاملٍ واحد، وكل صفحة تنادي
 * الـAPI مرّتين عبر القارّات (≈1.3ث للطلب) — فتجاوزت `/properties/city/cairo`
 * مهلة الستّين ثانية وفشل النشر كلّه (`BUILD_ERROR`). والنشرة التي قبلها سقطت
 * بـ`fetch failed` من الصنف نفسه.
 *
 * والمدينة الفارغة لا تخسر شيئاً بالتأجيل: `generateMetadata` يضع لها
 * `noindex` أصلاً ما دامت بلا عقار، فتوليدها سلفاً دفعُ ثمنٍ لصفحةٍ لا نريد
 * فهرستها. و`dynamicParams` يُبقي رابطها حيّاً لمن يصله.
 */
export async function generateStaticParams() {
  // بلا تخزين — انظر التعليق نفسه في صفحة الدولة.
  const list = await getCities();
  return list
    .filter((c) => (c.properties_count ?? 0) > 0)
    .map((c) => ({ slug: citySlug(c.name_en) }))
    .filter((p) => p.slug);
}

export async function generateMetadata(
  { params }: { params: Promise<{ slug: string }> },
): Promise<Metadata> {
  const { slug } = await params;
  const city = await resolveCity(slug);
  if (!city) return {};
  // محافظة بلا عقار = صفحة رقيقة. نمنع فهرستها مؤقّتاً (مع follow كي تمرّ الروابط)
  // حتى يُنشر فيها أوّل عقار، فترجع للفهرسة تلقائياً — بلا تدخّل يدويّ.
  const { count: stock } = await getCityProperties(city.id);
  const title = `شقق وأراضٍ للبيع والإيجار في ${city.name_ar} — أرقام الملاك`;
  const description = `عقارات ${city.name_ar} على مسكني: شقق وفلل وأراضٍ ومحلات بالسعر والصور والموقع، ورقم صاحب العقار مباشرةً — بلا عمولة.`;
  return {
    title,
    description,
    // العتبة ثلاثة لا صفر: مدينةٌ بعقارٍ واحد صفحةٌ هزيلة أيضاً، وهي ما
    // وصفه أدسنس بـ«محتوى غير ذي قيمة» (٢٠٢٦-٠٩-١٠).
    ...(stock < 3 ? { robots: { index: false, follow: true } } : {}),
    keywords: [
      `عقارات ${city.name_ar}`, `شقق للإيجار ${city.name_ar}`, `شقق للبيع ${city.name_ar}`,
      `أراضي ${city.name_ar}`, `فلل ${city.name_ar}`,
      // ⚠️ **كانت «عقارات اليمن» على كل مدينة** — بما فيها الرياض والقاهرة
      // وبغداد. كلمةٌ مفتاحية تناقض محتوى الصفحة تُضعف صلتها لا تقوّيها،
      // وتُقرأ حشواً. الدولة تُقرأ من المدينة نفسها.
      city.country_name ? `عقارات ${city.country_name}` : "عقارات",
    ],
    alternates: { canonical: `/properties/city/${slug}` },
    openGraph: {
      title,
      description,
      url: `${SITE_URL}/properties/city/${slug}`,
      siteName: "مسكني",
      locale: "ar_AR",
      type: "website",
      images: [{ url: "/og.webp", width: 1200, height: 630, alt: "مسكني" }],
    },
  };
}

/** شقق المدينة المعروضة للإيجار الشهريّ، واحدة لكل عدد غرف، من الأرخص. */
function rents(items: PropertyRow[]) {
  const seen = new Set<number>();
  return items
    .filter((p) => p.offer_type === "rent_monthly" && p.rooms && Number(p.price) > 0 && p.currency === items.find((x) => Number(x.price) > 0)?.currency && propertyTypeName(p.property_type) === "شقة")
    .sort((a, b) => Number(a.price) - Number(b.price))
    .filter((p) => !seen.has(p.rooms!) && seen.add(p.rooms!))
    .slice(0, 3);
}

const LISTINGS: [string, string, string, string] = ["عقار واحد معروض", "عقاران معروضان", "عقارات معروضة", "عقارًا معروضًا"];
const SHORT: [string, string, string, string] = ["عقار واحد", "عقاران", "عقارات", "عقارًا"];
/** صفّان من أربع: سبعة عقارات والبلاطة الأخيرة للنشر. */
const SHOWN = 7;
const TILE = ["", "sm:col-span-1 xl:col-span-3", "sm:col-span-2 xl:col-span-2", "xl:col-span-1"];

export default async function CityPropertiesPage(
  { params }: { params: Promise<{ slug: string }> },
) {
  const { slug } = await params;
  const city = await resolveCity(slug);
  if (!city) notFound();

  const market = (Object.entries(MARKET_NAMES).find(([, name]) => name === city.country_name)?.[0] ?? DEFAULT_MARKET) as MarketCode;
  const [{ items, count }, stats, map] = await Promise.all([getCityProperties(city.id), getMarketStats("city", city.id), getRelief(market)]);
  const list = `${marketPath(market, "properties")}?city=${city.id}`;
  const shown = items.slice(0, items.length >= SHOWN ? SHOWN : items.length >= 3 ? 3 : items.length);
  const bars = rents(items);
  const top = Math.max(1, ...bars.map((p) => Number(p.price)));

  return (
    <PageShell
      market={market}
      title={`عقارات ${city.name_ar}`}
      lead={count > 0 ? `${countText(count, LISTINGS)} الآن، من أصحابها مباشرة.` : "لا عقار معروض هنا بعد. كن أول من ينشر."}
      crumbs={[{ label: city.country_name ?? "العقارات", href: `/properties/country/${COUNTRY_SLUG[market]}` }, { label: city.name_ar }]}
    >
      <JsonLd key="crumbs" data={breadcrumbList([
        { name: "الرئيسية", path: "/" },
        { name: "العقارات", path: "/properties" },
        { name: `عقارات ${city.name_ar}`, path: `/properties/city/${slug}` },
      ])} />
      {items.length > 0 && <JsonLd key="list" data={itemList(`عقارات في ${city.name_ar}`, items.map((l) => `/properties/${l.id}`))} />}

      <ReliefMap key="relief" market={market} map={map} cityId={city.id} name={city.name_ar} note={count ? countText(count, SHORT) : undefined} />

      <Grid key="top" cols={2}>
        {bars.length >= 2 ? (
          <Panel className="flex flex-col">
            <PanelTitle note="شهريًا، من الشقق المعروضة الآن.">كم إيجار الشقة في {city.name_ar}؟</PanelTitle>
            <div className="mt-5.5 flex flex-1 flex-col justify-between gap-5">
              {bars.map((p) => (
                <Link key={p.id} href={`/properties/${p.id}`} className="block">
                  <span className="mb-2 flex items-center justify-between gap-3">
                    <span className="min-w-0 truncate text-label text-textPrimary">{countText(p.rooms!, ["غرفة واحدة", "غرفتان", "غرف", "غرفة"])} <span className="text-caption font-medium text-textSecondary">{titleAndPlace(p).place.split("،")[0]}</span></span>
                    <span className="shrink-0 text-h3 text-textPrimary">{formatNumber(Number(p.price))} <span className="text-caption font-medium">{CURRENCY_SYMBOLS[p.currency ?? ""] ?? p.currency}</span></span>
                  </span>
                  <progress max={top} value={Number(p.price)} className={Number(p.price) === top ? "bar bar-lg bar-gold" : "bar bar-lg"} />
                </Link>
              ))}
            </div>
          </Panel>
        ) : (
          <AddTile title={`عندك عقار في ${city.name_ar}؟`} text={count ? "ضعه هنا بين هذه العقارات." : "إعلانك سيكون أول ما يراه من يبحث هنا."} cta="أضف عقارك" href="/properties/create" />
        )}
        <CityLiveMap city={city} listings={items as Placeable[]} href={list} />
      </Grid>

      {items.length > 0 && (
        <Section key="now" title="المعروض الآن" href={list} linkLabel="كل العقارات">
          <Grid cols={4}>
            {shown.map((l) => <PropertyCard key={l.id} property={{ ...l, city_name: city.name_ar }} />)}
            {bars.length >= 2 && <AddTile className={TILE[shown.length % 4]} title={`عندك عقار في ${city.name_ar}؟`} text="ضعه هنا بين هذه العقارات." cta="أضف عقارك" href="/properties/create" />}
          </Grid>
        </Section>
      )}

      {stats && <MarketStats key="stats" data={stats} placeName={city.name_ar} />}
      <div key="hoods" className="pt-6 md:pt-9"><CityNeighborhoods cityId={city.id} cityName={city.name_ar} /></div>
      <div key="share" className="flex flex-wrap items-center justify-between gap-4 pt-2">
        <ShareBar url={`${SITE_URL}/properties/city/${slug}`} title={`عقارات ${city.name_ar} على مسكني`} />
        <CityAlertButton cityId={city.id} cityName={city.name_ar} />
      </div>
    </PageShell>
  );
}
