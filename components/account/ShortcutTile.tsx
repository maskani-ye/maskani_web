import type { ReactNode } from "react";
import Link from "@/components/nav/MarketLink";
import * as AppIcons from "@/lib/core/themes/app_icons";

/** بلاطة إلى ما يتابعه: صورته، واسمه وعدده فوقها. */
export function ShortcutTile({ title, note, href, photo, children }: { title: string; note: string; href: string; photo?: string; /** بدل الصورة: شبكة صور أو خريطة */ children?: ReactNode }) {
  return (
    <Link href={href} className="group relative block h-60 overflow-hidden rounded-3xl bg-divider">
      {children ?? <img src={photo} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />}
      <span className="absolute inset-x-2.5 bottom-2.5 flex items-center justify-between gap-2.5 rounded-tile bg-surface px-4 py-3">
        <span className="min-w-0">
          <b className="block text-label text-textPrimary">{title}</b>
          <span className="block truncate text-caption text-textSecondary">{note}</span>
        </span>
        <AppIcons.altArrowLeft aria-hidden className="h-4.5 w-4.5 shrink-0 text-primary" />
      </span>
    </Link>
  );
}

/** أربع صور في مربّع: مقتطف من قائمته. */
export function Mosaic({ photos }: { photos: string[] }) {
  return (
    <span className="absolute inset-0 grid grid-cols-2 gap-1">
      {photos.map((src, i) => <span key={i} className="relative overflow-hidden"><img src={src} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover" /></span>)}
    </span>
  );
}

/** رقعة من خريطة المدينة. */
export const MapPatch = () => <span className="absolute inset-0 overflow-hidden bg-mapLand"><img src="/map/city.webp" alt="" loading="lazy" className="absolute left-1/2 top-1/2 h-140 w-250 max-w-none -translate-x-1/2 -translate-y-1/2" /></span>;
