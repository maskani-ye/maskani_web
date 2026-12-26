"use client";

import { useMemo } from "react";
import { LiveMap, useCityCenter, usePlaces } from "@/components/map";
import { HOUSE_ZOOM } from "@/components/map/constants";
import Link from "@/components/nav/MarketLink";
import { PriceLine, PropertyMedia, propertySpecs, Specs } from "@/components/properties/PropertyCard";
import { Avatar } from "@/components/ui/Avatar";
import { buttonClass } from "@/components/ui/buttonClass";
import { titleAndPlace } from "@/lib/propertyTitle";
import { cn } from "@/lib/utils";
import type { Conversation, Property } from "@/types";

const CARD = "flex min-w-0 flex-col overflow-hidden rounded-2xl border border-divider bg-surface md:rounded-3xl";

function Home({ home, className }: { home: Property; className?: string }) {
  const { title, place } = titleAndPlace(home);
  const list = useMemo(() => [{ ...home, on: true }], [home]);
  const { points, center } = usePlaces(list, useCityCenter());
  const at: [number, number] = points[0] ? [points[0].latitude, points[0].longitude] : center;
  return (
    <aside aria-label="عقار المحادثة" className={cn(CARD, className)}>
      <Link href={`/properties/${home.id}`} aria-label={title} className="group relative block min-h-47.5 flex-1 overflow-hidden bg-divider"><PropertyMedia property={home} sizes="(max-width: 860px) 92vw, 330px" /></Link>
      <div className="px-5 pt-5">
        <PriceLine property={home} className="text-figure" />
        <h2 className="line-clamp-1 text-label text-textPrimary">{title}</h2>
        <p className="line-clamp-1 text-caption text-textSecondary">{place}</p>
        <Specs list={propertySpecs(home)} />
      </div>
      <div className="px-5 pb-5 pt-4">
        <div className="relative mb-3.5 h-37.5 overflow-hidden rounded-tile bg-mapLand"><LiveMap center={at} zoom={HOUSE_ZOOM} points={points} controls={false} gentle padding={{ top: 44 }} /></div>
        <Link href={`/properties/${home.id}`} className={buttonClass({ variant: "gold", fullWidth: true })}>افتح الإعلان</Link>
      </div>
    </aside>
  );
}

/** بجانب الرسائل: العقار الذي تدور حوله، أو صاحب المحادثة حين لا عقار. */
export function ListingAside({ conversation: c, className }: { conversation?: Conversation | null; className?: string }) {
  if (!c) return <aside aria-hidden className={cn(CARD, "animate-pulse", className)}><span className="min-h-47.5 flex-1 bg-divider" /><span className="m-5 h-45 rounded-tile bg-background" /></aside>;
  if (c.property_details) return <Home home={c.property_details} className={className} />;
  const { id, full_name, avatar } = c.other_participant;
  return (
    <aside aria-label="صاحب المحادثة" className={cn(CARD, "items-center justify-center gap-1 p-6 text-center", className)}>
      <Avatar src={avatar} name={full_name} className="mb-3 h-23 w-23" />
      <h2 className="text-h2 text-textPrimary">{full_name}</h2>
      <p className="text-body text-textSecondary">عقاراته وتقييماته في صفحته.</p>
      <Link href={`/users/${id}`} className={buttonClass({ variant: "gold", fullWidth: true, className: "mt-5" })}>افتح صفحته</Link>
    </aside>
  );
}
