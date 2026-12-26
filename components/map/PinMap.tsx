"use client";

import { useRef } from "react";
import { MapPin } from "@/components/cards/AddTile";
import { LiveMap, useCenterOf } from "@/components/map";
import { HOUSE_ZOOM } from "@/components/map/constants";
import { InlineInput } from "@/components/ui/InlineInput";
import * as AppIcons from "@/lib/core/themes/app_icons";
import { cn } from "@/lib/utils";

export type LatLng = { lat: number; lng: number };

/** اختيار الموقع: الدبّوس ثابت في الوسط والخريطة تتحرّك تحته، ووصف المكان عليها. */
export function PinMap({ cityId, cityName, initial, onPick, address, onAddress, className }: {
  cityId: string; cityName?: string | null; /** موقع محفوظ تُفتح الخريطة عليه */ initial?: LatLng | null; onPick: (at: LatLng) => void; address: string; onAddress: (v: string) => void; className?: string;
}) {
  const city = useCenterOf(cityId, cityName);
  // ما يختاره الزائر لا يعود إلى الخريطة موضعًا، وإلا قفزت تحت يده.
  const saved = useRef(initial && { at: [initial.lat, initial.lng] as [number, number], city: cityId }).current;
  return (
    <div className={cn("relative overflow-hidden rounded-panel bg-mapLand", className)}>
      <div className="absolute inset-0"><LiveMap gentle center={saved && saved.city === cityId ? saved.at : city} zoom={HOUSE_ZOOM} onSettle={(lat, lng) => onPick({ lat, lng })} /></div>
      <MapPin className="pointer-events-none absolute left-1/2 top-1/2 -mt-16.5 h-17.5 w-14 -translate-x-1/2 drop-shadow-xl" />
      <label className="absolute bottom-3.5 start-3.5 flex min-h-tap max-w-[calc(100%-5rem)] items-center gap-2 rounded-xl bg-surface px-5 text-body font-bold text-textPrimary shadow-e2">
        <AppIcons.mapPoint className="h-4.5 w-4.5 shrink-0" />
        <InlineInput aria-label="وصف المكان" placeholder="اكتب وصف المكان" value={address} onChange={(e) => onAddress(e.target.value)} />
        {address && cityName && <span className="-ms-2 shrink-0">{`، ${cityName}`}</span>}
      </label>
    </div>
  );
}
