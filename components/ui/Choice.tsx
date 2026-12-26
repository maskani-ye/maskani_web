"use client";

import type { ComponentType, ReactNode } from "react";
import { cn } from "@/lib/utils";

export interface ChoiceOption<T extends string | number | boolean> { value: T; label: ReactNode; Icon?: ComponentType<{ className?: string }> }

const COLS: Record<number, string> = {
  2: "grid-cols-2", 3: "grid-cols-3", 4: "grid-cols-4", 5: "grid-cols-5", 6: "grid-cols-3 md:grid-cols-6", 8: "grid-cols-4 xl:grid-cols-8",
};

/** بلاطات اختيار واحد: صفٌّ متساوٍ، والمختار بلون الهوية. ومع أيقونة تصير أطول. */
export function Tiles<T extends string | number | boolean>({ label, options, value, onChange, cols = options.length, surface = false, tall, small = false, pairs = false, className }: {
  label: string; options: ChoiceOption<T>[]; value: T | null; onChange: (v: T) => void; cols?: number;
  /** خلفية بيضاء بدل الرمادية: حين تقع البلاطات على الورقة لا داخل لوحة */
  surface?: boolean;
  /** ارتفاع صفّ الأيقونات */
  tall?: "md" | "lg" | "xl";
  /** نصّ أصغر حين تطول الأسماء */
  small?: boolean;
  /** زوجان في الصفّ على الهاتف */
  pairs?: boolean;
  className?: string;
}) {
  return (
    <div role="group" aria-label={label} className={cn("grid gap-2", COLS[cols] ?? "grid-cols-3", pairs && "max-sm:grid-cols-2", className)}>
      {options.map((o) => {
        const on = o.value === value;
        return (
          <button key={String(o.value)} type="button" aria-pressed={on} onClick={() => onChange(o.value)}
            className={cn(
              "flex min-h-13 items-center justify-center rounded-card px-1.5 py-2 text-center font-semibold transition-colors duration-200",
              small ? "text-caption" : "text-body",
              o.Icon && ["flex-col gap-1.5", tall === "xl" ? "min-h-28" : tall === "lg" ? "min-h-23" : "min-h-19"],
              on ? "bg-primary text-onPrimary" : [surface ? "bg-surface" : "bg-background", "text-textPrimary hover:bg-primary-200"],
            )}>
            {o.Icon && <o.Icon className="h-6.5 w-6.5" />}
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

/** مبدّل بين خيارين أو ثلاثة داخل مجرى واحد. */
export function Segment<T extends string>({ label, options, value, onChange }: { label: string; options: { value: T; label: string }[]; value: T; onChange: (v: T) => void }) {
  return (
    <div role="group" aria-label={label} className="flex gap-1 rounded-panel bg-background p-1">
      {options.map((o) => (
        <button key={o.value} type="button" aria-pressed={o.value === value} onClick={() => onChange(o.value)}
          className={cn("min-h-tap flex-1 rounded-card px-5 text-body font-bold transition-colors", o.value === value ? "bg-primary text-onPrimary" : "text-textPrimary hover:bg-primary-200")}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

/** عنوان صغير فوق مجموعة. */
export function GroupLabel({ children, className }: { children: ReactNode; className?: string }) {
  return <p className={cn("mb-2 mt-5 text-caption font-semibold text-textPrimary", className)}>{children}</p>;
}
