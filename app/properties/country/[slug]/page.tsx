import type { Metadata } from "next";
import { fetchRetry } from "@/lib/fetchRetry";
import { notFound } from "next/navigation";
import Link from "@/components/nav/MarketLink";
import { JsonLd } from "@/components/JsonLd";
import { breadcrumbList, itemList, citySlug, SITE_URL } from "@/lib/seo";
import { PropertyCard } from "@/components/properties/PropertyCard";
import { CityCard } from "@/components/cards/CityCard";
import { Grid, PageShell, Section } from "@/components/layout/PageShell";
import { countryCities, marketPath } from "@/lib/markets";
import { countText } from "@/lib/utils";

const API = process.env.NEXT_PUBLIC_API_URL || "https://api.maskani.homes/api/v1";

interface CityRow {
  id: number;
  name_ar: string;
  name_en: string;
  image?: string | null;
  properties_count?: number;
}

interface CountryRow {
  id: number;
  name_ar: string;
  name_en: string;
  code: string;
  slug: string;
  flag_emoji?: string;
  properties_count?: number;
  cities?: CityRow[];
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
  city_name?: string;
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
async function getCountries(): Promise<CountryRow[]> {
  // ⚠️ فشلُ القائمة ليس «لا دولة»: ابتلاعُه كان يُنتج `notFound()` فتُخبَز
  // صفحة السوق 404 دائمة إن خُنق البناء — كما خُبز ٥١٩ حيّاً و٦٥ مقالاً.
  // **وبلا `try/catch` عمداً**: غلافٌ يُعيد `[]` كان سيبتلع الخطأ المرفوع
  // نفسه فيعود العطل كما كان.
  const res = await fetchRetry(
    `${API}/cities/countries/?limit=100`,
    { next: { revalidate: 3600 } },
  );
  if (!res || !res.ok) {
    throw new Error(`تعذّر جلب الدول: ${res?.status ?? "شبكة"} — لا نبني 404 على ردٍّ فاشل.`);
  }
  return (await res.json()).results ?? [];
}

async function resolveCountry(slug: string): Promise<CountryRow | null> {
  // ⚠️ **لا `no-store` هنا.** كانت هذه الدالّة تُعيد المحاولة بجلبٍ بلا تخزين
  // قبل إعلان الغياب (تفادياً لـ404 كاذب لمدينة أُضيفت للتوّ)، لكنها تعمل **وقت
  // التشغيل** داخل تصيير ISR — فيُخرج `no-store` الصفحةَ من التوليد الساكن
  // ويرفضه Next صراحةً: «Page changed from static to dynamic at runtime …
  // reason: no-store fetch» (رصده Sentry).
  //
  // البديل كافٍ: عمر الجلب (3600) = عمر الصفحة، فالمدينة الجديدة تظهر خلال
  // ساعة على الأكثر بدل أن تُثبَّت على 404. وقائمة المسارات الثابتة تقرأ من المصدر نفسه وقت البناء.
  const hit = (list: CountryRow[]) => list.find((c) => c.slug === slug) ?? null;
  return hit(await getCountries());
}

async function getCountryProperties(
  code: string,
): Promise<{ items: PropertyRow[]; count: number }> {
  try {
    const res = await fetch(`${API}/properties/?country=${code}&limit=12&offset=0`, {
      next: { revalidate: 600 },
    });
    if (!res.ok) return { items: [], count: 0 };
    const data = await res.json();
    return { items: data.results ?? [], count: data.count ?? 0 };
  } catch {
    return { items: [], count: 0 };
  }
}

/** مدن الدولة بأعداد عقاراتها: القائمة المضمّنة في الدولة تأتي بلا أعداد. */
async function getCities(code: string): Promise<CityRow[]> {
  try {
    const res = await fetch(`${API}/cities/?country=${code}&limit=1000`, { next: { revalidate: 3600 } });
    return res.ok ? (await res.json()).results ?? [] : [];
  } catch {
    return [];
  }
}

/** الكلمات الدلالية تُبنى من اسم الدولة **وأسماء مدنها**: الباحث العربي يكتب
 *  «شقق للإيجار في صنعاء» لا «عقارات اليمن»، فالذيل الطويل هو ما يجلب الزيارة. */
function keywordsFor(country: CountryRow, cities: CityRow[]): string[] {
  const n = country.name_ar;
  const base = [
    `عقارات ${n}`, `عقارات في ${n}`, `شقق للإيجار في ${n}`, `شقق للبيع في ${n}`,
    `أراضي للبيع في ${n}`, `فلل للبيع في ${n}`, `بيوت للبيع في ${n}`,
    `محلات للإيجار في ${n}`, `أسعار العقارات في ${n}`, `سوق العقارات في ${n}`,
    `خدمات عقارية في ${n}`, `مقاولون في ${n}`, `مسكني ${n}`,
  ];
  const perCity = cities
    .slice(0, 8)
    .flatMap((c) => [
      `عقارات ${c.name_ar}`,
      `شقق للإيجار في ${c.name_ar}`,
      `أراضي للبيع في ${c.name_ar}`,
    ]);
  return [...base, ...perCity];
}

// دولة جديدة تُضاف من الخادم (الأردن مثلاً) لا توجد في قائمة البناء السابقة،
// فكانت صفحتها ترجع 404 حتى إعادة النشر. `dynamicParams` تبنيها عند أوّل طلب.
export const dynamicParams = true;

/**
 * ⚠️ درسٌ من عطل حيّ (2026-08-23): بناء الويب جرى بينما كانت قاعدة البيانات
 * ساقطة، فرجعت قائمة الدول فارغةً وثُبِّتت صفحتا الأردن ومصر على **404 دائم** —
 * وزارها جوجل فسجّلها «غير موجودة». بلا `revalidate` لا تُعيد الصفحة المحاولة
 * أبداً مهما تعافى الخادم.
 *
 * ساعةٌ تعني أن أي عطل مؤقّت في الـAPI يلتئم ذاتياً بدل أن يتحوّل إلى 404 دائم
 * في نتائج البحث.
 */
export const revalidate = 3600;

export async function generateStaticParams() {
  // ⚠️ `true` = بلا تخزين: مخزن البناء (`.next/cache`) يبقى بين عمليات البناء،
  // فبُنيت قائمةٌ سبقت إضافة عُمان ولم تُولَّد صفحتها. قائمة المسارات الثابتة
  // تُقرأ من المصدر دائماً — البناء لحظةٌ واحدة، ودقّتها أهم من توفير طلب.
  const list = await getCountries();
  return list.map((c) => ({ slug: c.slug })).filter((p) => p.slug);
}

const COUNTRY_INDEX_MIN = 3;

export async function generateMetadata(
  { params }: { params: Promise<{ slug: string }> },
): Promise<Metadata> {
  const { slug } = await params;
  const country = await resolveCountry(slug);
  if (!country) return {};
  const cities = country.cities ?? [];
  const cityNames = cities.slice(0, 5).map((c) => c.name_ar).join("، ");
  const title = `عقارات ${country.name_ar} — شقق وأراضٍ وفلل للبيع والإيجار`;
  const description =
    `سوق العقارات في ${country.name_ar} على مسكني: شقق وفلل وأراضٍ ومحلات للبيع والإيجار` +
    `${cityNames ? ` في ${cityNames} وبقية المدن` : ""}، مع خدمات عقارية موثوقة وتواصل مباشر ` +
    `مع أصحاب العقارات.`;
  return {
    title,
    description,
    keywords: keywordsFor(country, cities),
    alternates: { canonical: `/properties/country/${slug}` },
    // دولةٌ بأقلّ من ثلاثة عقاراتٍ على الموقع صفحةٌ رقيقة — العتبة نفسها في الخريطة.
    ...((country.properties_count ?? 0) < COUNTRY_INDEX_MIN
      ? { robots: { index: false, follow: true } } : {}),
    openGraph: {
      title,
      description,
      url: `${SITE_URL}/properties/country/${slug}`,
      siteName: "مسكني",
      locale: "ar_AR",
      type: "website",
      images: [{ url: "/og.webp", width: 1200, height: 630, alt: `عقارات ${country.name_ar}` }],
    },
  };
}

type Forms = [string, string, string, string];
const LISTINGS: Forms = ["عقار واحد معروض", "عقاران معروضان", "عقارات معروضة", "عقارًا معروضًا"];
const SHORT: Forms = ["عقار واحد", "عقاران", "عقارات", "عقارًا"];
const MONEY: Record<string, string> = { ye: "بالريال", sa: "بالريال", om: "بالريال", jo: "بالدينار", iq: "بالدينار", eg: "بالجنيه" };
/** ثلاث كبيرة وصفّان من ثمان: لا خانة فارغة على أي عرض. */
const BIG = 3;
const SHAPES = BIG + 16;

export default async function CountryLandingPage(
  { params }: { params: Promise<{ slug: string }> },
) {
  const { slug } = await params;
  const country = await resolveCountry(slug);
  if (!country) notFound();

  const market = country.code.toLowerCase();
  const [{ items, count }, cities] = await Promise.all([getCountryProperties(country.code), getCities(country.code)]);
  // المدن التي فيها عقارات أولاً، ثم بترتيب السوق.
  const all = countryCities(cities.length ? cities : country.cities ?? [], market);
  const pictured = [...all.filter((c) => c.image), ...all.filter((c) => !c.image)];
  const shapes = pictured.slice(0, SHAPES), rest = pictured.slice(SHAPES);
  const active = all.filter((c) => c.properties_count).slice(0, 3).map((c) => c.name_ar);
  const href = (c: CityRow) => `/properties/city/${citySlug(c.name_en)}`;

  return (
    <PageShell
      market={market}
      title={`عقارات ${country.name_ar}`}
      lead={count > 0
        ? `${countText(count, LISTINGS)} الآن${active.length ? ` في ${active.join(" و")}` : ""}، والأسعار ${MONEY[market] ?? ""} كما كتبها أصحابها.`
        : `اختر مدينتك في ${country.name_ar}، وكن أول من يعرض عقاره فيها.`}
      crumbs={[{ label: "الرئيسية", href: `/${market}` }, { label: country.name_ar }]}
    >
      <JsonLd key="crumbs" data={breadcrumbList([
        { name: "الرئيسية", path: "/" },
        { name: "العقارات", path: "/properties" },
        { name: `عقارات ${country.name_ar}`, path: `/properties/country/${slug}` },
      ])} />
      {items.length > 0 && <JsonLd key="list" data={itemList(`عقارات في ${country.name_ar}`, items.map((l) => `/properties/${l.id}`))} />}

      <div key="cities" className="grid grid-cols-2 gap-x-3 gap-y-4.5 md:grid-cols-12 md:gap-x-4 md:gap-y-5.5 lg:grid-cols-24">
        {shapes.map((c, i) => (
          <CityCard key={c.id} city={c} href={href(c)} note={c.properties_count ? countText(c.properties_count, SHORT) : undefined}
            size={i === 0 ? "first" : i < BIG ? "big" : "small"} className={i < BIG ? "max-md:first:col-span-2 md:col-span-4 lg:col-span-8" : "md:col-span-3"} />
        ))}
      </div>

      {rest.length > 0 && (
        <div key="rest" className="flex flex-wrap items-center gap-2">
          <h2 className="me-2 text-body font-bold text-textPrimary">بقية المدن</h2>
          {rest.map((c) => (
            <Link key={c.id} href={href(c)} className="inline-flex min-h-11 items-center rounded-full border border-divider bg-surface px-4 text-body font-semibold text-textPrimary transition-colors hover:border-primary hover:text-primary">{c.name_ar}</Link>
          ))}
        </div>
      )}

      {items.length > 0 && (
        <Section key="latest" title="أحدث العقارات" href={marketPath(market, "properties")} linkLabel="كل العقارات">
          <Grid cols={4}>{items.slice(0, items.length >= 4 ? 4 : items.length).map((l) => <PropertyCard key={l.id} property={l} />)}</Grid>
        </Section>
      )}

    </PageShell>
  );
}
