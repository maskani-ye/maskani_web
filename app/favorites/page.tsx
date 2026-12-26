"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { PhotoHalf } from "@/components/cards/PhotoCta";
import { Grid, PageShell, Section } from "@/components/layout/PageShell";
import { LiveMap, useCenterOf } from "@/components/map";
import { STREET_ZOOM } from "@/components/map/constants";
import { spread } from "@/components/map/spread";
import { PropertyCard, PropertyCardSkeleton } from "@/components/properties/PropertyCard";
import { Pagination } from "@/components/ui/Pagination";
import { api, getErrorMessage } from "@/lib/api";
import { useRequireUser } from "@/lib/hooks/useRequireUser";
import { useWide } from "@/lib/hooks/useWide";
import type { PaginatedResponse, Property } from "@/types";

interface FavoriteItem { id: number; property: number; property_details: Property | null }

const LIMIT = 20;

export default function FavoritesPage() {
  const user = useRequireUser();
  const wide = useWide();
  const [list, setList] = useState<Property[] | null>(null);
  const [total, setTotal] = useState(0);
  const [offset, setOffset] = useState(0);

  const load = useCallback(async (at: number) => {
    setList(null);
    try {
      const { data } = await api.get<PaginatedResponse<FavoriteItem>>("/social/favorites/", { params: { offset: at, limit: LIMIT } });
      setList(data.results.flatMap((f) => f.property_details ?? []));
      setTotal(data.count);
      setOffset(at);
    } catch (err) {
      setList([]);
      toast.error(getErrorMessage(err));
    }
  }, []);

  useEffect(() => { if (user) load(0); }, [user, load]);

  const remove = async (id: number) => {
    try {
      await api.post(`/social/favorites/${id}/toggle/`);
      setList((l) => l?.filter((p) => p.id !== id) ?? null);
      setTotal((t) => t - 1);
      toast.success("تم الحذف من المفضلة");
    } catch (err) { toast.error(getErrorMessage(err)); }
  };

  // الخريطة على مدينة أكثر المفضلة، ومعها ما له إحداثيات في غيرها.
  const main = useMemo(() => {
    const by = new Map<number, Property[]>();
    list?.forEach((p) => by.set(p.city, [...(by.get(p.city) ?? []), p]));
    return [...by.values()].sort((a, b) => b.length - a.length)[0]?.[0];
  }, [list]);
  const center = useCenterOf(main?.city, main?.city_name);
  const map = useMemo(() => {
    if (!list || !main) return null;
    const placed = spread(list.filter((p) => p.city === main.city || (p.latitude && p.longitude)), center, wide ? "city" : "narrow");
    const known = list.filter((p) => p.latitude && p.longitude).map((p): [number, number] => [Number(p.latitude), Number(p.longitude)]);
    return { ...placed, fit: known.length > 1 ? known : undefined };
  }, [list, main, center, wide]);

  return (
    <PageShell title="ما أعجبك حتى الآن" lead="نخبرك إذا انخفض سعر أيّ منها.">
      {!list && <Grid cols={4}>{[0, 1, 2, 3].map((i) => <PropertyCardSkeleton key={i} photo="tall" />)}</Grid>}
      {list?.length === 0 && (
        <PhotoHalf dark photo="living" title="لا شيء في مفضلتك بعد" text="اضغط القلب على أي عقار يعجبك، وتجده هنا كلما عدت." cta="تصفّح العقارات" href="/properties" />
      )}
      {!!list?.length && (
        <Grid cols={4}>{list.map((p) => <PropertyCard key={p.id} property={p} photo="tall" favorited onToggleFavorite={remove} />)}</Grid>
      )}
      <Pagination offset={offset} limit={LIMIT} total={total} onChange={load} />
      {map && map.points.length > 0 && (
        <Section title="مفضلتك على الخريطة" href="/properties" linkLabel="افتح الخريطة">
          <div className="relative h-panorama overflow-hidden rounded-3xl bg-mapLand">
            <LiveMap center={center} zoom={STREET_ZOOM} points={map.points} fit={map.fit} controls={false} gentle />
            {map.approximate && <span className="pointer-events-none absolute bottom-4 start-4 rounded-full bg-surface px-4 py-2 text-caption font-semibold text-textPrimary shadow-e2">المواقع تقريبية</span>}
          </div>
        </Section>
      )}
    </PageShell>
  );
}
