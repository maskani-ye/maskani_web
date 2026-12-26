"use client";

import { useEffect, type ReactNode } from "react";
import * as AppIcons from "@/lib/core/themes/app_icons";

/** تمّ الإرسال: علامة، وما حدث، وما التالي. */
export function Done({ title, text, children }: { title: string; text: string; children?: ReactNode }) {
  // النموذج الطويل يُرسَل من أسفله، والخبر في أعلى الصفحة.
  useEffect(() => { window.scrollTo({ top: 0 }); }, []);
  return (
    <div role="status" className="mx-auto flex w-full max-w-search flex-col items-center gap-2.5 px-3 py-10 text-center">
      <span className="inline-flex h-22 w-22 items-center justify-center rounded-full bg-primary text-gold shadow-button"><AppIcons.checkCircle weight="Bold" className="h-11 w-11" /></span>
      <h2 className="mt-3 text-h2 text-textPrimary">{title}</h2>
      <p className="text-body text-textSecondary">{text}</p>
      {children && <div className="mt-3.5 w-full">{children}</div>}
    </div>
  );
}
