"use client";

import { usePathname } from "next/navigation";
import { usePageMarket } from "@/components/layout/PageMarket";
import { useCountry } from "@/context/CountryContext";
import { splitMarket } from "@/lib/markets";
import { cn } from "@/lib/utils";

/**
 * البحر أعلى كل صفحة، وعليه خريطة السوق بارزةً — توقيع «الخريطة الحيّة».
 *
 * السوق من المسار أوّلاً، ثم من بلد الصفحة، ثم من اختيار الزائر.
 */
export function SeaBand() {
  const pathname = usePathname() || "/";
  const { country } = useCountry();
  const page = usePageMarket();
  const market = splitMarket(pathname).market ?? page ?? country?.code.toLowerCase() ?? null;

  // قائمة العقارات صدرها حقل بحث لا عنوان: بحر مفتوح خلفه، والخريطة في الصفحة نفسها.
  const open = /^\/([a-z]{2}\/)?properties$/.test(pathname);

  return (
    <div aria-hidden className="absolute inset-x-0 top-0 h-sea overflow-hidden bg-sea bg-seaGradient">
      {market && (
        <img
          src={`/map/sea-${market}.webp`}
          alt=""
          width={2800}
          height={380}
          className={cn("sea-map absolute top-0 h-sea max-w-none", open && "sea-open")}
        />
      )}
    </div>
  );
}
