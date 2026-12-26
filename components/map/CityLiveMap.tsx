"use client";

import Link from "@/components/nav/MarketLink";
import { BrowseMap, useCenterOf } from "@/components/map";
import { buttonClass } from "@/components/ui/buttonClass";
import * as AppIcons from "@/lib/core/themes/app_icons";
import { STREET_ZOOM } from "./constants";
import type { Placeable } from "./spread";

/** خريطة مدينة بعينها داخل صفحتها، ومنها إلى الخريطة الكاملة. */
export function CityLiveMap({ city, listings, href, height = "min-h-82.5" }: {
  city: { id: number; name_ar: string; name_en?: string; latitude?: string | null; longitude?: string | null };
  listings: Placeable[]; href: string; height?: string;
}) {
  const known = useCenterOf(city.id, city.name_ar);
  const lat = Number(city.latitude), lng = Number(city.longitude);
  return (
    <div className={`city-live relative overflow-hidden rounded-3xl bg-mapLand ${height}`}>
      <BrowseMap center={lat && lng ? [lat, lng] : known} zoom={STREET_ZOOM - 0.5} filters={{ city: String(city.id) }} listings={listings} narrow activeId={listings.find((p) => Number(p.price) > 0)?.id} controls={false} gentle />
      <Link href={href} className={buttonClass({ variant: "white", className: "absolute end-4 top-3.5 min-h-tap shadow-float xl:bottom-4 xl:end-auto xl:start-4 xl:top-auto xl:min-h-13" })}>
        <AppIcons.map className="h-5 w-5" /> افتح الخريطة
      </Link>
    </div>
  );
}
