"use client";

import Link from "next/link";
import { cn, formatNumber, formatPriceShort, propertyTypeName, CURRENCY_SYMBOLS } from "@/lib/utils";
import { type PropertyCardData } from "./PropertyCard";
import { titleAndPlace } from "@/lib/propertyTitle";

const ROWS = 3;

/** «4 غرف، فندق الفخامة»: ما يفرّق العقار عن غيره في سطر. */
function short(p: PropertyCardData): string {
  const place = titleAndPlace(p).place.split("،")[0].replace(/^(خلف|بجوار|جوار|قرب|أمام)\s+/, "");
  const size = p.rooms ? `${formatNumber(p.rooms)} غرف` : Number(p.area) ? `${formatNumber(Number(p.area))} م²` : propertyTypeName(p.property_type).split(" أو ")[0];
  return place && place !== p.city_name ? `${size}، ${place}` : size;
}

/** عقارات تصلح للمقارنة: النوع والعرض والعملة نفسها، ولها سعر. */
export function comparable(p: PropertyCardData, list: PropertyCardData[]): PropertyCardData[] {
  const type = propertyTypeName(p.property_type);
  return list.filter((x) => x.id !== p.id && Number(x.price) > 0 && x.offer_type === p.offer_type && x.currency === p.currency && propertyTypeName(x.property_type) === type)
    .sort((a, b) => Number(b.price) - Number(a.price))
    .filter((x, i, all) => all.findIndex((y) => short(y) === short(x) && y.price === x.price) === i)
    .slice(0, ROWS - 1);
}

/** السعر أمام أسعار عقارات مثله في المدينة: أعمدة بطولها الفعليّ. */
export function PriceCompare({ property, others }: { property: PropertyCardData; others: PropertyCardData[] }) {
  const type = propertyTypeName(property.property_type).split(" أو ")[0];
  const top = Math.max(...[property, ...others].map((x) => Number(x.price)));
  const unit = CURRENCY_SYMBOLS[(property.currency ?? "").toUpperCase()] ?? property.currency;
  const price = (v: number) => (v >= 10_000_000 ? formatPriceShort(v) : formatNumber(v));
  const rows = [{ p: property, label: `${/ة$|^أرض/.test(type) ? "هذه" : "هذا"} ال${type}، ${short(property).split("،")[0]}` }, ...others.map((p) => ({ p, label: short(p) }))];
  return (
    <div className="mt-5 flex flex-col gap-5">
      {rows.map(({ p, label }, i) => {
        const row = (
          <>
            <span className="mb-1.5 flex items-center justify-between gap-3 text-body text-textPrimary">
              <span className="line-clamp-1 font-semibold">{label}</span>
              <span className="shrink-0 font-bold">{price(Number(p.price))} <span className="text-caption font-medium">{unit}</span></span>
            </span>
            <progress max={top} value={Number(p.price)} className={cn("bar", i === 0 && "bar-gold")} />
          </>
        );
        return i === 0 ? <div key={p.id}>{row}</div> : <Link key={p.id} href={`/properties/${p.id}`} className="block hover:opacity-80">{row}</Link>;
      })}
    </div>
  );
}
