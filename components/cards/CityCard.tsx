import Link from "@/components/nav/MarketLink";
import { cn } from "@/lib/utils";

const SIZES = {
  city: { photo: "h-city rounded-2xl", name: "text-title" },
  // صفحة الدولة: ثلاث كبيرة ثم صفوف من ثمان
  big: { photo: "h-35 rounded-2xl md:h-42.5 lg:h-62.5", name: "text-h3" },
  small: { photo: "h-35 rounded-tile md:h-42.5 lg:h-33", name: "text-label font-bold" },
};

/** مدينة بشكلها على الخريطة واسمها. */
export function CityCard({ city, href, note, size = "city", className }: { city: { name_ar: string; image?: string | null }; href: string; note?: string; size?: keyof typeof SIZES; className?: string }) {
  const { photo, name } = SIZES[size];
  return (
    <Link href={href} className={cn("group block min-w-0", className)}>
      <span className={cn("block overflow-hidden bg-sea", photo)}>
        <img src={city.image ?? ""} alt={`شكل ${city.name_ar} على الخريطة`} loading="lazy" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
      </span>
      <span className={cn("flex items-center justify-between gap-2 px-1.5 pt-2.5 text-textPrimary", name)}>
        <span className="truncate">{city.name_ar}</span>
        {note && <span className="shrink-0 text-caption font-semibold text-primary">{note}</span>}
      </span>
    </Link>
  );
}
