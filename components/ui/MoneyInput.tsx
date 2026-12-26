"use client";

import { useId, type ReactNode } from "react";
import { toEnglishDigits } from "@/lib/digits";
import { FIELD, FIELD_LABEL } from "@/components/ui/field";
import { cn, formatNumber } from "@/lib/utils";

/**
 * حقل مبلغ: يعرض فواصل الآلاف أثناء الكتابة ويُخرج الرقم الخام ("5000000").
 * الفراغ مسموح ويعني «السعر عند التواصل».
 */

/** تلميح مقدار مختصر بالعربية (ألف/مليون/مليار) — null إن أقلّ من ألف. */
export function magnitudeHint(raw: string): string | null {
  const n = parseInt((raw ?? "").replace(/\D/g, ""), 10);
  if (!n || n < 1000) return null;
  const units: [number, string][] = [
    [1_000_000_000, "مليار"],
    [1_000_000, "مليون"],
    [1_000, "ألف"],
  ];
  for (const [unit, label] of units) {
    if (n >= unit) {
      const v = n / unit;
      const rounded = Number.isInteger(v) ? String(v) : v.toFixed(1).replace(/\.0$/, "");
      return `${rounded} ${label}`;
    }
  }
  return null;
}

export function MoneyInput({ value, onChange, symbol, label, placeholder = "0", hint = true, className }: {
  value: string;
  onChange: (raw: string) => void;
  symbol?: ReactNode;
  label?: string;
  placeholder?: string;
  /** سطر المقدار تحت الحقل */
  hint?: boolean;
  className?: string;
}) {
  const id = useId();
  const size = hint ? magnitudeHint(value) : null;
  return (
    <div>
      {label && <label htmlFor={id} className={cn(FIELD_LABEL, "mb-1.5 block")}>{label}</label>}
      <div className="relative">
        <input
          id={id}
          className={cn(FIELD, symbol && "pe-14", className)}
          type="text"
          inputMode="numeric"
          placeholder={placeholder}
          value={value ? formatNumber(Number(value)) : ""}
          onChange={(e) => onChange(toEnglishDigits(e.target.value).replace(/\D/g, "").replace(/^0+(?=\d)/, ""))}
        />
        {symbol && <span className="pointer-events-none absolute end-4 top-1/2 -translate-y-1/2 text-caption text-textSecondary">{symbol}</span>}
      </div>
      {size && <p className="mt-1.5 text-caption text-textSecondary">{size}</p>}
    </div>
  );
}
