"use client";
// الواجهة الوحيدة للخرائط: الصفحات تستورد من هنا، والمكتبة تُحمَّل في المتصفّح وحده.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { api } from "@/lib/api";
import type { LiveMapProps } from "./LiveMap";
import { useCity } from "@/context/CityContext";
import { spread, type Placeable } from "./spread";
import { cityCoords, STREET_ZOOM, YEMEN_CENTER, type MapProperty, type MapResponse } from "./constants";

export const LiveMap = dynamic(() => import("./LiveMap"), {
  ssr: false,
  loading: () => <div aria-hidden className="absolute inset-0 animate-pulse bg-mapLand" />,
});

/**
 * خريطة التصفّح: تجلب ما يقع داخل إطارها كلّما توقّفت الحركة، بفلاتر الصفحة.
 * مُعرّف الطلب يمنع استجابةً قديمة من الكتابة فوق الأحدث.
 */
export function BrowseMap({ filters, listings, narrow, ...map }: Omit<LiveMapProps, "points" | "onBounds"> & {
  filters?: Record<string, string>;
  /** نتائج الصفحة: ما بلا إحداثيات منها يظهر داخل المدينة تقريباً */
  listings?: Placeable[];
  narrow?: boolean;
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

  const placed = useMemo(() => spread((listings ?? []).filter((l) => !points.some((p) => p.id === l.id)), map.center, narrow), [listings, points, map.center, narrow]);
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

/** مركز المدينة المختارة كما سجّلها الخادم. */
export function useCityCenter(): [number, number] {
  const { cityId, cities } = useCity();
  const city = cities.find((c) => String(c.id) === cityId) ?? cities[0];
  return useMemo(() => {
    const lat = Number(city?.latitude);
    const lng = Number(city?.longitude);
    if (lat && lng) return [lat, lng];
    return cityCoords(city?.name_ar, city?.name_en) ?? YEMEN_CENTER;
  }, [city]);
}

/** خريطة المدينة المختارة خلف لوحة أو رسالة: مشهد لا أداة. */
export function CityMap(map: Omit<LiveMapProps, "center" | "zoom">) {
  return <LiveMap center={useCityCenter()} zoom={STREET_ZOOM} gentle controls={false} {...map} />;
}
