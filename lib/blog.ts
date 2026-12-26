import { cookies } from "next/headers";
import { cache } from "react";
import { BLOG_CATEGORIES } from "@/lib/blogCategories";
import { fetchRetry } from "@/lib/fetchRetry";
import { TOOL_ARTICLES } from "@/lib/toolsMeta";
import { DEFAULT_MARKET, isMarket, MARKET_NAMES, type MarketCode } from "@/lib/markets";

const API = process.env.NEXT_PUBLIC_API_URL || "https://api.maskani.homes/api/v1";

export interface ArticleCard {
  id: number;
  title: string;
  slug: string;
  excerpt: string;
  cover_image: string | null;
  category: string;
  category_display: string;
  author_name: string;
  reading_minutes: number;
  views_count?: number;
  is_featured?: boolean;
  published_at?: string | null;
  /** فارغ: مقال لكل الأسواق */
  country_code?: string | null;
}

/** الخادم يقصّ كل ردّ عند هذا الحدّ بلا خطأ، فتُطلب الصفحات حتى يكتمل العدد. */
const PAGE = 100;

async function page(offset: number, country: string): Promise<{ results: ArticleCard[]; count: number }> {
  const res = await fetchRetry(`${API}/blog/?limit=${PAGE}&offset=${offset}${country}`, { next: { revalidate: 600 } });
  const data = res?.ok ? await res.json() : null;
  return { results: data?.results ?? [], count: data?.count ?? 0 };
}

/** كل المقالات مرّة واحدة: الترتيب والتوزيع على الصفحات يقعان هنا، لا بنداء لكل قسم. */
export const getArticles = cache(async (country?: string): Promise<ArticleCard[]> => {
  const of = country ? `&country=${country.toUpperCase()}` : "";
  const first = await page(0, of);
  const rest = await Promise.all(Array.from({ length: Math.max(0, Math.ceil(first.count / PAGE) - 1) }, (_, i) => page((i + 1) * PAGE, of)));
  return [first, ...rest].flatMap((p) => p.results);
});

/** سوق الزائر من كعكته: المدوّنة عابرة للأسواق، وصدرها مقالات بلده. */
export async function visitorMarket(): Promise<MarketCode> {
  const saved = (await cookies()).get("mk_market")?.value?.toLowerCase();
  return isMarket(saved) ? saved : DEFAULT_MARKET;
}

export const inMarket = (a: ArticleCard, market: string) => !a.country_code || a.country_code.toLowerCase() === market;

/** معرّف التصنيف: بعض المقالات سُجّل تصنيفها باسمه لا بمعرّفه. */
export const categoryOf = (a: ArticleCard) => BLOG_CATEGORIES.find((c) => c.slug === a.category || c.label === a.category)?.slug ?? a.category;

const SHORT: Record<string, string> = { buying: "الشراء", renting: "الإيجار", market: "السوق والأسعار", city_guide: "أدلّة المدن", safety: "الأمان", tips: "نصائح" };
export const shortCategory = (slug: string, label?: string) => SHORT[slug] ?? label ?? slug;

/** ترتيب التصنيفات في أعلى المدوّنة. */
export const CATEGORY_ORDER = ["buying", "renting", "tips", "market", "city_guide", "safety"];

/** العنوان إلى سؤاله أو قبل شرحه: ما بعدهما وصفٌ للمقال لا للموضوع. */
export function shortTitle(title: string) {
  const [head] = title.split(/\s[—–]\s/);
  const ask = head.indexOf("؟");
  return ask > 0 ? head.slice(0, ask + 1) : head;
}

/** بلا تشكيل، فيطابق «حجّة» اسم المدينة «حجة». */
const plain = (s: string) => s.replace(/[\u064B-\u0652]/g, "").replace(/[أإآ]/g, "ا");

/** موضوع المقال من عنوانه، والصور التي تمثّله. أوّل قاعدة تطابق تفوز. */
const TOPICS: { match: RegExp; label?: string; photos: string[] }[] = [
  { match: /كهرب/, photos: ["electric"] },
  { match: /سباك|مياه/, photos: ["plumb"] },
  { match: /مخازن|مستودع|تجاري/, photos: ["store"] },
  { match: /بناء|مقاول|اساسات|ترميم|تشطيب/, label: "البناء", photos: ["site", "worker", "plans", "electric"] },
  { match: /ارض|اراض|لبنة|قصبة|معاد|مساح/, label: "الأراضي", photos: ["field", "plot", "plans"] },
  { match: /تمويل|دفعة|قسط|تقسيط|رهن/, label: "التمويل", photos: ["dining", "living"] },
  { match: /ملكية|توثيق|تسجيل|موروث|سند|صك|طابو/, label: "التوثيق", photos: ["plans", "house", "green"] },
  { match: /ايجار|استئجار|مستاجر|سكن|شقة/, label: "الإيجار", photos: ["cream", "kitchen", "bright", "apt"] },
  { match: /استثمار|سوق|ذهب|عائد/, label: "الاستثمار", photos: ["tower", "villa"] },
];
const REST = ["house", "sofa", "warm", "villa", "living", "villa2", "bed", "kitchen2"];
const topicOf = (a: ArticleCard) => TOPICS.find((t) => t.match.test(plain(a.title)));

/** صور مختارة لمقالات بعينها. */
const COVERS: Record<string, string> = {
  "yemen-land-units-explained": "field",
  "verify-property-ownership-yemen": "green",
  "yemen-renting-guide": "cream",
  "choose-trusted-contractor-yemen": "plans",
  "fake-listing-red-flags": "tower",
  "estimate-construction-cost-yemen": "site",
  "cost-per-square-meter-yemen": "worker",
  "reduce-construction-cost": "electric",
  "land-buying-guide-yemen": "plot",
  "measure-land-before-buying": "plot",
  "land-price-calculation": "field",
  "property-down-payment-guide": "dining",
  "mortgage-alternatives-yemen": "living",
  "property-title-transfer-yemen": "plans",
  "inherited-family-property": "house",
  "sanaa-property-buying-guide-2026": "apt",
};

/** ما يُكتب فوق العنوان: البناء والأراضي موضوعان بذاتهما، وما سواهما بتصنيفه. */
export function labelOf(a: ArticleCard) {
  const topic = topicOf(a)?.label;
  return topic === "البناء" || topic === "الأراضي" ? topic : shortCategory(categoryOf(a), a.category_display);
}
/** داخل صفحة التصنيف: موضوع المقال، فاسم التصنيف مكتوب في عنوانها. */
export const topicLabel = (a: ArticleCard) => (categoryOf(a) === "city_guide" ? "المدن" : topicOf(a)?.label ?? labelOf(a));

export type WithPhoto<T> = T & { photo: string };

/** يضيف `photo` لكل مقال بلا تكرار ما دام في القائمة بديل. `taken` ما تعرضه الصفحة نفسها. */
export function withPhotos<T extends ArticleCard>(articles: T[], taken: string[] = []): WithPhoto<T>[] {
  const used = new Set(taken);
  return articles.map((a) => {
    if (a.cover_image) return { ...a, photo: a.cover_image };
    const choices = [COVERS[a.slug], ...(topicOf(a)?.photos ?? []), ...REST].filter(Boolean);
    const pick = choices.find((p) => !used.has(p)) ?? choices[a.id % choices.length];
    used.add(pick);
    return { ...a, photo: `/photos/${pick}.webp` };
  });
}

interface Place { id: number; name_ar: string; country_name?: string; image?: string | null }
const getPlaces = cache(async (): Promise<Place[]> => {
  try {
    const res = await fetch(`${API}/cities/?limit=1000`, { next: { revalidate: 3600 } });
    return res.ok ? (await res.json()).results ?? [] : [];
  } catch {
    return [];
  }
});

/** أدلّة المدن بشكل مدينتها على الخريطة. ما لم تُعرف مدينته يبقى بصورته. */
export async function withCityMaps<T extends ArticleCard>(articles: WithPhoto<T>[]): Promise<(WithPhoto<T> & { city?: number })[]> {
  const places = (await getPlaces()).filter((c) => c.image && c.name_ar.length > 1).sort((a, b) => b.name_ar.length - a.name_ar.length);
  return articles.map((a) => {
    if (a.cover_image || categoryOf(a) !== "city_guide") return a;
    const words = ` ${plain(a.title).replace(/[^\u0621-\u064A\s]/g, " ").replace(/\s+/g, " ")} `;
    // «المنصورة» حيّ في عدن ومدينة في مصر: لا تُطلب المدينة إلا في بلد المقال.
    const land = isMarket(a.country_code) ? plain(MARKET_NAMES[a.country_code.toLowerCase() as MarketCode]) : null;
    const city = places.find((c) => (!land || plain(c.country_name ?? "") === land) && new RegExp(` (و|في|ب)?${plain(c.name_ar)} `).test(words));
    return city ? { ...a, photo: `/cities/${city.id}.webp`, city: city.id } : a;
  });
}

/** ما اختير للصدارة بترتيبه، ثم المميّز من اللوحة، ثم الأكثر قراءة. */
const PICKS = [
  "verify-property-ownership-yemen", "land-buying-guide-yemen", "property-down-payment-guide", "mortgage-alternatives-yemen", "property-title-transfer-yemen", "inherited-family-property",
  "yemen-renting-guide", "fake-listing-red-flags",
  "choose-trusted-contractor-yemen", "estimate-construction-cost-yemen", "cost-per-square-meter-yemen", "reduce-construction-cost", "foundation-types-guide",
  "aden-neighborhoods-guide", "sanaa-neighborhoods-guide", "seiyun-tarim-real-estate-guide",
];
const rank = (a: ArticleCard) => PICKS.indexOf(a.slug) + 1 || PICKS.length + (a.is_featured ? 1 : 2);
export const byReads = (a: ArticleCard, b: ArticleCard) => (b.views_count ?? 0) - (a.views_count ?? 0);
export const byPick = (a: ArticleCard, b: ArticleCard) => rank(a) - rank(b) || byReads(a, b);

/** الأداة التي تحسب ما يشرحه المقال: المربوطة به أوّلاً، ثم أداة موضوعه. */
const TOPIC_TOOLS: Record<string, string> = { البناء: "construction-cost", الأراضي: "area-converter", التمويل: "installment", الإيجار: "rent-affordability", الاستثمار: "rental-yield" };
export function toolOf(a: ArticleCard) {
  const linked = Object.entries(TOOL_ARTICLES).find(([, list]) => list.includes(a.slug))?.[0];
  return linked ?? TOPIC_TOOLS[topicOf(a)?.label ?? ""];
}

/** ثلاثة مقالات للحاسبة: المربوطة بها ما دامت منشورة، ثم الأقرأ في موضوعها. */
export async function articlesOfTool(tool: string): Promise<ArticleCard[]> {
  const all = await getArticles();
  const linked = (TOOL_ARTICLES[tool] ?? []).flatMap((slug) => all.filter((a) => a.slug === slug));
  const near = all.filter((a) => !linked.includes(a) && toolOf(a) === tool).sort(byReads);
  return [...linked, ...near].slice(0, 3);
}

export const isBuilding = (a: ArticleCard) => topicOf(a)?.label === "البناء";
