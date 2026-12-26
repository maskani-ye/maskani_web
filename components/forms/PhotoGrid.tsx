"use client";

import type { ComponentType } from "react";
import { PHOTO_BUTTON, PhotoDrop, PhotoThumb } from "@/components/forms/fields";
import * as AppIcons from "@/lib/core/themes/app_icons";
import { cn } from "@/lib/utils";

export interface GridPhoto { key: string | number; src: string; main?: boolean }
type Icon = ComponentType<{ className?: string }>;

/** صور العقار: الرئيسية موسومة، وما عداها يصير رئيسيًّا بضغطة، والإضافة آخرها أو أوّلها. */
export function PhotoGrid({ photos, onAdd, onRemove, onMain, max = 10, dropFirst, busy, dropTitle, dropNote, guides = [], tile, cols, className }: {
  photos: GridPhoto[]; onAdd: (files: File[]) => void; onRemove: (key: GridPhoto["key"]) => void; onMain: (key: GridPhoto["key"]) => void; max?: number; dropFirst?: boolean; busy?: boolean;
  dropTitle: string; dropNote?: string; /** ما يستحقّ التصوير، حتى تصل الصور */ guides?: { title: string; Icon: Icon }[]; tile: string; cols: 2 | 3; className?: string;
}) {
  // مربّع الإضافة يأخذ ما بقي من صفّه، فلا يبقى بجانبه فراغ.
  const span = cols - (Math.max(photos.length, guides.length) % cols);
  const drop = photos.length < max && <PhotoDrop multiple busy={busy} title={dropTitle} note={dropNote} onFiles={onAdd} className={cn(tile, span === 2 && "col-span-2", span === 3 && "col-span-3")} />;
  return (
    <div className={cn("grid gap-2.5", cols === 2 ? "grid-cols-2" : "grid-cols-3", className)}>
      {dropFirst && drop}
      {photos.map((p) => (
        <PhotoThumb key={p.key} src={p.src} alt="صورة العقار" onRemove={() => onRemove(p.key)} className={tile}>
          {p.main
            ? <span className="absolute bottom-2.5 start-2.5 inline-flex h-6.5 items-center rounded-full bg-surface px-2.5 text-micro font-semibold text-primary">الرئيسية</span>
            : <button type="button" onClick={() => onMain(p.key)} aria-label="اجعلها الرئيسية" title="اجعلها الرئيسية" className={cn(PHOTO_BUTTON, "start-2 hover:text-primary")}><AppIcons.star className="h-5 w-5" /></button>}
        </PhotoThumb>
      ))}
      {!dropFirst && drop}
      {guides.slice(photos.length).map((g) => <PhotoDrop key={g.title} title={g.title} Icon={g.Icon} onFiles={onAdd} className={cn(tile, "opacity-75")} />)}
    </div>
  );
}
