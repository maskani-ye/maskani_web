"use client";

import { useEffect, useState } from "react";
import Link from "@/components/nav/MarketLink";
import type { ServiceCardData } from "@/components/services/ServiceCard";
import { yearsOf } from "@/components/services/ServiceCard";
import { buttonClass } from "@/components/ui/buttonClass";
import { useCountry } from "@/context/CountryContext";
import { api } from "@/lib/api";
import type { PaginatedResponse } from "@/types";

const CONTRACTOR = 3; // تصنيف «مقاول»

/** بعد الحساب يأتي من يبني: مقاول من سوق الزائر، أو طلبٌ ينشره حين لا مقاول فيه بعد. */
export function ContractorTile() {
  const { code } = useCountry();
  const [one, setOne] = useState<ServiceCardData | null>(null);
  useEffect(() => {
    if (!code) return;
    let on = true;
    api.get<PaginatedResponse<ServiceCardData>>("/services/", { params: { offset: 0, limit: 1, country: code, category: CONTRACTOR } })
      .then(({ data }) => { if (on) setOne(data.results[0] ?? null); })
      .catch(() => {});
    return () => { on = false; };
  }, [code]);

  const about = one ? [one.user_name, one.experience_years ? yearsOf(one.experience_years) : "", one.cities_names?.[0]].filter(Boolean).join("، ") : "اكتب ما تريد بناءه، ويرسل المقاولون عروضهم لك.";
  return (
    <Link href={one ? `/services/${one.id}` : "/jobs/create"} className="relative block min-h-75 overflow-hidden rounded-3xl">
      <img src="/photos/site.webp" alt="عمّال في موقع بناء" loading="lazy" className="absolute inset-0 h-full w-full object-cover object-[50%_40%]" />
      <span className="absolute inset-x-0 bottom-0 flex flex-col items-start bg-scrim px-6.5 pb-6 pt-27.5 text-onPrimary">
        <b className="text-h3">الأرقام تحتاج مقاولًا</b>
        <span className="mb-3.5 text-body text-onDarkHigh">{about}</span>
        <span className={buttonClass({ variant: "gold" })}>{one ? "افتح ملفه" : "انشر طلبك"}</span>
      </span>
    </Link>
  );
}
