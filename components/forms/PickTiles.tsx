"use client";

import { useEffect, useMemo, useState, type ComponentProps } from "react";
import { PanelTitle } from "@/components/layout/PageShell";
import { Tiles, type ChoiceOption } from "@/components/ui/Choice";
import { api } from "@/lib/api";
import { endpoints as ep } from "@/lib/endpoints";
import * as AppIcons from "@/lib/core/themes/app_icons";
import { getServiceIcon } from "@/lib/serviceIcons";
import type { PropertyTypeItem, ServiceCategoryItem } from "@/types";

type Option = ChoiceOption<string>;

/** سؤال النموذج الأوّل: الأكثر طلبًا في صفّ، والبقية بزرّ بجانب العنوان. */
export function PickTiles({ title, options, first, more, value, onChange, cols, small, pairs }: {
  title: string; options: Option[]; /** كم يظهر أوّلًا */ first: number; more: string; value: string; onChange: (v: string) => void; cols: ComponentProps<typeof Tiles>["cols"]; small?: boolean; pairs?: boolean;
}) {
  const [all, setAll] = useState(false);
  const open = all || options.findIndex((o) => o.value === value) >= first;
  return (
    <>
      <div className="flex items-start justify-between gap-3">
        <PanelTitle>{title}</PanelTitle>
        {options.length > first && !open && <button type="button" onClick={() => setAll(true)} className="-my-1.5 min-h-tap shrink-0 text-body font-semibold text-primary hover:underline">{more}</button>}
      </div>
      <Tiles label={title} className="mt-4" tall="lg" cols={cols} small={small} pairs={pairs} options={open ? options : options.slice(0, first)} value={value} onChange={onChange} />
    </>
  );
}

const rows = <T,>(d: T[] | { results?: T[] }) => (Array.isArray(d) ? d : d.results ?? []);

const TYPE_ICON: Record<string, ChoiceOption<string>["Icon"]> = { apartment: AppIcons.buildings2, house: AppIcons.home2, land: AppIcons.mapPoint, shop: AppIcons.shop, office: AppIcons.case, warehouse: AppIcons.garage };
const TYPES = Object.keys(TYPE_ICON);
const at = (list: string[], v: string) => list.indexOf(v) + 1 || list.length + 1;

/** أنواع العقارات كما تديرها اللوحة، وأكثرها طلبًا أوّلًا. */
export function usePropertyTypes() {
  const [types, setTypes] = useState<PropertyTypeItem[]>([]);
  useEffect(() => { api.get(ep.propertyTypes, { params: { limit: 100 } }).then((r) => setTypes(rows<PropertyTypeItem>(r.data))).catch(() => {}); }, []);
  return useMemo(() => [...types].sort((a, b) => at(TYPES, a.slug) - at(TYPES, b.slug)), [types]);
}
export const typeIcon = (t: PropertyTypeItem) => TYPE_ICON[t.slug] ?? getServiceIcon(t.icon);
export const FIRST_TYPES = TYPES.length;

const CATEGORIES = ["مقاول", "مهندس معماري", "كهربائي", "سباك", "فني تكييف", "دهان", "شركة تنظيف", "صيانة عامة"];
/** تخصصات الخدمة كما تديرها اللوحة، وأكثرها طلبًا أوّلًا. */
export function useServiceCategories() {
  const [items, setItems] = useState<ServiceCategoryItem[]>([]);
  useEffect(() => { api.get(ep.serviceCategories).then((r) => setItems(rows<ServiceCategoryItem>(r.data))).catch(() => {}); }, []);
  return useMemo(() => [...items].sort((a, b) => at(CATEGORIES, a.name_ar) - at(CATEGORIES, b.name_ar)), [items]);
}
export const FIRST_CATEGORIES = CATEGORIES.length;
