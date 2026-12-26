/**
 * الأسواق — مصدر واحد لرموزها في الويب.
 *
 * ⚠️ **الدولة صارت في المسار لا في التخزين المحلّي.** كل سوق موقعٌ قائم بذاته
 * (`/ye/properties`)، فالرمز يُقرأ من العنوان: يُشارَك الرابط فيفتح على السوق
 * الصحيح، ويُفهرس كل سوق بصفحاته، ويختفي «فلتر الدولة» لأن السؤال أُجيب عند
 * الباب. التخزين المحلّي يبقى لتذكّر **آخر سوق** فيُقترح عند الدخول من `/`.
 *
 * ⚠️ القائمة ثابتة هنا عمداً: تُقرأ في الحافة (middleware) حيث لا يجوز نداء
 * الـAPI في كل طلب. فتح سوق سابع = صفٌّ في القاعدة **و**سطرٌ هنا ونشرة.
 */
export const MARKETS = ["ye", "sa", "jo", "eg", "iq", "om"] as const;
export type MarketCode = (typeof MARKETS)[number];

export const DEFAULT_MARKET: MarketCode = "ye";

/**
 * اسم كل سوق بالعربية — للنصوص التي تُبنى في الخادم قبل تحميل سياق الدول.
 *
 * ⚠️ **مصدرٌ واحد لا نسخةٌ في كل صفحة.** الأسماء تُكتب في نصوص الروابط
 * («تصفّح عقارات العراق») وفي عناوين الصفحات، وتكرارها يعني أنّ تصحيح اسمٍ
 * واحد يحتاج تعقّبه في ملفّات شتّى.
 */
export const MARKET_NAMES: Record<MarketCode, string> = {
  ye: "اليمن",
  sa: "السعودية",
  jo: "الأردن",
  eg: "مصر",
  iq: "العراق",
  om: "عُمان",
};

/** معرّف صفحة الدولة كما في القاعدة: `/properties/country/yemen` */
export const COUNTRY_SLUG: Record<MarketCode, string> = { ye: "yemen", sa: "saudi-arabia", jo: "jordan", eg: "egypt", iq: "iraq", om: "oman" };

/** مدن رئيسية السوق حين يكون ترتيبها مختاراً. بقية الأسواق بترتيب اللوحة. */
const HOME_CITIES: Partial<Record<MarketCode, string[]>> = {
  ye: ["Sanaa", "Aden", "Taiz", "Hadramout", "Marib", "Socotra"],
};

/** ترتيب أشكال المدن في صفحة الدولة. */
const COUNTRY_CITIES: Partial<Record<MarketCode, string[]>> = {
  ye: ["Ibb", "Taiz", "Sanaa", "Aden", "Al Hudaydah", "Hadramout", "Marib", "Socotra", "Dhamar", "Hajjah", "Saada", "Amran", "Al Mahwit", "Lahij", "Abyan", "Shabwah", "Al Mahrah", "Al Dhale'e", "Raymah"],
};

export function countryCities<T extends { name_en?: string | null; properties_count?: number }>(cities: T[], market: string): T[] {
  return homeCities(cities, market, Infinity, COUNTRY_CITIES).sort((a, b) => (b.properties_count ?? 0) - (a.properties_count ?? 0));
}

export function homeCities<T extends { name_en?: string | null }>(cities: T[], market: string, take = 6, order = HOME_CITIES): T[] {
  const first = order[market.toLowerCase() as MarketCode] ?? [];
  const rank = (c: T) => first.indexOf(c.name_en ?? "") + 1 || first.length + 1;
  return [...cities].sort((a, b) => rank(a) - rank(b)).slice(0, take);
}

export function isMarket(code: string | undefined | null): code is MarketCode {
  return !!code && (MARKETS as readonly string[]).includes(code.toLowerCase());
}

/** الأقسام المرتبطة بسوق — وحدها تُنقل تحت البادئة. */
export const MARKET_SECTIONS = ["properties", "services", "requests", "jobs"] as const;

/**
 * يبني مسار القسم داخل سوق. يُستعمل في كل رابط داخليّ يخصّ سوقاً، فلا يتسرّب
 * رابطٌ بلا بادئة يُخرج الزائر من سوقه بلا أن يدري.
 */
export function marketPath(market: string, path = ""): string {
  const clean = path.replace(/^\/+/, "");
  return clean ? `/${market}/${clean}` : `/${market}`;
}

/**
 * يستخرج السوق من مسار حاليّ ويعيد الباقي — أساس مبدّل الدولة: التبديل يفتح
 * **نفس القسم** في السوق الآخر لا يعيد الزائر إلى البداية.
 */
export function splitMarket(pathname: string): { market: MarketCode | null; rest: string } {
  const m = pathname.match(/^\/([a-z]{2})(\/.*)?$/i);
  if (m && isMarket(m[1])) {
    return { market: m[1].toLowerCase() as MarketCode, rest: m[2] || "" };
  }
  return { market: null, rest: pathname };
}
