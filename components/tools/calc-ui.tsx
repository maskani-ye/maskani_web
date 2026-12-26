"use client";

// قطع الحاسبات المشتركة: حقل برقم ومنزلق، وبطاقة النتيجة، وصفوفها.
import { useId, useState, type ReactNode } from "react";
import { useCountry } from "@/context/CountryContext";
import { Panel } from "@/components/layout/PageShell";
import * as AppIcons from "@/lib/core/themes/app_icons";
import { toEnglishDigits } from "@/lib/digits";
import { cn, cssVars, CURRENCIES, CURRENCY_SYMBOLS, DEFAULT_CURRENCY, formatNumber } from "@/lib/utils";

export interface Range { min: number; max: number; step: number; start: number; /** مبلغ: مداه يتبع العملة */ money?: boolean }

/** كم يعادل الريال اليمني تقريبًا في كل عملة: لمدى المنزلق وبدايته وحدهما، ولا يدخل في أي نتيجة. */
const SCALE: Record<string, number> = { YER: 1, YEA: 3, SAR: 1 / 140, JOD: 1 / 750, EGP: 1 / 10, IQD: 2.8, OMR: 1 / 1400, USD: 1 / 530 };

const tidy = (n: number, digits: number) => {
  if (!n) return 0;
  const unit = 10 ** (Math.floor(Math.log10(n)) + 1 - digits);
  return Math.max(1, Math.round(Math.round(n / unit) * unit));
};
const inCurrency = (r: Range, currency: string): Range => {
  const k = r.money ? SCALE[currency] ?? 1 : 1;
  return k === 1 ? r : { ...r, min: tidy(r.min * k, 1), max: tidy(r.max * k, 1), step: tidy(r.step * k, 1), start: tidy(r.start * k, 2) };
};

/**
 * قيم الحاسبة وعملتها. العملة عملة السوق حتى يغيّرها الزائر، وما لم يكتبه بنفسه
 * يبقى مثالاً بمقاس عملته.
 */
export function useCalc<K extends string>(ranges: Record<K, Range>) {
  const { country } = useCountry();
  const [picked, setCurrency] = useState<string | null>(null);
  const [typed, setTyped] = useState<Partial<Record<K, number>>>({});
  const currency = picked ?? country?.default_currency ?? DEFAULT_CURRENCY;
  const range = (k: K) => inCurrency(ranges[k], currency);
  const value = (k: K) => typed[k] ?? range(k).start;
  const field = (k: K) => ({ range: range(k), value: value(k), onChange: (n: number) => setTyped((t) => ({ ...t, [k]: n })) });
  return { currency, setCurrency, symbol: CURRENCY_SYMBOLS[currency] ?? currency, value, field };
}

export const whole = (n: number) => formatNumber(Math.round(n));

/** عدد من المستخدم: رقمٌ يُكتب، ومنزلق تحته يجرّب به. */
export function CalcField({ label, hint, unit, range, value, onChange, currency, onCurrency }: {
  label: string; hint?: string; unit?: string; range: Range; value: number; onChange: (n: number) => void;
  /** العملة تُغيَّر من الحقل الأوّل وحده */
  currency?: string; onCurrency?: (code: string) => void;
}) {
  const id = useId();
  const [draft, setDraft] = useState<string | null>(null);
  const { min, max, step } = range;
  const shown = formatNumber(value, { maximumFractionDigits: 2 });
  const type = (text: string) => {
    const clean = text.replace(/[^0-9.,]/g, "");
    setDraft(clean);
    onChange(Math.min(max * 10, parseFloat(clean.replace(/,/g, "")) || 0));
  };
  return (
    <div className="flex min-h-24 flex-1 flex-col justify-center">
      <div className="flex items-center justify-between gap-3.5 max-mini:flex-col max-mini:items-start max-mini:gap-2">
        <label htmlFor={id} className="min-w-0">
          <b className="block text-label text-textPrimary">{label}</b>
          {hint && <span className="block text-caption text-textSecondary">{hint}</span>}
        </label>
        <span className="flex shrink-0 items-center gap-2 rounded-card bg-background px-4 focus-within:outline focus-within:outline-2 focus-within:outline-primary">
          <input id={id} inputMode="decimal" dir="ltr" value={draft ?? shown}
            onFocus={() => setDraft(shown)} onBlur={() => setDraft(null)} onChange={(e) => type(toEnglishDigits(e.target.value))}
            className="min-h-12.5 w-[calc(var(--n)*0.62em)] border-0 bg-transparent p-0 text-left text-h3 text-textPrimary outline-none focus:ring-0"
            style={cssVars({ n: Math.max(5, formatNumber(max).length) })} />
          {onCurrency ? (
            <span className="relative text-caption text-textSecondary">
              {CURRENCY_SYMBOLS[currency!] ?? currency}
              <AppIcons.altArrowDown aria-hidden className="absolute -end-3.5 top-1 h-3 w-3" />
              <select aria-label="العملة" value={currency} onChange={(e) => onCurrency(e.target.value)} className="absolute -inset-3 cursor-pointer appearance-none border-0 bg-none p-0 text-label opacity-0">
                {CURRENCIES.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
              </select>
            </span>
          ) : <span className="text-caption text-textSecondary">{unit}</span>}
        </span>
      </div>
      <input type="range" aria-label={label} min={min} max={max} step={step} value={Math.min(max, value)} onChange={(e) => onChange(Number(e.target.value))}
        className="slider" style={cssVars({ v: `${(Math.min(1, Math.max(0, (value - min) / (max - min))) * 100).toFixed(1)}%` })} />
    </div>
  );
}

/** الحقول يمينًا والنتيجة بجانبها، وتحتها على الشاشات الضيّقة. */
export function CalcLayout({ fields, children }: { fields: ReactNode; children: ReactNode }) {
  return (
    <div className="grid gap-5 xl:grid-cols-calc [&>*]:min-w-0">
      <Panel className="flex flex-col gap-1.5 md:py-4.5">{fields}</Panel>
      {children}
    </div>
  );
}

/** بطاقة النتيجة: الرقم أوّلاً، ثم صورته، ثم تفصيله. */
export function Result({ label, value, unit, note, visual, children }: { label: string; value: string; unit: string; note: ReactNode; visual: ReactNode; children?: ReactNode }) {
  return (
    <section aria-live="polite" className="flex flex-col rounded-2xl border border-primary bg-primary p-7.5 text-onPrimary md:rounded-3xl">
      <p className="text-label text-onDark">{label}</p>
      <p className="mt-1 text-result">{value}<span className="text-title font-medium tracking-normal"> {unit}</span></p>
      <p className="mt-1 text-body text-onDark">{note}</p>
      <div className="mt-5 flex min-h-60 flex-1 flex-col justify-center">{visual}</div>
      {children && <dl className="mt-5.5 flex flex-col">{children}</dl>}
    </section>
  );
}

export const Swatch = ({ className }: { className: string }) => <i aria-hidden className={cn("inline-block h-3.5 w-3.5 shrink-0 rounded-swatch", className)} />;

export function ResultRow({ label, value, unit, swatch }: { label: string; value: string; unit: string; swatch?: string }) {
  return (
    <div className="flex min-h-12 items-center justify-between gap-3 border-t border-surface/[.18]">
      <dt className="flex items-center gap-2.5 text-body text-onDarkHigh">{swatch && <Swatch className={swatch} />}{label}</dt>
      <dd className="text-title">{value} <span className="text-caption font-medium text-onDark">{unit}</span></dd>
    </div>
  );
}
