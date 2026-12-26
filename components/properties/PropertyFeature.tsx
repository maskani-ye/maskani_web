"use client";

import Link from "@/components/nav/MarketLink";
import * as AppIcons from "@/lib/core/themes/app_icons";
import { titleAndPlace } from "@/lib/propertyTitle";
import { PropertyMedia, propertySpecs, PriceLine, Specs, type PropertyCardData } from "./PropertyCard";

/** عقار واحد بعرض نصف الصفحة: صورته كبيرة وسعره تحتها. */
export function PropertyFeature({ property, tag }: { property: PropertyCardData; tag: string }) {
  return (
    <Link href={`/properties/${property.id}`} className="group flex flex-col overflow-hidden rounded-2xl border border-divider bg-surface md:rounded-3xl">
      <span className="relative block min-h-80 flex-1 overflow-hidden">
        <PropertyMedia property={property} sizes="(max-width: 760px) 92vw, 650px" />
        <span className="absolute start-4.5 top-4.5 inline-flex h-8.5 items-center rounded-full bg-surface px-3.5 text-caption font-semibold text-primary">{tag}</span>
      </span>
      <span className="flex items-center justify-between gap-4 px-6.5 py-5.5">
        <span className="min-w-0">
          <PriceLine property={property} className="text-figure font-bold" />
          <span className="line-clamp-1 text-label font-bold text-textPrimary">{titleAndPlace(property).title}</span>
          <Specs list={propertySpecs(property)} className="text-body" />
        </span>
        <span className="inline-flex h-13 w-13 shrink-0 items-center justify-center rounded-full bg-gold text-onGold transition-colors group-hover:bg-goldLight"><AppIcons.arrowLeft className="h-6 w-6" /></span>
      </span>
    </Link>
  );
}
