"use client";

import Link from "next/link";
import * as AppIcons from "@/lib/core/themes/app_icons";
import { Avatar } from "@/components/ui/Avatar";
import { servicePhoto } from "@/lib/serviceIcons";
import { cn, formatNumber } from "@/lib/utils";

/** بيانات بطاقة مزوّد الخدمة — متوافق بنيوياً مع كائنات الخدمة في الصفحات. */
export interface ServiceCardData {
  id: number;
  title?: string | null;
  user_name?: string;
  user_avatar?: string | null;
  user_verified?: boolean;
  category?: unknown; // كائن {name_ar} أو سلسلة
  experience_years?: number | null;
  cities_names?: string[];
  average_rating?: number | null;
  reviews_count?: number;
  contact_phone?: string;
}

const categoryName = (cat: unknown): string =>
  cat && typeof cat === "object"
    ? ((cat as { name_ar?: string }).name_ar ?? "")
    : typeof cat === "string"
      ? cat
      : "";

/** «خبرة 20 سنة» */
export const yearsOf = (n: number) => (n === 1 ? "خبرة سنة" : n === 2 ? "خبرة سنتين" : `خبرة ${formatNumber(n)} ${n <= 10 ? "سنوات" : "سنة"}`);

/**
 * بطاقة مزوّد خدمة موحّدة — مصدر واحد لكل الصفحات. ❌ لا تُكرّرها.
 *
 * الخدمة هي العنوان لا اسم صاحبها: من يتصفّح هنا يبحث عن خدمة. والتقييم يظهر
 * حين يوجد فقط، فغيابه لا يُعلَن.
 */
/** بطاقة مزوّد خدمة. `person` تضيف صورته وتقييمه: لقائمة الخدمات لا للرئيسية. */
export function ServiceCard({ provider: p, person = false }: { provider: ServiceCardData; person?: boolean }) {
  const cat = categoryName(p.category);
  const about = [p.user_name, p.experience_years ? yearsOf(p.experience_years) : "", p.cities_names?.slice(0, 2).join(" و")].filter(Boolean).join("، ");

  return (
    <Link href={`/services/${p.id}`} className="group flex h-full flex-col overflow-hidden rounded-2xl border border-divider bg-surface transition-shadow hover:shadow-float md:rounded-3xl">
      <div className={cn("relative flex-1 overflow-hidden bg-divider", person ? "min-h-service-lg" : "min-h-service")}>
        <img src={servicePhoto(p.category)} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover object-[50%_40%] transition-transform duration-500 group-hover:scale-105" />
      </div>
      <div className={cn("flex items-center px-6.5", person ? "gap-4 py-5.5" : "gap-3 py-6")}>
        {person && <Avatar src={p.user_avatar} name={p.user_name} />}
        <div className="min-w-0 flex-1">
          <h3 className="line-clamp-1 text-h2 text-textPrimary">{p.title || cat || "مزوّد خدمة"}</h3>
          <p className="line-clamp-1 text-body text-textSecondary">{about}</p>
          {person && (Number(p.average_rating) > 0 || p.user_verified) && (
            <p className="mt-0.5 flex items-center gap-3 text-caption font-semibold text-textPrimary">
              {Number(p.average_rating) > 0 && (
                <span className="inline-flex items-center gap-1">
                  <AppIcons.star weight="Bold" className="h-4 w-4 text-gold" />
                  {formatNumber(p.average_rating, { maximumFractionDigits: 1 })}
                  <span className="font-normal text-textSecondary">({formatNumber(p.reviews_count ?? 0)})</span>
                </span>
              )}
              {p.user_verified && <span className="inline-flex items-center gap-1 text-success-700"><AppIcons.checkCircle weight="Bold" className="h-4 w-4" /> موثّق</span>}
            </p>
          )}
        </div>
        <span aria-hidden className="inline-flex h-13 w-13 shrink-0 items-center justify-center rounded-full bg-gold text-onGold">
          <AppIcons.arrowLeft className="h-6 w-6" />
        </span>
      </div>
    </Link>
  );
}

export default ServiceCard;
