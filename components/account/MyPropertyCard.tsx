"use client";

import { useState } from "react";
import { toast } from "sonner";
import Link from "@/components/nav/MarketLink";
import { PriceLine, PropertyMedia } from "@/components/properties/PropertyCard";
import { buttonClass } from "@/components/ui/buttonClass";
import { Tag } from "@/components/ui/Tag";
import { api, getErrorMessage } from "@/lib/api";
import { endpoints as ep } from "@/lib/endpoints";
import { titleAndPlace } from "@/lib/propertyTitle";
import { cn, countText, propertyTypeName } from "@/lib/utils";
import type { Property } from "@/types";

export interface Performance { views_total: number; contacts: number }

const ACTION = "min-h-11.5 flex-1 px-2.5";

/** عقار من عقاراتي: حاله، وكم شاهده، وما يُفعل به. */
export function MyPropertyCard({ property, performance, onChange }: { property: Property; performance?: Performance; onChange: () => void }) {
  const [busy, setBusy] = useState(false);
  const { title, place } = titleAndPlace(property);
  const closed = property.status === "sold_rented";
  const over = !closed && !!property.expires_at && new Date(property.expires_at).getTime() < Date.now();
  const state = closed ? "بيع أو أُجّر" : over ? "انتهى عرضه" : property.status === "reserved" ? "محجوز" : "معروض";

  const confirm = async () => {
    setBusy(true);
    try {
      await api.post(ep.confirmPropertyAvailability(property.id));
      toast.success("عاد عقارك للظهور");
      onChange();
    } catch (err) { toast.error(getErrorMessage(err)); }
    finally { setBusy(false); }
  };

  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-divider bg-surface md:rounded-3xl">
      <div className="relative h-52.5 bg-divider">
        <PropertyMedia property={property} sizes="(max-width: 640px) 92vw, 330px" />
        <Tag tone={over ? "gold" : "surface"} className="absolute start-3.5 top-3.5 h-8 text-caption text-textPrimary">{state}</Tag>
      </div>
      <div className="flex flex-1 flex-col justify-between gap-3.5 px-4.5 pb-4.5 pt-4">
        <div>
          <PriceLine property={property} />
          <h3 className="line-clamp-1 text-body font-semibold text-textPrimary">{title}</h3>
          <p className="line-clamp-1 text-caption text-textSecondary">{place || propertyTypeName(property.property_type)}</p>
          {!!performance?.views_total && (
            <p className="text-caption text-textSecondary">
              {countText(performance.views_total, ["مشاهدة واحدة", "مشاهدتان", "مشاهدات", "مشاهدة"])}
              {performance.contacts > 0 && <span className="font-semibold text-primary">، {countText(performance.contacts, ["شخص حاول التواصل", "شخصان حاولا التواصل", "أشخاص حاولوا التواصل", "شخصًا حاولوا التواصل"])}</span>}
            </p>
          )}
        </div>
        <div className="flex gap-2">
          <Link href={`/properties/${property.id}/edit`} className={buttonClass({ variant: "soft", className: ACTION })}>تعديل</Link>
          {over
            ? <button type="button" disabled={busy} onClick={confirm} className={buttonClass({ variant: "gold", className: cn(ACTION, "whitespace-nowrap") })}>ما زال متاحًا</button>
            : <Link href={`/properties/${property.id}`} className={buttonClass({ variant: "soft", className: ACTION })}>عرض</Link>}
        </div>
      </div>
    </article>
  );
}
