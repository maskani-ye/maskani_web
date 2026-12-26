import { clsx, type ClassValue } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";
import { format } from "date-fns";
import { ar } from "date-fns/locale";
import { AppTypography } from "@/lib/core/themes/app_typography";

/**
 * ⚠️ **`twMerge` كان يبتلع لون النصّ.**
 *
 * سُلَّمنا الطباعيّ يسمّي المقاسات بأدوارها (`text-body` · `text-caption` ·
 * `text-h1`) لا بأحجامها. و`tailwind-merge` لا يعرف هذه الأسماء، فيصنّفها
 * **لون نصّ** — ويُسقط ما قبلها من ألوان. فزرّ `Button` المعرَّف
 * `"bg-primary text-white … text-body"` كان يصل إلى المتصفّح بلا `text-white`
 * إطلاقاً: نصٌّ بلون `ink` على خلفية `primary`، تباينه **١٫١١:١** — أي زرٌّ
 * أسود على أسود.
 *
 * ولم يُكشف بقراءة الشيفرة: `text-white` مكتوبٌ في الملفّ ومفقودٌ في الصفحة.
 * كشفه قياس اللون المحسوب على الزرّ المرسوم.
 *
 * فالمقاسات تُعرَّف هنا صراحةً لتُصنَّف `font-size` لا `text-color`.
 */
const twMergeWithScale = extendTailwindMerge({
  // من الثيم نفسه: كل دور يُضاف هناك يُعرَّف هنا، فلا يُحسب لوناً ويُسقَط.
  extend: { classGroups: { "font-size": [{ text: Object.keys(AppTypography.fontSize) }] } },
});

export function cn(...inputs: ClassValue[]) {
  return twMergeWithScale(clsx(inputs));
}

/** قيمة محسوبة وحدها تُمرَّر متغيّرًا، والشكل يبقى في الأصناف: `w-[var(--w)]`. */
export const cssVars = (vars: Record<string, string | number>) =>
  Object.fromEntries(Object.entries(vars).map(([k, v]) => [`--${k}`, v])) as React.CSSProperties;

export const CURRENCY_LABELS: Record<string, string> = {
  // الريال اليمني عملتان: صنعاء وعدن (الفرق ثلاثة أضعاف في سعر الصرف).
  YER: "ريال يمني (صنعاء)",
  YEA: "ريال يمني (عدن)",
  SAR: "ريال سعودي",
  JOD: "دينار أردني",
  EGP: "جنيه مصري",
  IQD: "دينار عراقي",
  OMR: "ريال عُماني",
  USD: "دولار",
};

export const CURRENCY_SYMBOLS: Record<string, string> = {
  YER: "ر.ي",
  YEA: "ر.ي (عدن)",
  SAR: "ر.س",
  JOD: "د.أ",
  EGP: "ج.م",
  IQD: "د.ع",
  OMR: "ر.ع",
  USD: "$",
};

// المصدر الوحيد لقائمة العملات في الويب — الترتيب مقصود: اليمن أولاً (السوق
// الأساسي)، ويطابق `Currency` في الباك اند و`Currency` في تطبيقَي Flutter.
export const CURRENCIES: { value: string; symbol: string; label: string }[] = [
  { value: "YER", symbol: CURRENCY_SYMBOLS.YER, label: CURRENCY_LABELS.YER },
  { value: "YEA", symbol: CURRENCY_SYMBOLS.YEA, label: CURRENCY_LABELS.YEA },
  { value: "SAR", symbol: CURRENCY_SYMBOLS.SAR, label: CURRENCY_LABELS.SAR },
  { value: "JOD", symbol: CURRENCY_SYMBOLS.JOD, label: CURRENCY_LABELS.JOD },
  { value: "EGP", symbol: CURRENCY_SYMBOLS.EGP, label: CURRENCY_LABELS.EGP },
  { value: "IQD", symbol: CURRENCY_SYMBOLS.IQD, label: CURRENCY_LABELS.IQD },
  { value: "OMR", symbol: CURRENCY_SYMBOLS.OMR, label: CURRENCY_LABELS.OMR },
  { value: "USD", symbol: CURRENCY_SYMBOLS.USD, label: CURRENCY_LABELS.USD },
];

// العملة الافتراضية — يجب أن تطابق `Currency.YER` في الباك اند.
export const DEFAULT_CURRENCY = "YER";

// نصّ موحّد لغياب السعر — «السعر عند التواصل» يشجّع على النقر/التواصل.
export const PRICE_ON_REQUEST = "السعر عند التواصل";

/**
 * تنسيق عدد بالأرقام 1234 — **مصدر واحد** لكل رقم في المنصّة.
 *
 * ⚠️ `toLocaleString("ar")` بلا إقليم يُنتج نتيجتين مختلفتين:
 *   Node (SSR):     (1234).toLocaleString("ar") → "1,234"   أرقام غربية
 *   Chrome (عميل):  (1234).toLocaleString("ar") → "١٬٢٣٤"   أرقام هندية
 * فكل رقم يُرسَم على الخادم ثم يُرطَّب في المتصفّح يختلف بين النسختين — عدم
 * تطابق ترطيب صامت، وأرقام مختلطة على الشاشة الواحدة. والوسم بالإقليم يحسم
 * الأمر في البيئتين، و`nu-latn` يثبّت الأرقام 1234 في كل سوق.
 */
export const NUMERIC_LOCALE = "ar-EG-u-nu-latn";

export function formatNumber(
  n: number | string | null | undefined,
  options?: Intl.NumberFormatOptions,
): string {
  const num = typeof n === "string" ? parseFloat(n) : n;
  if (num == null || isNaN(num)) return "";
  return num.toLocaleString(NUMERIC_LOCALE, options);
}

/** السعر ووحدته منفصلين — الرقم كبير والوحدة صغيرة بجانبه. `null` حين لا سعر معلن. */
export function priceParts(
  price: string | number | null | undefined,
  currency?: string | null,
  offerType?: string | null,
): { amount: string; unit: string } | null {
  const num = typeof price === "string" ? parseFloat(price) : price;
  // الصفر والفراغ يعنيان «لم يُذكر» لا «مجّاناً».
  if (num == null || isNaN(num) || num <= 0) return null;
  const cur = (currency || DEFAULT_CURRENCY).toUpperCase();
  const period = { rent_monthly: "شهريًا", rent_yearly: "سنويًا", rent_daily: "يوميًا" }[offerType ?? ""];
  return {
    amount: formatNumber(num, { maximumFractionDigits: 0 }),
    unit: [CURRENCY_SYMBOLS[cur] ?? cur, period].filter(Boolean).join(" "),
  };
}

/**
 * السعر نصّاً واحداً: «100,000 ر.ي».
 *
 * ⚠️ الرمز من `CURRENCY_SYMBOLS` لا من `Intl`: الأخير يكتب رمزاً مختلفاً لكل بيئة،
 * ويطبع «YEA» لاتينياً لأن ريال عدن رمزٌ داخليّ ليس ISO.
 */
export function formatPrice(price: string | number | null | undefined, currency?: string | null): string {
  const num = typeof price === "string" ? parseFloat(price) : price;
  if (num == null || isNaN(num)) return PRICE_ON_REQUEST;
  const cur = (currency || DEFAULT_CURRENCY).toUpperCase();
  return `${formatNumber(num, { maximumFractionDigits: 0 })} ${CURRENCY_SYMBOLS[cur] ?? cur}`;
}

/** سعر قصير لدبّوس الخريطة: «80 ألف» · «14 مليون». */
export function formatPriceShort(price: string | number | null | undefined): string | null {
  const num = typeof price === "string" ? parseFloat(price) : price;
  if (num == null || isNaN(num) || num <= 0) return null;
  if (num >= 1_000_000) return `${formatNumber(num / 1_000_000, { maximumFractionDigits: 1 })} مليون`;
  if (num >= 10_000) return `${formatNumber(num / 1000, { maximumFractionDigits: 0 })} ألف`;
  return formatNumber(num, { maximumFractionDigits: 0 });
}

/** الميزانية كما تُقال: «60,000 ر.ي»، و«12 مليون ر.ي» حين تكون بالملايين. */
export function formatBudget(amount: string | number, currency?: string | null): string {
  const code = (currency || DEFAULT_CURRENCY).toUpperCase();
  return Number(amount) >= 1_000_000 ? `${formatPriceShort(amount)} ${CURRENCY_SYMBOLS[code] ?? code}` : formatPrice(amount, currency);
}

export function formatRelativeTime(date: string): string {
  const minutes = Math.max(0, Math.floor((Date.now() - new Date(date).getTime()) / 60000));
  if (minutes < 1) return "الآن";
  if (minutes < 60) return `قبل ${countText(minutes, ["دقيقة", "دقيقتين", "دقائق", "دقيقة"])}`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `قبل ${countText(hours, ["ساعة", "ساعتين", "ساعات", "ساعة"])}`;
  const days = Math.floor(hours / 24);
  if (days === 1) return "أمس";
  if (days < 7) return `قبل ${countText(days, ["يوم", "يومين", "أيام", "يومًا"])}`;
  if (days < 30) return `قبل ${countText(Math.floor(days / 7), ["أسبوع", "أسبوعين", "أسابيع", "أسبوعًا"])}`;
  if (days < 365) return `قبل ${countText(Math.floor(days / 30), ["شهر", "شهرين", "أشهر", "شهرًا"])}`;
  return `قبل ${countText(Math.floor(days / 365), ["سنة", "سنتين", "سنوات", "سنة"])}`;
}

/** «10 دقائق»: كم مضى، بلا «قبل»، للقوائم الضيّقة. */
export function elapsed(date: string): string {
  return formatRelativeTime(date).replace(/^قبل /, "").replace("دقيقتين", "دقيقتان").replace("ساعتين", "ساعتان").replace("يومين", "يومان").replace("أسبوعين", "أسبوعان").replace("شهرين", "شهران").replace("سنتين", "سنتان");
}

/** «5:20 م» */
export const clockTime = (date: string) => new Date(date).toLocaleTimeString(NUMERIC_LOCALE, { hour: "numeric", minute: "2-digit" });

/** اليوم الذي وقع فيه: «اليوم»، «أمس»، «الثلاثاء»، ثم تاريخه. */
export function dayName(date: string): string {
  const days = Math.round((new Date().setHours(0, 0, 0, 0) - new Date(date).setHours(0, 0, 0, 0)) / 86_400_000);
  if (days <= 0) return "اليوم";
  if (days === 1) return "أمس";
  return days < 7 ? format(new Date(date), "EEEE", { locale: ar }) : formatDate(date);
}

export function formatDate(date: string): string {
  return format(new Date(date), "d MMMM yyyy", { locale: ar });
}

// خريطة احتياطية للأنواع الأربعة القديمة فقط. الأنواع تُدار من اللوحة (22 نوعاً
// وتزيد)، والمصدر الصحيح لاسمها العربيّ هو `property_type_name` من الخادم —
// هذه الخريطة لِما وصل قبل إضافة ذلك الحقل.
export const propertyTypeLabels: Record<string, string> = {
  apartment: "شقة",
  house: "بيت / فيلا",
  land: "أرض",
  commercial: "محل تجاري",
  any: "أي نوع",
};

// property_type may arrive as a nested object {id,name_ar,icon} (current API),
// a legacy slug string, or a bare id — always render a safe label, never an object.
export function propertyTypeName(pt: unknown): string {
  if (pt && typeof pt === "object" && "name_ar" in pt) {
    return String((pt as { name_ar: string }).name_ar);
  }
  if (typeof pt === "string") return propertyTypeLabels[pt] ?? pt;
  return "—";
}

export const offerTypeLabels: Record<string, string> = {
  sale: "للبيع",
  rent_monthly: "إيجار شهري",
  rent_yearly: "إيجار سنوي",
  rent_daily: "إيجار يومي",
};

export const furnishingLabels: Record<string, string> = {
  furnished: "مفروشة",
  unfurnished: "غير مفروشة",
  semi_furnished: "نصف مفروشة",
};

export const statusLabels: Record<string, string> = {
  available: "متاح",
  reserved: "محجوز",
  sold_rented: "مباع / مؤجّر",
};

export const statusColors: Record<string, string> = {
  available: "bg-green-100 text-green-700",
  reserved: "bg-yellow-100 text-yellow-700",
  sold_rented: "bg-gray-100 text-gray-600",
};

export const fraudTypeLabels: Record<string, string> = {
  fake_property: "عقار وهمي",
  scam: "نصب واحتيال",
  fake_owner: "منتحل صفة مالك",
  double_rent: "تأجير مزدوج",
  deposit_theft: "سرقة العربون",
  fake_photos: "صور ليست للعقار",
  forged_documents: "وثائق مزوّرة",
  other: "أخرى",
};

export const reportStatusLabels: Record<string, string> = {
  pending: "قيد المراجعة",
  verified: "موثّق",
  rejected: "مرفوض",
};

export const reportStatusColors: Record<string, string> = {
  pending: "bg-yellow-100 text-yellow-700",
  verified: "bg-red-100 text-red-700",
  rejected: "bg-gray-100 text-gray-600",
};

export const serviceCategoryLabels: Record<string, string> = {
  architect: "مهندس معماري",
  interior_designer: "مصمم داخلي",
  contractor: "مقاول",
  supervisor: "مشرف بناء",
  electrician: "كهربائي",
  plumber: "سباك",
  ac_technician: "فني تكييف",
  painter: "دهان",
  cleaner: "شركة تنظيف",
  maintenance: "صيانة عامة",
  other: "أخرى",
};

export const roleLabels: Record<string, string> = {
  user: "مستخدم",
  admin: "مشرف",
};

/** عددٌ ومعدوده بصيغته العربية: [مفرد، مثنّى، جمع 3-10، تمييز 11 فأكثر]. */
export function countText(n: number, [one, two, few, many]: [string, string, string, string]): string {
  if (n === 1) return one;
  if (n === 2) return two;
  const tail = n % 100;
  return `${formatNumber(n)} ${tail >= 3 && tail <= 10 ? few : many}`;
}
