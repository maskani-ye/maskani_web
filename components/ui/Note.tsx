import type { ReactNode } from "react";
import * as AppIcons from "@/lib/core/themes/app_icons";
import { cn } from "@/lib/utils";

/** سطر يوضّح ما يلزم معرفته قبل الفعل، على لون العلامة الفاتح. */
export function Note({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cn("flex items-center gap-3 rounded-fact bg-primary-100 px-6 py-4.5 text-body text-primary [&_a]:font-bold [&_a]:underline", className)}>
      <AppIcons.infoCircle aria-hidden className="h-6 w-6 shrink-0" />
      <div className="min-w-0">{children}</div>
    </div>
  );
}
