import type { Property } from "@/types";

// ─── حالة نموذج العقار (كل الحقول النصية كسلاسل) ───────────────────────────
export interface PropertyFormState {
  title: string;
  description: string;
  property_type: string; // id
  offer_type: string;
  price: string;
  currency: string;
  area: string;
  rooms: string;
  bathrooms: string;
  floor: string;
  total_floors: string;
  furnishing: string;
  city: string;
  neighborhood: string;
  // مرجع الحيّ إن طابق المكتوبُ حياً مسجّلاً — يبقى الاسم نصّاً حرّاً دائماً.
  neighborhood_ref: string;
  address: string;
  /** رابط فيديو يوتيوب اختياري — جولة مصوّرة للعقار */
  video_url: string;
  contact_phone: string;
  contact_whatsapp: string;
  status: string;
  has_elevator: boolean;
  has_parking: boolean;
  has_garden: boolean;
  has_pool: boolean;
  has_security: boolean;
  has_internet: boolean;
  has_ac: boolean;
  has_generator: boolean;
  has_storage: boolean;
  pets_allowed: boolean;
}

export const emptyPropertyForm: PropertyFormState = {
  title: "", description: "", property_type: "", offer_type: "sale",
  price: "", currency: "YER", area: "", rooms: "", bathrooms: "", floor: "",
  total_floors: "", furnishing: "", city: "", neighborhood: "", neighborhood_ref: "", address: "",
  video_url: "",
  contact_phone: "", contact_whatsapp: "", status: "available",
  has_elevator: false, has_parking: false, has_garden: false, has_pool: false,
  has_security: false, has_internet: false, has_ac: false, has_generator: false,
  has_storage: false, pets_allowed: false,
};

export const FEATURES = [
  ["has_elevator", "مصعد"], ["has_parking", "موقف سيارة"], ["has_garden", "حديقة"], ["has_pool", "مسبح"], ["has_security", "حراسة"],
  ["has_internet", "إنترنت"], ["has_ac", "تكييف"], ["has_generator", "مولّد كهرباء"], ["has_storage", "مخزن"], ["pets_allowed", "الحيوانات مسموحة"],
] as const;

export const PERIODS = [
  { value: "rent_monthly", label: "إيجار شهري", per: "شهريًا" },
  { value: "rent_yearly", label: "إيجار سنوي", per: "سنويًا" },
  { value: "rent_daily", label: "إيجار يومي", per: "يوميًا" },
];
export const FURNISHING = [
  { value: "", label: "غير محدّد" },
  { value: "furnished", label: "مفروش" },
  { value: "semi_furnished", label: "نصف مفروش" },
  { value: "unfurnished", label: "غير مفروش" },
];
/** ما يُسكن تُعدّ غرفه ويُذكر أثاثه. */
export const HOME_SLUGS = ["apartment", "house", "rooms", "building", "chalet", "resthouse"];

const text = (v: unknown) => (v == null ? "" : String(v));
/** عقار من الخادم إلى نموذج تعديله. */
export function formOf(p: Property): PropertyFormState {
  const type = p.property_type as unknown;
  const flags = Object.fromEntries(FEATURES.map(([k]) => [k, !!p[k as keyof Property]])) as Pick<PropertyFormState, (typeof FEATURES)[number][0]>;
  return {
    title: text(p.title), description: text(p.description), property_type: text(type && typeof type === "object" && "id" in type ? type.id : type),
    offer_type: p.offer_type ?? "sale", price: p.price == null ? "" : text(Math.round(Number(p.price))), currency: p.currency ?? "YER",
    area: text(p.area), rooms: text(p.rooms), bathrooms: text(p.bathrooms), floor: text(p.floor), total_floors: text(p.total_floors), furnishing: text(p.furnishing),
    city: text(p.city), neighborhood: text(p.neighborhood), neighborhood_ref: text(p.neighborhood_ref), address: text(p.address), video_url: text(p.video_url),
    contact_phone: text(p.contact_phone), contact_whatsapp: text(p.contact_whatsapp), status: p.status ?? "available", ...flags,
  };
}

// ─── محوّلات القيم إلى payload الخادم ────────────────────────────────────────

// حقول رقمية اختيارية — فارغة تعني null
const NUMERIC_OPTIONAL = ["area", "rooms", "bathrooms", "floor", "total_floors"] as const;
const BOOLEAN_KEYS = FEATURES.map(([k]) => k);

// multipart لإنشاء عقار (مع الصور)
export function buildPropertyFormData(form: PropertyFormState, images: File[]): FormData {
  const fd = new FormData();
  fd.append("title", form.title);
  if (form.description) fd.append("description", form.description);
  fd.append("property_type", form.property_type);
  fd.append("offer_type", form.offer_type);
  if (form.price) fd.append("price", form.price);  // فارغ = «السعر عند التواصل»
  fd.append("currency", form.currency);
  fd.append("city", form.city);
  fd.append("status", form.status);
  if (form.furnishing) fd.append("furnishing", form.furnishing);
  if (form.neighborhood) fd.append("neighborhood", form.neighborhood);
  if (form.neighborhood_ref) fd.append("neighborhood_ref", form.neighborhood_ref);
  if (form.address) fd.append("address", form.address);
  if (form.video_url) fd.append("video_url", form.video_url);
  if (form.contact_phone) fd.append("contact_phone", form.contact_phone);
  if (form.contact_whatsapp) fd.append("contact_whatsapp", form.contact_whatsapp);
  NUMERIC_OPTIONAL.forEach((k) => { if (form[k]) fd.append(k, form[k]); });
  BOOLEAN_KEYS.forEach((k) => fd.append(k, String(form[k as keyof PropertyFormState])));
  images.forEach((img) => fd.append("images", img));
  return fd;
}

// JSON لتعديل عقار (PATCH) — القيم الرقمية الفارغة تصبح null
export function buildPropertyPatch(form: PropertyFormState): Record<string, unknown> {
  const payload: Record<string, unknown> = {
    title: form.title,
    description: form.description,
    property_type: Number(form.property_type),
    offer_type: form.offer_type,
    price: form.price || null,  // فارغ = «السعر عند التواصل»
    currency: form.currency,
    city: Number(form.city),
    status: form.status,
    furnishing: form.furnishing || null,
    neighborhood: form.neighborhood,
    neighborhood_ref: form.neighborhood_ref ? Number(form.neighborhood_ref) : null,
    address: form.address,
    video_url: form.video_url,
    contact_phone: form.contact_phone,
    contact_whatsapp: form.contact_whatsapp,
  };
  NUMERIC_OPTIONAL.forEach((k) => { payload[k] = form[k] ? Number(form[k]) : null; });
  BOOLEAN_KEYS.forEach((k) => { payload[k] = form[k as keyof PropertyFormState]; });
  return payload;
}
