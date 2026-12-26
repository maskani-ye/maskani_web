"use client";

import Link from "next/link";
import { RequestRow } from "@/components/cards/shell";
import { formatNumber, propertyTypeName } from "@/lib/utils";

/**
 * صيغة العرض في جملةٍ عربية سليمة.
 *
 * ⚠️ اشتقاقُها من `offerTypeLabels` بإضافة لام يُنتج «مطلوب شقة **للإيجار
 * شهري** في إب» — تركيبٌ مكسور. الجدول الصريح أقصر من التحايل النحويّ وأصحّ.
 */
const FOR_OFFER: Record<string, string> = {
  sale: "للبيع",
  rent_monthly: "للإيجار الشهري",
  rent_yearly: "للإيجار السنوي",
  rent_daily: "للإيجار اليومي",
};

/** بيانات بطاقة الطلب العقاري — متوافق بنيوياً مع كائنات الطلب في الصفحات. */
export interface RequestCardData {
  id: number;
  title?: string;
  client_name?: string;
  property_type?: unknown;
  /** الاسم العربيّ الجاهز من الخادم — يغطّي الأنواع التي تديرها اللوحة. */
  property_type_name?: string;
  offer_type?: string;
  city_name?: string | null;
  neighborhood?: string | null;
  budget_min?: string | number | null;
  budget_max?: string | number | null;
  currency?: string | null;
  rooms_needed?: number | null;
  additional_specs?: string | null;
  offers_count?: number;
  created_at?: string;
  expires_at?: string | null;
}

/**
 * ⚠️ العنوان الغائب يُركَّب من الطلب نفسه («مطلوب شقة للإيجار الشهري في إب»)،
 * لا من اسم صاحبه: خمس بطاقات تقول «فلان يبحث عن عقار» لا يفرّق بينها شيء.
 */
export function requestTitle(req: RequestCardData): string {
  if (req.title) return req.title;
  const type = req.property_type_name || propertyTypeName(req.property_type);
  return ["مطلوب", type && type !== "أي نوع" ? type : "عقار", FOR_OFFER[req.offer_type ?? ""] ?? "", req.city_name ? `في ${req.city_name}` : ""].filter(Boolean).join(" ");
}

/** أين، وكم غرفة. */
export function requestPlace(req: RequestCardData): string {
  return [
    [req.neighborhood, req.city_name].filter(Boolean).join("، "),
    req.rooms_needed ? (req.rooms_needed === 1 ? "غرفة" : req.rooms_needed === 2 ? "غرفتان" : `${formatNumber(req.rooms_needed)} غرف`) : "",
  ].filter(Boolean).join("، ");
}

/**
 * بطاقة طلب عقاري موحّدة — مصدر واحد لكل الصفحات. ❌ لا تُكرّرها.
 */
export function RequestCard({ request: req }: { request: RequestCardData }) {
  return (
    <Link href={`/requests/${req.id}`} className="block">
      <RequestRow id={req.id} title={requestTitle(req)} subtitle={requestPlace(req) || req.property_type_name || propertyTypeName(req.property_type)} budget={req.budget_max} currency={req.currency} offers={req.offers_count ?? 0} expiresAt={req.expires_at} />
    </Link>
  );
}

export default RequestCard;
