import { cn, cssVars } from "@/lib/utils";

/** دبّوس سعر مرسوم فوق صورة خريطة، بشكل دبابيس الخريطة الحيّة. `x` و`y` بُعده عن وسط الصورة. */
export function PricePin({ children, x = 0, y = 0, active = false }: { children: string; x?: number; y?: number; active?: boolean }) {
  return (
    <span
      style={cssVars({ x: `${x}px`, y: `${y}px` })}
      className={cn(
        "absolute left-[calc(50%+var(--x))] top-[calc(50%+var(--y))] inline-flex -translate-x-1/2 -translate-y-full items-center whitespace-nowrap rounded-xl px-3.5 font-bold shadow-e3",
        "after:absolute after:-bottom-1 after:left-1/2 after:-z-10 after:-ms-1.5 after:h-3 after:w-3 after:-translate-x-1/2 after:rotate-45 after:bg-inherit",
        active ? "h-11.5 bg-primary text-label text-onPrimary" : "h-9 bg-surface text-caption font-bold text-textPrimary",
      )}
    >
      {children}
    </span>
  );
}
