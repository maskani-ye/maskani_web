import { MapPin } from "@/components/cards/AddTile";
import { cn } from "@/lib/utils";

/** خريطة ليلية ثابتة ودبّوس مسكني. مقاسها ثابت فلا تتمدّد مع الشاشة. */
export function NightMap({ className, fade = false }: { className?: string; /** تدرّج من لون الهوية فوق نصفها العلويّ ليُقرأ العنوان */ fade?: boolean }) {
  return (
    <span aria-hidden className={cn("block overflow-hidden bg-mapNight", className)}>
      <img src="/map/night.webp" alt="" width={1400} height={800} loading="lazy" className={cn("absolute left-1/2 top-1/2 max-w-none -translate-x-1/2", fade ? "-translate-y-[40%]" : "-translate-y-1/2")} />
      {fade && <span className="absolute inset-0 bg-gradient-to-b from-primary from-30% to-transparent to-[78%]" />}
      <MapPin className={cn("absolute left-1/2 h-17.5 w-14 -translate-x-1/2 -translate-y-[94%] drop-shadow-pin transition-transform duration-300 group-hover:-translate-y-[108%]", fade ? "top-2/3" : "top-1/2")} />
    </span>
  );
}
