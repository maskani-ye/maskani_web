import Link from "@/components/nav/MarketLink";
import { NightMap } from "@/components/map/NightMap";
import { cn } from "@/lib/utils";

/** دبّوس مسكني: القوس داخل علامة الموقع. */
export function MapPin({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 56 70" aria-hidden className={className}>
      <path className="fill-gold" d="M28 2C13.600 2 2 13.400 2 27.600 2 46 28 68 28 68s26-22 26-40.400C54 13.400 42.400 2 28 2Z" />
      <path className="fill-primary" d="M18 38V27a10 10 0 0 1 20 0v11Z" />
    </svg>
  );
}

/** بلاطة الدعوة: تملأ آخر خانة في الشبكة بخريطة ليلية ودبّوس. رابط، أو فعل حين يُمرَّر `onClick`. */
export function AddTile({ title, text, cta, href, onClick, className }: { title: string; text: string; cta: string; href?: string; onClick?: () => void; className?: string }) {
  const shape = cn("group flex h-full w-full flex-col overflow-hidden rounded-2xl bg-primary text-start text-onPrimary", className);
  const inside = (
    <>
      <NightMap className="relative min-h-37.5 w-full flex-1" />
      <span className="block w-full px-5.5 pb-5.5 pt-5">
        <span className="block text-h3">{title}</span>
        <span className="mb-3.5 mt-1 block text-body text-onDark">{text}</span>
        <span className="flex min-h-13 items-center justify-center rounded-xl bg-gold text-body font-bold text-onGold transition-colors group-hover:bg-goldLight">{cta}</span>
      </span>
    </>
  );
  return href ? <Link href={href} className={shape}>{inside}</Link> : <button type="button" onClick={onClick} className={shape}>{inside}</button>;
}
