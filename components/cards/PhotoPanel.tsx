import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** لوحة جانبية: صورة تمتدّ بطول ما يجاورها، وتحتها الفعل. */
export function PhotoPanel({ photo, src, alt = "", dark = false, position = "object-center", className, children }: { photo?: string; /** صورة من الخادم بدل صور الواجهة */ src?: string | null; alt?: string; dark?: boolean; position?: string; className?: string; children: ReactNode }) {
  return (
    <section className={cn("flex flex-1 flex-col overflow-hidden rounded-2xl md:rounded-3xl", dark ? "bg-primary text-onPrimary" : "border border-divider bg-surface text-textPrimary", className)}>
      <div className="relative min-h-50 flex-1"><img src={src || `/photos/${photo}.webp`} alt={alt} loading="lazy" className={cn("absolute inset-0 h-full w-full object-cover", position)} /></div>
      <div className="p-6.5">{children}</div>
    </section>
  );
}
