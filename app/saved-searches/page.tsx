"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { AddTile } from "@/components/cards/AddTile";
import { PhotoHalf } from "@/components/cards/PhotoCta";
import { Grid, PageShell, Section } from "@/components/layout/PageShell";
import { cityCoords, YEMEN_CENTER } from "@/components/map/constants";
import { PropertyCard, PropertyCardSkeleton } from "@/components/properties/PropertyCard";
import { SavedSearchCard } from "@/components/properties/SavedSearchCard";
import { useCity } from "@/context/CityContext";
import { api, getErrorMessage } from "@/lib/api";
import { endpoints as ep } from "@/lib/endpoints";
import { useRequireUser } from "@/lib/hooks/useRequireUser";
import { describeSearch, searchNoun, type SavedSearch } from "@/lib/savedSearch";
import { cn } from "@/lib/utils";
import type { PaginatedResponse, Property } from "@/types";

interface Matches { count: number; results: Property[] }

const ROW = 4;

/** «بحث جديد» تملأ ما بقي من الصفّ: ثلاثة أعمدة، ثم عمودان. */
const REST = ["xl:col-span-3", "xl:col-span-2", ""];

export default function SavedSearchesPage() {
  const user = useRequireUser();
  const { cities } = useCity();
  const [items, setItems] = useState<SavedSearch[] | null>(null);
  const [types, setTypes] = useState<{ id: number; name_ar: string; slug: string }[]>([]);
  const [matches, setMatches] = useState<Record<number, Matches>>({});

  useEffect(() => {
    if (!user) return;
    let live = true;
    api.get(ep.propertyTypes).then((r) => { if (live) setTypes(r.data); }).catch(() => { /* العنوان يقول «عقارات» */ });
    (async () => {
      try {
        const { data } = await api.get<PaginatedResponse<SavedSearch> | SavedSearch[]>(ep.savedSearches);
        const list = Array.isArray(data) ? data : data.results ?? [];
        if (!live) return;
        setItems(list);
        await Promise.all(list.map(async (s) => {
          const r = await api.get<Matches>("/properties/", { params: { ...s.filters, limit: ROW, offset: 0 } }).catch(() => null);
          if (live && r) setMatches((m) => ({ ...m, [s.id]: r.data }));
        }));
      } catch (err) {
        if (live) { setItems([]); toast.error(getErrorMessage(err)); }
      }
    })();
    return () => { live = false; };
  }, [user]);

  const setNotify = async (s: SavedSearch, notify: boolean) => {
    const put = (on: boolean) => setItems((list) => list?.map((x) => (x.id === s.id ? { ...x, notify: on } : x)) ?? null);
    put(notify);
    try {
      await api.patch(ep.savedSearch(s.id), { notify });
    } catch (err) {
      put(!notify);
      toast.error(getErrorMessage(err));
    }
  };

  const remove = async (s: SavedSearch) => {
    const before = items;
    setItems((list) => list?.filter((x) => x.id !== s.id) ?? null);
    try {
      await api.delete(ep.savedSearch(s.id));
      toast.success("تم حذف البحث");
    } catch (err) {
      setItems(before);
      toast.error(getErrorMessage(err));
    }
  };

  const now = [...new Map((items ?? []).flatMap((s) => matches[s.id]?.results ?? []).map((p) => [p.id, p])).values()].slice(0, ROW);

  return (
    <PageShell title="أبحاثك المحفوظة" lead="نرسل لك إشعارًا حين يُنشر عقار يطابق بحثك.">
      {!items && <Grid cols={3}>{[0, 1, 2].map((i) => <div key={i} aria-hidden className="h-90 animate-pulse rounded-3xl bg-divider" />)}</Grid>}
      {items?.length === 0 && (
        <PhotoHalf dark photo="living" title="لا أبحاث محفوظة بعد" text="اضبط فلاترك في صفحة العقارات واحفظها مرة، ونتابعها نحن عنك." cta="ابدأ البحث" href="/properties" />
      )}
      {!!items?.length && (
        <Grid cols={3}>
          {items.map((s) => {
            const found = matches[s.id];
            const city = cities.find((c) => String(c.id) === String(s.filters.city));
            const lat = Number(city?.latitude), lng = Number(city?.longitude);
            const query = new URLSearchParams(Object.entries(s.filters).filter(([, v]) => `${v ?? ""}` !== "").map(([k, v]) => [k, `${v}`]));
            return (
              <SavedSearchCard
                key={s.id}
                {...describeSearch(s, types, city?.name_ar ?? (s.filters.city ? found?.results[0]?.city_name : undefined))}
                href={`/properties?${query}`}
                count={found?.count ?? null}
                noun={searchNoun(s, types)}
                matches={found?.results ?? []}
                center={lat && lng ? [lat, lng] : cityCoords(city?.name_ar) ?? YEMEN_CENTER}
                notify={s.notify}
                onNotify={(on) => setNotify(s, on)}
                onRemove={() => remove(s)}
              />
            );
          })}
          <AddTile title="بحث جديد" text="اضبطه مرة، ونتابعه نحن عنك." cta="ابدأ البحث" href="/properties" className={cn(REST[items.length % 3], items.length % 2 === 0 && items.length !== 2 && "md:max-xl:col-span-2")} />
        </Grid>
      )}
      {!!items?.length && (now.length > 0 || Object.keys(matches).length < items.length) && (
        <Section title="يطابق أبحاثك الآن" href="/properties" linkLabel="كل العقارات">
          <Grid cols={4}>
            {now.length ? now.map((p) => <PropertyCard key={p.id} property={p} />) : [0, 1, 2, 3].map((i) => <PropertyCardSkeleton key={i} />)}
          </Grid>
        </Section>
      )}
    </PageShell>
  );
}
