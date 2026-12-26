"use client";

import { useCallback, useEffect } from "react";
import * as AppIcons from "@/lib/core/themes/app_icons";

const ROUND = "inline-flex h-13 w-13 shrink-0 items-center justify-center rounded-full bg-surface/15 text-surface backdrop-blur-xl hover:bg-surface/25";

/** صور ملء الشاشة تُقلَّب بالأسهم، وتُغلق بـ Escape أو بالنقر خارجها. */
export function Lightbox({ images, index, onIndex, title, label, note }: { images: string[]; index: number; onIndex: (i: number | null) => void; title: string; label: (i: number) => string; /** يُكتب بعد العدد */ note?: string }) {
  const step = useCallback((by: number) => onIndex((index + by + images.length) % images.length), [images.length, index, onIndex]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") onIndex(null);
      if (e.key === "ArrowLeft") step(1);
      if (e.key === "ArrowRight") step(-1);
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [onIndex, step]);
  useEffect(() => { document.body.style.overflow = "hidden"; return () => { document.body.style.overflow = ""; }; }, []);

  return (
    <div role="dialog" aria-modal="true" aria-label={title} className="fixed inset-0 z-60 flex flex-col bg-primaryDark/95 p-4" onClick={() => onIndex(null)}>
      <div className="flex items-center justify-between text-body font-semibold text-surface">
        <span>{`${index + 1} من ${images.length}`}{note && `، ${note}`}</span>
        <button type="button" autoFocus aria-label="إغلاق" className={ROUND} onClick={() => onIndex(null)}><AppIcons.closeCircle className="h-6 w-6" /></button>
      </div>
      <div className="flex min-h-0 flex-1 items-center justify-center gap-4 py-4" onClick={(e) => e.stopPropagation()}>
        {images.length > 1 && <button type="button" aria-label="السابقة" className={ROUND} onClick={() => step(-1)}><AppIcons.altArrowRight className="h-6 w-6" /></button>}
        <img src={images[index]} alt={label(index)} className="max-h-full min-w-0 max-w-full flex-1 rounded-2xl object-contain" />
        {images.length > 1 && <button type="button" aria-label="التالية" className={ROUND} onClick={() => step(1)}><AppIcons.altArrowLeft className="h-6 w-6" /></button>}
      </div>
    </div>
  );
}
