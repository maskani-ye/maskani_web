import { notFound } from "next/navigation";
import type { Property } from "@/types";
import PropertyDetailClient from "./PropertyDetailClient";
import { CampaignSlot } from "@/components/campaigns/CampaignSlot";

/**
 * ⚠️ درسٌ من عطل حيّ (2026-08-23): بُني الويب بينما كانت القاعدة ساقطة، فثُبِّتت
 * صفحاتٌ على **404 دائم** وزارها جوجل فسجّلها «غير موجودة». بلا `revalidate` لا
 * تُعيد الصفحة المحاولة أبداً مهما تعافى الخادم — فيتحوّل عطلٌ عابر إلى ضرر
 * دائم في نتائج البحث.
 */
export const revalidate = 3600;

// ⚠️ **وجودها شرطٌ للتخزين، لا لتوليد الصفحات.** مسارٌ ديناميكيّ بلا
// `generateStaticParams` يُصيَّره Next عند كل طلب (`no-store`) ولا يدخل ISR
// إطلاقاً — كان هذا سبب استهلاك المعالج: كل زيارةٍ تصيير كامل من الصفر.
// والقائمة فارغة عمداً: آلاف الصفحات وقت البناء تُطيله بلا فائدة (١٦٤ صفحة
// فقط زارها بشرٌ في ثلاثين يوماً)، و`dynamicParams` الافتراضيّ يولّدها عند
// أوّل طلبٍ ثم يخزّنها ساعةً.
export async function generateStaticParams() {
  return [];
}



const API = process.env.NEXT_PUBLIC_API_URL || "https://api.maskani.homes/api/v1";

// خادمي — يجلب العقار ويُصيّره فورًا (المحتوى في HTML الخام: العنوان/السعر/الوصف/
// المواصفات) ثم يسلّمه للجزيرة التفاعلية. no_count=1: التصيير الخادمي لا يزيد عدّاد
// الزيارات (العميل يعدّها عبر تحميله).
//
// ⚠️ **كانت `cache: "no-store"` — وثمنها أنّ كل زيارةٍ لأيّ عقار تُصيَّر من
// الصفر.** كُتبت كي يعمل ٤٠٤ الحقيقيّ، وهي نيّةٌ سليمة بثمنٍ باهظ: الجلب بلا
// تخزين يُحوّل الصفحة كلّها إلى ديناميكية ويُلغي `revalidate` المعلنة أعلاه.
// والقياس الحيّ (2026-09-22): ٤٫٧ ثانية للطلب الواحد، و**٨٠٩ طلباً يومياً
// تُقتل لتجاوزها سقف المعالجة** — أي زائرٌ لا تُفتح له الصفحة. وصفحة العقار
// أكثر صفحات الموقع زيارةً (٦٬٨٠٧ عقاراً).
//
// والتخزين لساعة يحفظ الهدفين: ٤٠٤ يبقى ٤٠٤ حقيقياً، لكنّه **يُعاد فحصه بعد
// ساعة** — فعطلٌ عابر في الخادم لا يتحوّل إلى ضرر دائم كما وقع في 2026-08-23،
// وهو الخوف الذي كُتبت `no-store` من أجله أصلاً.
async function getProperty(id: string): Promise<Property | "NOT_FOUND" | null> {
  try {
    const res = await fetch(`${API}/properties/${id}/?no_count=1`,
                            { next: { revalidate: 3600 } });
    if (res.status === 404) return "NOT_FOUND";
    if (!res.ok) return null;
    return (await res.json()) as Property;
  } catch {
    return null;
  }
}

const NEARBY = 4;

/** ما يشبهه في المدينة، وإن قلّ عن صفٍّ كامل أُكمل بأحدث ما فيها. */
async function getNearby(p: Property): Promise<Property[]> {
  const list = async (path: string): Promise<Property[]> => {
    try {
      const res = await fetch(`${API}${path}`, { next: { revalidate: 600 } });
      if (!res.ok) return [];
      const data = await res.json();
      return Array.isArray(data) ? data : data.results ?? [];
    } catch {
      return [];
    }
  };
  const [similar, city] = await Promise.all([list(`/properties/${p.id}/similar/`), list(`/properties/?city=${p.city}&limit=${NEARBY + 4}&offset=0`)]);
  return [...similar, ...city.filter((c) => c.id !== p.id && !similar.some((x) => x.id === c.id))];
}

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const property = await getProperty(id);
  if (property === "NOT_FOUND") notFound(); // 404 حقيقي (عقار محذوف/غير موجود)
  // بعد notFound()، النوع هنا Property | null: خطأ شبكة عابر يمرّر null وتتكفّل
  // الجزيرة بإعادة المحاولة عميلًا.
  const nearby = property ? await getNearby(property) : [];
  // الإعلان يُجلب في الخادم ويُمرَّر عقدةً جاهزة: الجزيرة عميلٌ لا يجلب بنفسه.
  const campaign = property ? (
    <CampaignSlot key="campaign" placement="property_detail" city={property.city} topic={[property.title]} />
  ) : null;
  return <PropertyDetailClient id={id} initialProperty={property} nearby={nearby} campaign={campaign} />;
}
