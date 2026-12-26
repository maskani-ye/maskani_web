import type { MapPoint, MapProperty } from "./constants";

/** عقار من قائمة: قد يكون بلا إحداثيات. */
export type Placeable = Omit<MapProperty, "latitude" | "longitude" | "property_type"> & { property_type: unknown; latitude?: number | string | null; longitude?: number | string | null };

/** إزاحات حول مركز المدينة بالمتر: شرقاً ثم شمالاً. متباعدة فلا يغطّي دبّوسٌ آخر. */
const RING: [number, number][] = [[175, -60], [-350, 120], [540, 240], [440, -300], [-165, -340], [-630, -220], [-60, 420], [720, -40]];
const NARROW: [number, number][] = [[0, -120], [260, 95], [-380, 10]];

/**
 * عقار لم يسجّل صاحبه موقعه يظهر داخل مدينته بموضع تقريبيّ ثابت، والخريطة تقول
 * ذلك بوسم «المواقع تقريبية». ومن له إحداثيات يبقى في مكانه.
 */
export function spread(list: Placeable[], [lat, lng]: [number, number], narrow = false): { points: MapPoint[]; approximate: boolean } {
  const ring = narrow ? NARROW : RING;
  let free = 0;
  const points = list.flatMap((p) => {
    const la = Number(p.latitude);
    const ln = Number(p.longitude);
    if (la && ln) return [{ ...p, latitude: la, longitude: ln }];
    const at = ring[free++];
    if (!at) return [];
    return [{ ...p, latitude: lat + at[1] / 110540, longitude: lng + at[0] / (111320 * Math.cos((lat * Math.PI) / 180)) }];
  });
  return { points, approximate: free > 0 };
}
