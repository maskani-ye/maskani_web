import { CURRENCY_SYMBOLS, DEFAULT_CURRENCY, formatNumber } from "@/lib/utils";

export interface SavedSearch {
  id: number;
  name: string;
  filters: Record<string, string | number>;
  notify: boolean;
}

/** اسم النوع جمعاً في عنوان البحث. ما ليس هنا يُكتب باسمه كما في النظام. */
const PLURAL: Record<string, string> = { apartment: "شقق", house: "بيوت", land: "أراضٍ", shop: "محلات", office: "مكاتب", warehouse: "مستودعات", farm: "مزارع", building: "عمارات" };
export type Noun = [string, string, string, string];
const NOUNS: Record<string, Noun> = { land: ["أرض واحدة", "أرضان", "أراضٍ", "أرضًا"] };

/** ما يُعدّ في نتائج البحث: أرض أو شقة، وإلا عقار. */
export function searchNoun(s: SavedSearch, types: { id: number; slug: string }[]): Noun {
  return NOUNS[types.find((t) => String(t.id) === String(s.filters.property_type))?.slug ?? ""] ?? ["عقار واحد", "عقاران", "عقارات", "عقارًا"];
}
const OFFER: Record<string, string> = { sale: "للبيع", rent_monthly: "للإيجار", rent_yearly: "للإيجار السنوي", rent_daily: "للإيجار اليومي" };
const PER: Record<string, string> = { rent_monthly: " شهريًا", rent_yearly: " سنويًا", rent_daily: " يوميًا" };

const range = (min: unknown, max: unknown, unit: string) => {
  const n = (v: unknown) => formatNumber(Number(v));
  if (min && max) return `من ${n(min)} إلى ${n(max)} ${unit}`;
  if (max) return `حتى ${n(max)} ${unit}`;
  return min ? `من ${n(min)} ${unit}` : "";
};

/** «شقق للإيجار في إب»، وتحته «حتى 100,000 ر.ي شهريًا، 3 غرف فأكثر». */
export function describeSearch({ name, filters: f }: SavedSearch, types: { id: number; name_ar: string; slug: string }[], cityName?: string): { title: string; detail: string } {
  const type = types.find((t) => String(t.id) === String(f.property_type));
  const offer = String(f.offer_type ?? "");
  const what = type ? PLURAL[type.slug] ?? type.name_ar : "عقارات";
  const title = [what, OFFER[offer], cityName && `في ${cityName}`].filter(Boolean).join(" ");

  const symbol = CURRENCY_SYMBOLS[String(f.price_currency || DEFAULT_CURRENCY)] ?? "";
  const price = range(f.price_min, f.price_max, symbol + (PER[offer] ?? ""));
  const area = range(f.area_min, f.area_max, "م²");
  const rooms = Number(f.rooms_min || f.rooms);
  const limits = [price, rooms && `${formatNumber(rooms)} غرف${f.rooms_min ? " فأكثر" : ""}`, area, f.search && `«${f.search}»`].filter(Boolean);
  return { title: name || title, detail: limits.length ? limits.join("، ") : "أي مساحة، أي سعر" };
}
