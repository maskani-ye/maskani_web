import { cn } from "@/lib/utils";

/**
 * شارع حقيقيّ في إب بأربعة مقاييس، من بيانات OpenStreetMap وبثيم خريطتنا.
 * الصورة ثابتة بمقياس معلوم، فالمربع فوقها بالمتر نفسه الذي رُسمت به الشوارع.
 */
export type StreetZoom = 14 | 16 | 18 | 20 | 21;
const LATITUDE = 13.97;

export const STREET_NOTE = "© OpenStreetMap";

/** كم مترًا في البكسل الواحد عند هذا التقريب. */
export const metresPerPixel = (zoom: StreetZoom) => (156543.03392 * Math.cos((LATITUDE * Math.PI) / 180)) / 2 ** zoom;

/** تتوسّط الصورة حاويتها، والإزاحة من `className`. */
export function StreetImage({ zoom, alt = "", className }: { zoom: StreetZoom; alt?: string; className?: string }) {
  return (
    <img src={`/photos/street-${zoom}.webp`} alt={alt} loading="lazy"
      width={zoom === 21 ? 1400 : 1600} height={zoom === 21 ? 1700 : 900} className={cn("absolute left-1/2 top-1/2 max-w-none", className)} />
  );
}
