"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/api";
import { endpoints } from "@/lib/endpoints";
import { countText, formatPrice } from "@/lib/utils";
import { Panel, PanelTitle } from "@/components/layout/PageShell";
import * as AppIcons from "@/lib/core/themes/app_icons";

interface MatchingRequest {
  id: number;
  title?: string;
  city_name?: string;
  neighborhood?: string;
  budget_min?: string | null;
  budget_max?: string | null;
  currency?: string;
  rooms_needed?: number | null;
  match_reason?: string;
}

/** «باحثون عن عقار مثل عقارك» — الاتجاه المعاكس للمطابقة.
 *
 *  يظهر لصاحب العقار وحده: المالك لا يتصفّح الطلبات، فنعرض عليه من يبحث عمّا
 *  ينشره. صامت تماماً إن لم توجد مطابقات — لا يشغل مساحة بلا فائدة. */
export function MatchingRequests({ propertyId }: { propertyId: number }) {
  const [matches, setMatches] = useState<MatchingRequest[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    api
      .get<{ matches: MatchingRequest[] }>(endpoints.propertyMatchingRequests(propertyId))
      .then((r) => { if (alive) setMatches(r.data.matches ?? []); })
      .catch(() => { if (alive) setMatches([]); })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, [propertyId]);

  if (loading || matches.length === 0) return null;

  const budget = (m: MatchingRequest) =>
    m.budget_min && m.budget_max
      ? `من ${formatPrice(m.budget_min, m.currency)} إلى ${formatPrice(m.budget_max, m.currency)}`
      : m.budget_max
        ? `حتى ${formatPrice(m.budget_max, m.currency)}`
        : m.budget_min
          ? `من ${formatPrice(m.budget_min, m.currency)}`
          : "ميزانية مفتوحة";

  return (
    <Panel>
      <PanelTitle note="راسلهم مباشرة، فهم يبحثون عمّا نشرته.">{countText(matches.length, ["باحث واحد يناسبه عقارك", "باحثان يناسبهما عقارك", "باحثين يناسبهم عقارك", "باحثًا يناسبهم عقارك"])}</PanelTitle>
      <ul className="mt-4 divide-y divide-divider">
        {matches.map((m) => (
          <li key={m.id}>
            <Link href={`/requests/${m.id}`} className="flex min-h-15 items-center justify-between gap-3 py-2.5 hover:text-primary">
              <span className="min-w-0">
                <span className="block truncate text-label text-textPrimary">{m.title || "طلب عقاري"}</span>
                <span className="block truncate text-caption text-textSecondary">{[m.city_name, m.neighborhood, budget(m)].filter(Boolean).join("، ")}</span>
              </span>
              <AppIcons.altArrowLeft className="h-4.5 w-4.5 shrink-0 text-textHint" />
            </Link>
          </li>
        ))}
      </ul>
    </Panel>
  );
}
