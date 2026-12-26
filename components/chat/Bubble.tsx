import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** فقاعة المحادثة: رسالتي بلون الهوية جهة البداية، وكلام الطرف الآخر على الأرضية الفاتحة. */
export function Bubble({ mine = false, wide = false, className, children }: { mine?: boolean; /** تحمل خيارات أو بطاقات لا سطرًا */ wide?: boolean; className?: string; children: ReactNode }) {
  return (
    <div
      className={cn(
        "rounded-panel px-4 py-2.75 text-label font-normal",
        wide ? "w-full max-w-search" : "w-fit max-w-bubble",
        mine ? "self-start rounded-es-md bg-primary text-onPrimary" : "self-end rounded-ee-md bg-background text-textPrimary",
        className,
      )}
    >
      {children}
    </div>
  );
}

/** يكتب الآن. */
export function TypingDots() {
  return (
    <Bubble className="py-4">
      <span role="status" aria-label="يكتب الآن" className="flex gap-1">
        {["", "[animation-delay:150ms]", "[animation-delay:300ms]"].map((d) => <i key={d} className={cn("h-1.5 w-1.5 animate-bounce rounded-full bg-textHint", d)} />)}
      </span>
    </Bubble>
  );
}
