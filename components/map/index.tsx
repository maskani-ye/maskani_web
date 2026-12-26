"use client";
// الواجهة الوحيدة للخرائط: الصفحات تستورد من هنا، والمكتبة تُحمَّل في المتصفّح وحده.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { api } from "@/lib/api";
import type { LiveMapProps } from "./LiveMap";
import { useCity } from "@/context/CityContext";
import { spread, type Placeable, type SpreadShape } from "./spread";
import { cityCoords, STREET_ZOOM, YEMEN_CENTER, type MapProperty, type MapResponse } from "./constants";

export const LiveMap = dynamic(() => import("./LiveMap"), {
  ssr: false,
  loading: () => <div aria-hidden className="absolute inset-0 animate-pulse bg-mapLand" />,
});

/**
 * خريطة التصفّح: تجلب ما يقع داخل إطارها كلّما توقّفت الحركة، بفلاتر الصفحة.
 * مُعرّف الطلب يمنع استجابةً قديمة من الكتابة فوق الأحدث.
 */
export function BrowseMap({ filters, listings, shape, ...map }: Omit<LiveMapProps, "points" | "onBounds"> & {
  filters?: Record<string, string>;
  /** نتائج الصفحة: ما بلا إحداثيات منها يظهر داخل المدينة تقريباً */
  listings?: Placeable[];
  shape?: SpreadShape;
}) {
  const [points, setPoints] = useState<MapProperty[]>([]);
  const [truncated, setTruncated] = useState(false);
  const request = useRef(0);
  const bbox = useRef("");
  const key = JSON.stringify(filters ?? {});

  const load = useCallback(async (box: string) => {
    bbox.current = box;
    const mine = ++request.current;
    const params: Record<string, string> = { bbox: box };
    Object.entries(JSON.parse(key) as Record<string, string>).forEach(([k, v]) => { if (v) params[k] = v; });
    try {
      const { data } = await api.get<MapResponse>("/properties/map/", { params });
      if (mine !== request.current) return;
      setPoints(data.results ?? []);
      setTruncated(!!data.truncated);
    } catch {
      if (mine === request.current) setPoints([]);
    }
  }, [key]);

  // تبدّلت الفلاتر والخريطة ساكنة: أعد الجلب للإطار نفسه.
  useEffect(() => { if (bbox.current) load(bbox.current); }, [load]);

  const placed = useMemo(() => spread((listings ?? []).filter((l) => !points.some((p) => p.id === l.id)), map.center, shape), [listings, points, map.center, shape]);
  const all = useMemo(() => [...points, ...placed.points], [points, placed]);

  return (
    <>
      <LiveMap {...map} points={all} onBounds={load} />
      {(truncated || placed.approximate) && (
        <span className="map-note pointer-events-none absolute bottom-4 start-4 rounded-full bg-surface px-4 py-2 text-caption font-semibold text-textPrimary shadow-e2">
          {truncated ? "قرّب الخريطة لترى البقية" : "المواقع تقريبية"}
        </span>
      )}
    </>
  );
}

/** مركز مدينة بمعرّفها كما سجّله الخادم، ثم باسمها، ثم العاصمة. */
export function useCenterOf(cityId?: number | string | null, name?: string | null): [number, number] {
  const { cities } = useCity();
  const city = cities.find((c) => String(c.id) === String(cityId));
  const lat = Number(city?.latitude), lng = Number(city?.longitude);
  return useMemo(
    () => (lat && lng ? [lat, lng] : cityCoords(city?.name_ar ?? name, city?.name_en) ?? YEMEN_CENTER),
    [lat, lng, city, name],
  );
}

type Placed = Placeable & { city?: unknown; city_name?: string | null };
/**
 * عقارات من مدن شتّى على خريطة واحدة: كلّ عقار في موضعه، ومن لم يسجّل صاحبه
 * موقعه يوضع حول مركز مدينته لا مدينة الزائر.
 */
export function usePlaces(list: Placed[], fallback: [number, number]) {
  const { cities } = useCity();
  return useMemo(() => {
    const groups = new Map<string, Placed[]>();
    list.forEach((p) => { const k = p.city_name ?? ""; groups.set(k, [...(groups.get(k) ?? []), p]); });
    const placed = [...groups].map(([name, items]) => {
      const c = cities.find((x) => x.name_ar === name);
      const at: [number, number] = Number(c?.latitude) && Number(c?.longitude) ? [Number(c?.latitude), Number(c?.longitude)] : cityCoords(name) ?? fallback;
      return { at, ...spread(items, at) };
    });
    const points = placed.flatMap((g) => g.points);
    return { points, approximate: placed.some((g) => g.approximate), center: placed[0]?.at ?? fallback, fit: points.length > 1 ? points.map((p) => [p.latitude, p.longitude] as [number, number]) : undefined };
  }, [list, cities, fallback]);
}

/** مركز المدينة المختارة، أو أولى مدن السوق. */
export function useCityCenter(): [number, number] {
  const { cityId, cities } = useCity();
  return useCenterOf(cityId || cities[0]?.id);
}

/** خريطة المدينة المختارة خلف لوحة أو رسالة: مشهد لا أداة. */
export function CityMap(map: Omit<LiveMapProps, "center" | "zoom">) {
  return <LiveMap center={useCityCenter()} zoom={STREET_ZOOM} gentle controls={false} {...map} />;
}
