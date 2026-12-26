import type { Metadata } from "next";
import { HOOD_INDEX_MIN } from "@/lib/neighborhoods";
import { notFound } from "next/navigation";
import Link from "@/components/nav/MarketLink";
import { JsonLd } from "@/components/JsonLd";
import { breadcrumbList, itemList, citySlug, SITE_URL } from "@/lib/seo";
import { PropertyCard, PropertyMedia } from "@/components/properties/PropertyCard";
import { PropertyFeature } from "@/components/properties/PropertyFeature";
import { AddTile } from "@/components/cards/AddTile";
import { CityLiveMap } from "@/components/map/CityLiveMap";
import type { Placeable } from "@/components/map/spread";
import { Grid, PageShell, Section } from "@/components/layout/PageShell";
import { buttonClass } from "@/components/ui/buttonClass";
import * as AppIcons from "@/lib/core/themes/app_icons";
import { titleAndPlace } from "@/lib/propertyTitle";
import { cn, countText, formatPrice, propertyTypeName } from "@/lib/utils";
import { MarketStats, getMarketStats } from "@/components/properties/MarketStats";
import type { Property } from "@/types";
import { fetchRetry } from "@/lib/fetchRetry";
import { ShareBar } from "@/components/blog/ShareBar";
import { COUNTRY_SLUG, DEFAULT_MARKET, MARKETS, marketPath, type MarketCode } from "@/lib/markets";

/**
 * ساعة كاملة بين التجديدات، لا خمس دقائق.
 *
 * ⚠️ درسٌ من عطل حيّ: كل صفحة حيّ تطلب الـAPI مرّة، والأحياء 4,155. بتجديد كل
 * خمس دقائق كان موقعنا يضرب واجهتنا آلاف الطلبات في الساعة، فردّ الخادم
 * 10,259 مرّة بـ429 وسقط 1,674 مرّة بـ502 — خنقنا أنفسنا بأنفسنا. مخزون
 * الأحياء لا يتغيّر كل خمس دقائق؛ الساعة تكفي بفارق مئة ضعف في الحِمل.
 */
export const revalidate = 3600;

// الأحياء غير المولَّدة مسبقاً تُبنى عند أوّل طلب لها (لا 404).
export const dynamicParams = true;

/** عقارات بجانب العقار الأول */
const ROWS = 3;

const API = process.env.NEXT_PUBLIC_API_URL || "https://api.maskani.homes/api/v1";

interface Neighborhood {
  id: number;
  name: string;
  slug: string;
  city: number;
  city_name: string;
  /** يُشتقّ منه معرّف صفحة المدينة — الاسم العربي لا يُنتج معرّفاً. */
  city_name_en?: string | null;
  country_name?: string | null;
  country_code?: string | null;
  properties_count?: number;
  latitude?: string | null;
  longitude?: string | null;
}

/** اسم الحيّ مع «حي» مرّةً واحدة — كثيرٌ من الأسماء تبدأ بها أصلاً
 *  («حي الاسراء»)، فكان العنوان «حي حي الاسراء». */
/** سوق الحيّ من دولته — لا من كعكة الزائر. صفحةٌ مفهرسة تُقرأ من أيّ سوق،
 *  فوجهتها يجب أن تُشتقّ من محتواها لا من حالة قارئها. */
function marketOf(hood: Neighborhood): string {
  const code = (hood.country_code || "").toLowerCase();
  return (MARKETS as readonly string[]).includes(code) ? code : DEFAULT_MARKET;
}

function hoodLabel(name: string): string {
  return /^حي\s/.test(name.trim()) ? name.trim() : `حي ${name.trim()}`;
}

async function getNeighborhoods(): Promise<Neighborhood[]> {
  try {
    // ⚠️ **`has_properties=1` لا القائمة كاملة — والسبب ليس الحجم وحده.**
    // القائمة الكاملة ٣ م.ب أي فوق سقف تخزين Next (٢ م.ب) فلا تُخزَّن، بينما
    // هذه ٢٨٧ ك.ب فتُخزَّن مرّةً وتخدم **كل** صفحات الأحياء في البناء الواحد.
    // وهذه القائمة نفسها هي ما نولّده مسبقاً، فما ينقصها لا يُبنى أصلاً.
    const res = await fetchRetry(`${API}/cities/neighborhoods/?has_properties=1`, {
      next: { revalidate: 3600 },
    });
    if (!res || !res.ok) return [];
    const data = await res.json();
    return Array.isArray(data) ? data : data.results ?? [];
  } catch {
    return [];
  }
}

/** الأحياء عربية الاسم، و`slug` المولّد عربي أيضاً — نطابق على المُرمَّز
 *  (decodeURIComponent) كي يعمل الرابط سواء وصل مُرمَّزاً أو خاماً. */
async function resolveNeighborhood(slug: string): Promise<Neighborhood | null> {
  const wanted = decodeURIComponent(slug);

  // ⚠️ **القائمة المخزَّنة أوّلاً — وهذا ما يمنع كارثة ٤٠٤ الصامتة.**
  //
  // كان كل صفحة حيٍّ تسأل `?slug=` سؤالاً خاصاً بها. البناء يولّد ٨٥٩ صفحة،
  // فصارت ٢٬٦٠٠ نداءٍ في دقائق أمام سقفٍ قدره ٣٠٠/دقيقة — فردّ الخادم ٤٢٩،
  // وفسّرته الصفحة «حيٌّ غير موجود» فاستدعت `notFound()`، **فخُبزت ٥١٩ صفحة
  // من ٨٥٩ في الإخراج كـ404 دائمة**: أحياءٌ حقيقية فيها عقارات، مفقودةٌ من
  // الموقع بلا أيّ خطأ في السجلّ. القائمة المخزَّنة تخدمها كلّها بنداءٍ واحد.
  // ⚠️ **المعرّف أوّلاً ثمّ الاسم — لا «أوّل ما يطابق أيّهما».** كان ٦٤٣ معرّفاً
  // يحمله أكثر من حيّ في مدنٍ مختلفة («حي الروضة» في ٥٨ مدينة)، فتفتح الصفحة
  // حيّاً غير المقصود. صارت المعرّفات فريدة (2026-09-15)، لكنّ الاسم ما زال
  // مكرّراً عبر المدن: مطابقة الاسم احتياطٌ لرابطٍ قديم، لا ندّاً للمعرّف.
  const list = await getNeighborhoods();
  const hit = list.find((n) => n.slug === wanted) ?? list.find((n) => n.name === wanted);
  if (hit) return hit;

  // حيٌّ خارج القائمة (بلا عقارات، أو أُضيف بعد آخر تخزين) — نسأل عنه وحده.
  const res = await fetchRetry(
    `${API}/cities/neighborhoods/?slug=${encodeURIComponent(wanted)}`,
    { next: { revalidate: 3600 } },
  );
  // ⚠️ **خطأ الشبكة يُرفَع ولا يُبتلَع.** ردٌّ غير سليم (٤٢٩/٥٠٢) ليس دليلاً
  // على أنّ الحيّ غير موجود، وابتلاعُه هو ما حوّل الخنق إلى ٤٠٤ دائمة.
  // رفعُه يُسقط البناء بصوتٍ مسموع بدل أن ينشر موقعاً ناقصاً بصمت.
  if (!res || !res.ok) {
    throw new Error(
      `تعذّر التحقّق من الحيّ «${wanted}»: ${res?.status ?? "شبكة"} — لا نبني 404 على ردٍّ فاشل.`,
    );
  }
  const data = await res.json();
  const rows: Neighborhood[] = Array.isArray(data) ? data : data.results ?? [];
  return rows.find((n) => n.slug === wanted) ?? rows.find((n) => n.name === wanted) ?? null;
}

/**
 * أقرب العقارات إلى حيٍّ قليل المعروض — بالإحداثيات حين توجد، وإلا مدينته.
 *
 * ⚠️ **لماذا لا نُخفي الحيّ الفارغ عن جوجل؟** جرّبنا ذلك (2026-09-14) ثمّ قسنا:
 * صفحات الأحياء التي فيها أقلّ من ثلاثة عقارات جلبت **١٢١ من ١٢٧ نقرة** على
 * صفحات الأحياء في ٢٨ يوماً — ربع نقرات الموقع — بعمليات بحث نيّتها الشراء
 * («شقق للبيع بمطروح الكيلو 7»). المشكلة لم تكن وجود الصفحة بل فراغها. فتُملأ
 * بما هو فريدٌ لكل حيّ: العقارات حوله بالمسافة، وأسعار مدينته، وطلبٌ باسمه.
 */
async function getNearby(hood: Neighborhood): Promise<Property[]> {
  const lat = hood.latitude ? parseFloat(hood.latitude) : NaN;
  const lng = hood.longitude ? parseFloat(hood.longitude) : NaN;
  // أغلب العقارات بلا إحداثيات: نبدأ بالمسافة، ثم المدينة، ثم السوق حتى يمتلئ الصفّ.
  const steps = [
    Number.isFinite(lat) && Number.isFinite(lng) ? `near=${lat},${lng}&radius_km=15` : "",
    `city=${hood.city}`,
    hood.country_code ? `country=${hood.country_code}` : "",
  ].filter(Boolean);
  const found: Property[] = [];
  for (const where of steps) {
    if (found.length > ROWS) break;
    const res = await fetchRetry(`${API}/properties/?${where}&limit=6&offset=0`, { next: { revalidate: 3600 } });
    if (!res || !res.ok) continue;
    for (const p of ((await res.json()).results ?? []) as Property[]) if (!found.some((x) => x.id === p.id)) found.push(p);
  }
  return found;
}

async function getProperties(refId: number): Promise<{ items: Property[]; count: number }> {
  try {
    const res = await fetchRetry(
      `${API}/properties/?neighborhood_ref=${refId}&limit=12&offset=0`,
      { next: { revalidate: 3600 } },
    );
    if (!res || !res.ok) return { items: [], count: 0 };
    const data = await res.json();
    return { items: data.results ?? [], count: data.count ?? 0 };
  } catch {
    return { items: [], count: 0 };
  }
}

// صفحة ثابتة لكل حيّ مسجّل — البحث العقاري في اليمن يبدأ بالحيّ، فهذه أعمق
// طبقة فهرسة بعد المحافظة.
/**
 * نولّد مسبقاً أحياء **فيها عقارات فعلاً** فقط (ثلاثة من 4,155 اليوم).
 *
 * توليد صفحة لكل حيّ كان يكلّف طلب API لكل واحد منها، ويُنتج آلاف الصفحات
 * الفارغة التي يصنّفها جوجل «اكتُشفت ولم تُفهرَس» فتستهلك ميزانية الزحف بلا
 * مقابل. البقية تُبنى عند الطلب عبر `dynamicParams` — فيبقى الرابط حيّاً لمن
 * يصله من مشاركة أو بحث، بلا أن ندفع ثمنه سلفاً 4,152 مرّة.
 */
export async function generateStaticParams() {
  const list = await getNeighborhoods();
  // ⚠️ **العتبة ثلاثة لا واحد — والسبب حِمل البناء لا المحتوى.**
  // صفحة الحيّ القليل المعروض صارت تجلب أسعار مدينته وأقرب العقارات حوله
  // (2026-09-14). توليد مئاتٍ منها في البناء أضاف مئات النداءات فوق حِمل البناء
  // على عاملٍ واحد، فتجاوزت خريطة الموقع ٦٠ ثانية ثلاث مرّات وسقط البناء كلّه.
  // الأحياء القليلة تُرسم عند أوّل زيارة (`dynamicParams`) وتُخزَّن ساعة، فتبقى
  // مفهرسةً ومملوءةً كما هي — الفرق وحده متى تُبنى. العتبة نفسها في الخريطة.
  return list
    .filter((n) => (n.properties_count ?? 0) >= 3 && n.slug)
    .map((n) => ({ slug: n.slug }));
}

export async function generateMetadata(
  { params }: { params: Promise<{ slug: string }> },
): Promise<Metadata> {
  const { slug } = await params;
  const hood = await resolveNeighborhood(slug);
  if (!hood) return {};
  const stock = hood.properties_count ?? 0;
  // عنوانٌ صادق لحيٍّ بلا معروض: لا نَعِد بـ«أحدث العقارات في الحي» وهي صفر.
  const title = stock >= 3
    ? `عقارات في ${hood.name} — ${hood.city_name} | شقق وفلل وأراضٍ`
    : `${hoodLabel(hood.name)} — ${hood.city_name}: أسعار العقارات والعروض القريبة`;
  const description = stock >= 3
    ? `أحدث العقارات في ${hoodLabel(hood.name)} — ${hood.city_name}: شقق وفلل وأراضٍ للبيع والإيجار على مسكني، مع الأسعار والصور والتواصل المباشر بلا عمولات.`
    : `دليل ${hoodLabel(hood.name)} في ${hood.city_name}: مؤشّرات أسعار العقارات في المدينة، وأقرب الشقق والأراضي المعروضة حول الحي، واطلب عقاراً فيه ليصلك ما يطابقه.`;
  // ⚠️ **حيٌّ بأقلّ من عشرة عقارات لا يُفهرَس — والعتبة رُفعت من ثلاثة.**
  // رُفض أدسنس مرّتين بـ«محتوى منخفض القيمة»، وسياسات بحث جوجل تعدّ «الصفحات
  // المدخلية» الموجّهة جغرافياً مخالفة: صفحةٌ باسم مكانٍ تظهر لمن يبحث عنه ثمّ
  // تُحيله إلى وجهةٍ أخرى. القياس (٢٠٢٦‑١٠‑٠٧): **١٨٧ من ٢٤٥ نقرة** على الأحياء
  // في ٩٠ يوماً جاءت من أحياء **بلا عقارٍ واحد** تعرض «أقرب العقارات» — وهو
  // التعريف حرفياً. وصفحة الحيّ دون العشرة نصّها الخاصّ بها ٣٦–٧٢ كلمة والباقي
  // قالب، وأرقامها وسيطٌ من ثلاثة إعلانات لا يُعتمد عليه.
  // الكلفة المقيسة: ~٨٠ نقرة شهرياً (١٣٪)، بقرار المالك. الصفحة تبقى حيّةً
  // لمن يصلها برابط؛ `follow` يُمرّر روابطها إلى المدينة المفهرَسة.
  const thin = stock < HOOD_INDEX_MIN;

  return {
    title,
    description,
    robots: thin ? { index: false, follow: true } : undefined,
    keywords: [
      `عقارات ${hood.name}`, `شقق ${hood.name}`, `أراضي ${hood.name}`,
      // ⚠️ نفس عطل صفحة المدينة: «عقارات اليمن» على حيٍّ في الرياض.
      `عقارات ${hood.city_name}`,
      hood.country_name ? `عقارات ${hood.country_name}` : "عقارات",
    ],
    alternates: { canonical: `/properties/neighborhood/${hood.slug}` },
    openGraph: {
      title,
      description,
      url: `${SITE_URL}/properties/neighborhood/${hood.slug}`,
      siteName: "مسكني",
      locale: "ar_AR",
      type: "website",
      images: [{ url: "/og.webp", width: 1200, height: 630, alt: "مسكني" }],
    },
  };
}

const LISTINGS: [string, string, string, string] = ["عقار واحد معروض", "عقاران معروضان", "عقارات معروضة", "عقارًا معروضًا"];

/** «شقة للإيجار، 80,000 ر.ي» */
function offer(p: Property): string {
  const type = propertyTypeName(p.property_type).split(" أو ")[0];
  return [`${type} ${p.offer_type === "sale" ? "للبيع" : "للإيجار"}`, Number(p.price) > 0 ? formatPrice(p.price, p.currency) : ""].filter(Boolean).join("، ");
}

export default async function NeighborhoodPropertiesPage(
  { params }: { params: Promise<{ slug: string }> },
) {
  const { slug } = await params;
  const hood = await resolveNeighborhood(slug);
  if (!hood) notFound();

  const { items, count } = await getProperties(hood.id);
  const stats = await getMarketStats("neighborhood", hood.id);
  const sparse = count < 3;
  const [cityStats, nearbyAll] = sparse
    ? await Promise.all([stats ? Promise.resolve(null) : getMarketStats("city", hood.city), getNearby(hood)])
    : [null, [] as Property[]];
  const ownIds = new Set(items.map((p) => p.id));
  const nearby = nearbyAll.filter((p) => !ownIds.has(p.id));
  const requestHref = `/requests/create?city=${hood.city}&neighborhood=${encodeURIComponent(hood.name)}`;
  // ⚠️ من الاسم الإنجليزي (2026-11-21): `citySlug` يحذف كل ما ليس لاتينياً، فكان الاسم
  // العربي يُنتج `/properties/city/` فارغاً في الصفحة وفي breadcrumb البيانات المنظّمة.
  // وإن غاب الاسم الإنجليزي فقائمة السوق مفلترةً بالمدينة — لا رابطٌ مكسور.
  const market = marketOf(hood);
  const cSlug = citySlug(hood.city_name_en || "");
  const cityHref = cSlug ? `/properties/city/${cSlug}` : `/${market}/properties?city=${hood.city}`;
  const list = `${marketPath(market, "properties")}?city=${hood.city}&neighborhood_ref=${hood.id}`;
  const all = [...items, ...nearby];
  const [first, ...others] = all;
  const rows = others.slice(0, ROWS), more = items.slice(first && items.length ? 1 + rows.length : 0);

  return (
    <PageShell
      market={market}
      title={`${hood.name}، ${hood.city_name}`}
      lead={count > 0 ? `${countText(count, LISTINGS)} هنا الآن، من أصحابها مباشرة.` : `لا عقار معروض هنا الآن، وهذا أقرب ما في ${hood.city_name}.`}
      crumbs={[
        { label: hood.country_name ?? "العقارات", href: `/properties/country/${COUNTRY_SLUG[market as MarketCode]}` },
        { label: hood.city_name, href: cityHref },
        { label: hood.name },
      ]}
    >
      <JsonLd key="crumbs" data={breadcrumbList([
        { name: "الرئيسية", path: "/" },
        { name: "العقارات", path: "/properties" },
        { name: `عقارات ${hood.city_name}`, path: cityHref },
        { name: `${hoodLabel(hood.name)}`, path: `/properties/neighborhood/${hood.slug}` },
      ])} />
      {items.length > 0 && <JsonLd key="list" data={itemList(`عقارات في ${hoodLabel(hood.name)}`, items.map((l) => `/properties/${l.id}`))} />}

      <CityLiveMap key="map" city={{ id: hood.city, name_ar: hood.city_name, name_en: hood.city_name_en ?? undefined, latitude: hood.latitude, longitude: hood.longitude }} listings={(items.length ? items : nearby) as Placeable[]} href={list} height="h-hood-map" />

      <Grid key="offers" cols={2}>
        {first ? <PropertyFeature property={first} tag={items.length ? "معروض هنا الآن" : "الأقرب إليه"} />
          : <AddTile title={`عندك عقار في ${hood.name}؟`} text="إعلانك سيكون أول ما يراه من يبحث هنا." cta="أضف عقارك" href="/properties/create" />}
        <div className="flex flex-col gap-3">
          {rows.map((p) => (
            <Link key={p.id} href={`/properties/${p.id}`} className="flex flex-1 items-center gap-4 rounded-2xl border border-divider bg-surface p-3 transition-colors hover:border-primary">
              <span className="relative h-23 w-23 shrink-0 overflow-hidden rounded-tile"><PropertyMedia property={p} sizes="92px" mini /></span>
              <span className="min-w-0 flex-1">
                <span className="line-clamp-1 text-title text-textPrimary">{titleAndPlace(p).place || titleAndPlace(p).title}</span>
                <span className="line-clamp-1 text-body text-textSecondary">{offer(p)}</span>
              </span>
              <AppIcons.altArrowLeft className="me-2 h-5 w-5 shrink-0 text-textHint" />
            </Link>
          ))}
          <div className={cn("flex flex-wrap items-center gap-4 rounded-2xl bg-primary px-6.5 py-6 text-onPrimary", rows.length < 2 && "flex-1")}>
            <div className="min-w-55 flex-1">
              <h2 className="text-h3">لم تجد ما يناسبك هنا؟</h2>
              <p className="text-body text-onDark">اكتب طلبك، ويصلك من الملّاك مباشرة.</p>
            </div>
            <Link href={requestHref} className={buttonClass({ variant: "gold" })}>اكتب طلبك</Link>
          </div>
        </div>
      </Grid>

      {more.length > 0 && (
        <Section key="more" title={`المعروض في ${hood.name}`} href={list} linkLabel="كل العقارات">
          <Grid cols={4}>{more.slice(0, more.length >= 8 ? 8 : more.length >= 4 ? 4 : more.length).map((l) => <PropertyCard key={l.id} property={l} />)}</Grid>
        </Section>
      )}
      {stats && <MarketStats key="stats" data={stats} placeName={hood.name} cityName={hood.city_name} />}
      {!stats && cityStats && <MarketStats key="city-stats" data={cityStats} placeName={hood.city_name} />}
      <div key="share" className="pt-2"><ShareBar url={`${SITE_URL}/properties/neighborhood/${hood.slug}`} title={`العقارات والأسعار في ${hoodLabel(hood.name)}، ${hood.city_name}`} /></div>
    </PageShell>
  );
}
