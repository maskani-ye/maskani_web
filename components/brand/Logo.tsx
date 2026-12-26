import { cn } from "@/lib/utils";

/**
 * شعار مسكني «القوس» — مصدرٌ واحد للرمز والاسم في الموقع كلّه.
 *
 * رسمٌ متّجه لا صورة: يبقى حادّاً على كل شاشة، ولونه من الثيم. `tone="light"`
 * للأسطح الداكنة (التذييل)، والافتراضيّ للأسطح الفاتحة.
 */
export function LogoMark({ className, tone = "brand" }: { className?: string; tone?: "brand" | "light" }) {
  const arch = tone === "light" ? "fill-surface" : "fill-primary";
  return (
    <svg viewBox="8 8 80 80" aria-hidden className={cn("block shrink-0", className)}>
      <path className={arch} d="M50.5 8A37.5 38 0 0 1 88 46V88H67V66A19 19 0 0 0 50.5 47.16Z" />
      <path className={arch} d="M45.5 26A37.5 38 0 0 0 8 64V88H29V66A19 19 0 0 1 45.5 47.16Z" />
      <path className="fill-gold" d="M34 88V66A14 14 0 0 1 62 66V88Z" />
    </svg>
  );
}

const SIZES = {
  sm: { mark: "h-8 w-8", text: "text-logo-sm", gap: "gap-2" },
  /** داخل الحبّة البيضاء فوق الخريطة */
  pill: { mark: "h-8.5 w-8.5", text: "text-logo-pill", gap: "gap-2" },
  /** ترويسة بوّابة الأسواق */
  gate: { mark: "h-9.5 w-9.5", text: "text-logo-gate", gap: "gap-2" },
  md: { mark: "h-9 w-9", text: "text-logo", gap: "gap-2" },
  lg: { mark: "h-10 w-10", text: "text-logo-lg", gap: "gap-2.5" },
} as const;

export function Logo({
  size = "md",
  tone = "brand",
  className,
}: {
  size?: keyof typeof SIZES;
  tone?: "brand" | "light";
  className?: string;
}) {
  const s = SIZES[size];
  return (
    <span className={cn("inline-flex items-center", s.gap, className)}>
      <LogoMark tone={tone} className={s.mark} />
      <span className={cn("font-logo font-bold leading-none tracking-normal", s.text, tone === "light" ? "text-surface" : "text-primary")}>
        مسكني
      </span>
    </span>
  );
}
