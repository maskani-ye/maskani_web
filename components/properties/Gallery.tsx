"use client";

import { useCallback, useEffect, useState } from "react";
import * as AppIcons from "@/lib/core/themes/app_icons";
import { Tag } from "@/components/ui/Tag";
import { cn } from "@/lib/utils";

const SHOWN = 5;
/** شبكة لكل عدد: لا خانة فارغة في أيّها. */
const LAYOUT: Record<number, string> = {
  1: "grid-cols-1 grid-rows-gallery-one",
  2: "grid-cols-2 grid-rows-gallery-one max-md:grid-rows-gallery-two",
  3: "grid-cols-2 grid-rows-gallery-sm md:grid-cols-[2fr_1fr] md:grid-rows-gallery [&>:first-child]:max-md:col-span-2 [&>:first-child]:md:row-span-2",
  4: "grid-cols-2 grid-rows-gallery-four md:grid-rows-gallery",
  5: "grid-cols-2 grid-rows-gallery-sm md:grid-cols-[2fr_1fr_1fr] md:grid-rows-gallery [&>:first-child]:max-md:col-span-2 [&>:first-child]:md:row-span-2",
};

/** صور العقار: خمس في لوحة واحدة، والنقر يفتحها كبيرة وتُقلَّب بالأسهم. */
export function Gallery({ images, title, sample = false }: { images: string[]; title: string; /** صور توضيحية لا صور العقار */ sample?: boolean }) {
  const [open, setOpen] = useState<number | null>(null);
  const step = useCallback((by: number) => setOpen((i) => (i === null ? i : (i + by + images.length) % images.length)), [images.length]);

  useEffect(() => {
    if (open === null) return;
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(null);
      if (e.key === "ArrowLeft") step(1);
      if (e.key === "ArrowRight") step(-1);
    };
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", key);
    return () => { document.body.style.overflow = ""; window.removeEventListener("keydown", key); };
  }, [open, step]);

  const shown = images.slice(0, SHOWN);
  const label = (i: number) => (sample ? `صورة توضيحية ${i + 1}` : `${title}، صورة ${i + 1}`);
  const round = "inline-flex h-13 w-13 items-center justify-center rounded-full bg-surface/15 text-surface backdrop-blur-xl hover:bg-surface/25";

  return (
    <div className="relative">
      <div className={cn("grid gap-2.5 overflow-hidden rounded-3xl", LAYOUT[shown.length])}>
        {shown.map((src, i) => (
          <button key={src} type="button" onClick={() => setOpen(i)} aria-label={`كبّر ${label(i)}`} className="group relative overflow-hidden bg-divider">
            <img src={src} alt={label(i)} loading={i ? "lazy" : "eager"} fetchPriority={i ? "auto" : "high"} className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
            {i === SHOWN - 1 && images.length > SHOWN && (
              <span className="absolute inset-0 flex items-center justify-center bg-primaryDark/55 text-h2 text-surface">+{images.length - SHOWN}</span>
            )}
          </button>
        ))}
      </div>
      {sample && <Tag className="pointer-events-none absolute bottom-4 start-4">{images.length > 1 ? "صور توضيحية" : "صورة توضيحية"}</Tag>}

      {open !== null && (
        <div role="dialog" aria-modal="true" aria-label={title} className="fixed inset-0 z-60 flex flex-col bg-primaryDark/95 p-4" onClick={() => setOpen(null)}>
          <div className="flex items-center justify-between text-body font-semibold text-surface">
            <span>{`${open + 1} من ${images.length}`}{sample && "، صورة توضيحية"}</span>
            <button type="button" autoFocus aria-label="إغلاق" className={round} onClick={() => setOpen(null)}><AppIcons.closeCircle className="h-6 w-6" /></button>
          </div>
          <div className="flex min-h-0 flex-1 items-center justify-center gap-4 py-4" onClick={(e) => e.stopPropagation()}>
            {images.length > 1 && <button type="button" aria-label="السابقة" className={round} onClick={() => step(-1)}><AppIcons.altArrowRight className="h-6 w-6" /></button>}
            <img src={images[open]} alt={label(open)} className="max-h-full min-w-0 max-w-full flex-1 rounded-2xl object-contain" />
            {images.length > 1 && <button type="button" aria-label="التالية" className={round} onClick={() => step(1)}><AppIcons.altArrowLeft className="h-6 w-6" /></button>}
          </div>
        </div>
      )}
    </div>
  );
}
