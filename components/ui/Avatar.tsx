"use client";

import { useState } from "react";
import * as AppIcons from "@/lib/core/themes/app_icons";
import { cn } from "@/lib/utils";

/** صورة شخص، أو الحرف الأوّل من اسمه حين لا صورة أو تعذّر تحميلها. */
export function Avatar({ src, name, className }: { src?: string | null; name?: string; className?: string }) {
  const [failed, setFailed] = useState<string | null>(null);
  return (
    <span className={cn("inline-flex h-15 w-15 shrink-0 items-center justify-center overflow-hidden rounded-full bg-primary-200 text-primary [container-type:inline-size]", className)}>
      {src && failed !== src
        ? <img src={src} alt="" referrerPolicy="no-referrer" onError={() => setFailed(src)} className="h-full w-full object-cover" />
          : (name ?? "").trim() ? <span className="text-initial">{(name ?? "").trim().charAt(0)}</span> : <AppIcons.userRounded className="h-6 w-6" />}
    </span>
  );
}
