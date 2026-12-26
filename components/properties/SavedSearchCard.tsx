"use client";

import { useMemo } from "react";
import Link from "@/components/nav/MarketLink";
import { LiveMap, useCenterOf } from "@/components/map";
import { STREET_ZOOM } from "@/components/map/constants";
import { spread, type Placeable } from "@/components/map/spread";
import { Switch } from "@/components/ui/Switch";
import * as AppIcons from "@/lib/core/themes/app_icons";
import { useInView } from "@/lib/hooks/useInView";
import type { Noun } from "@/lib/savedSearch";
import { countText } from "@/lib/utils";

/** بحث محفوظ: ما يطابقه الآن على الخريطة، وعدده، وتنبيهاته. */
export function SavedSearchCard({ title, detail, href, count, noun, matches, cityId, notify, onNotify, onRemove }: {
  title: string; detail: string; href: string;
  /** null ريثما يُعرف العدد */
  count: number | null;
  noun: Noun;
  matches: Placeable[]; cityId?: number | string;
  notify: boolean; onNotify: (on: boolean) => void; onRemove: () => void;
}) {
  const { ref, inView } = useInView<HTMLElement>();
  const center = useCenterOf(cityId);
  const points = useMemo(() => spread(matches.slice(0, 2), center, "narrow").points, [matches, center]);
  return (
    <article ref={ref} className="relative flex flex-col rounded-2xl border border-divider bg-surface p-3 md:rounded-3xl">
      <Link href={href} aria-label={`اعرض نتائج ${title}`} className="relative block min-h-65 flex-1 overflow-hidden rounded-panel bg-mapLand">
        {inView && <span aria-hidden className="pointer-events-none absolute inset-0 block"><LiveMap center={center} zoom={STREET_ZOOM - 0.5} points={points} activeId={points[0]?.id} controls={false} /></span>}
        {count !== null && (
          <span className="absolute bottom-3.5 start-3.5 inline-flex h-9 items-center rounded-full bg-primary px-4 text-body font-semibold text-onPrimary">
            {count ? countText(count, noun) : "لا نتائج بعد"}
          </span>
        )}
      </Link>
      <button type="button" onClick={onRemove} aria-label={`احذف ${title}`} className="absolute end-6 top-6 inline-flex h-11 w-11 items-center justify-center rounded-full bg-surface/85 text-textPrimary backdrop-blur-xl hover:text-danger">
        <AppIcons.trashBinTrash className="h-5 w-5" />
      </button>
      <div className="flex items-center justify-between gap-3 px-3 pb-2 pt-4">
        <div className="min-w-0">
          <h2 className="text-h3 text-textPrimary">{title}</h2>
          <p className="text-caption text-textSecondary">{detail}</p>
        </div>
        <Switch label={`تنبيهات ${title}`} checked={notify} onChange={onNotify} />
      </div>
    </article>
  );
}
