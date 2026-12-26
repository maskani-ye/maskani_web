"use client";

import { useState } from "react";
import { Lightbox } from "@/components/ui/Lightbox";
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

  const shown = images.slice(0, SHOWN);
  const label = (i: number) => (sample ? `صورة توضيحية ${i + 1}` : `${title}، صورة ${i + 1}`);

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

      {open !== null && <Lightbox images={images} index={open} onIndex={setOpen} title={title} label={label} note={sample ? "صورة توضيحية" : undefined} />}
    </div>
  );
}
