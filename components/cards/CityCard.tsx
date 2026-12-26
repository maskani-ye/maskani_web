"use client";

import { useState } from "react";
import Link from "@/components/nav/MarketLink";
import { cn } from "@/lib/utils";

const SIZES = {
  city: { photo: "h-city rounded-2xl", name: "text-title" },
  // صفحة الدولة: ثلاث كبيرة ثم صفوف من ثمان، ومن أربع على ما دون 1180
  first: { photo: "h-50 rounded-2xl md:h-62.5", name: "text-h3" },
  big: { photo: "h-35 rounded-2xl md:h-62.5", name: "text-h3" },
  small: { photo: "h-35 rounded-tile md:h-42.5 min-[1181px]:h-33", name: "text-label" },
};

/** مدينة بشكلها على الخريطة واسمها. الخانة الكبيرة عريضة، فلها رسم عريض من `public/cities`. */
export function CityCard({ city, href, note, size = "city", className }: { city: { id: number; name_ar: string; image?: string | null }; href: string; note?: string; size?: keyof typeof SIZES; className?: string }) {
  const { photo, name } = SIZES[size];
  // مدينة أُضيفت بعد توليد الرسوم العريضة تعرض صورتها المعتادة.
  const [wide, setWide] = useState(size === "first" || size === "big");
  return (
    <Link href={href} className={cn("group block min-w-0", className)}>
      <span className={cn("block overflow-hidden bg-sea", photo)}>
        <img src={wide ? `/cities/${city.id}.webp` : city.image ?? ""} alt={`شكل ${city.name_ar} على الخريطة`} loading="lazy" onError={() => setWide(false)} className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
      </span>
      <span className={cn("flex items-center justify-between gap-2 px-1.5 pt-2.5 text-textPrimary", name)}>
        <span className="truncate">{city.name_ar}</span>
        {note && <span className="shrink-0 text-caption font-semibold text-primary">{note}</span>}
      </span>
    </Link>
  );
}
