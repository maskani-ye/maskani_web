"use client";

import { useId, useRef, type ComponentType, type ReactNode, type TextareaHTMLAttributes } from "react";
import * as AppIcons from "@/lib/core/themes/app_icons";
import { FIELD, FIELD_LABEL } from "@/components/ui/field";
import { toEnglishDigits } from "@/lib/digits";
import { CURRENCY_SYMBOLS, cn, formatNumber } from "@/lib/utils";

type Icon = ComponentType<{ className?: string }>;

/** عنوان مجموعة داخل لوحة النموذج. */
export function FieldGroup({ title, note, children, className }: { title: ReactNode; note?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <div className={cn("mt-5.5", className)}>
      <h3 className="mb-2.5 text-body font-bold text-textPrimary">{title}{note && <span className="font-normal text-textSecondary"> {note}</span>}</h3>
      {children}
    </div>
  );
}

/** حقل كتابة طويل باسمه، وبجانب الاسم ما يساعد على كتابته. */
export function Textarea({ label, tools, className, rows = 4, ...props }: TextareaHTMLAttributes<HTMLTextAreaElement> & { label: string; tools?: ReactNode }) {
  const id = useId();
  return (
    <div className={className}>
      <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
        <label htmlFor={id} className={FIELD_LABEL}>{label}</label>
        {tools}
      </div>
      <textarea id={id} rows={rows} className={cn(FIELD, "block resize-none py-3")} {...props} />
    </div>
  );
}

/** ما لا يحتاجه كل ناشر: مطويّ تحت سطر واحد. */
export function MoreFields({ title, open, children }: { title: string; open?: boolean; children: ReactNode }) {
  return (
    <details open={open} className="group mt-5 rounded-panel border border-divider">
      <summary className="flex min-h-13 cursor-pointer list-none items-center justify-between gap-3 px-4.5 text-body font-semibold text-primary [&::-webkit-details-marker]:hidden">
        {title}
        <AppIcons.altArrowDown className="h-5 w-5 transition-transform group-open:rotate-180" />
      </summary>
      <div className="grid gap-4 px-4.5 pb-4.5 md:grid-cols-2">{children}</div>
    </details>
  );
}

/** منطقة إضافة صور بإطار متقطّع. */
export function PhotoDrop({ title, note, Icon = AppIcons.galleryAdd, multiple, busy, onFiles, className }: {
  title: string; note?: string; Icon?: Icon; multiple?: boolean; busy?: boolean; onFiles: (files: File[]) => void; className?: string;
}) {
  const input = useRef<HTMLInputElement>(null);
  return (
    <>
      <button type="button" disabled={busy} onClick={() => input.current?.click()}
        className={cn("flex w-full flex-col items-center justify-center gap-1 rounded-panel border-1.5 border-dashed border-primary-300 bg-background p-3 text-center text-primary transition-colors hover:border-primary hover:bg-primary-50 disabled:opacity-60", className)}>
        {busy ? <AppIcons.refresh className="h-7.5 w-7.5 animate-spin" /> : <Icon className="h-7.5 w-7.5" />}
        <span className="text-body font-semibold">{busy ? "جارٍ الرفع" : title}</span>
        {note && <span className="text-caption text-textSecondary">{note}</span>}
      </button>
      <input ref={input} type="file" accept="image/*" multiple={multiple} hidden
        onChange={(e) => { const files = [...(e.target.files ?? [])]; e.target.value = ""; if (files.length) onFiles(files); }} />
    </>
  );
}

/** صورة مختارة أو مرفوعة، وفوقها زرّ إزالتها. */
export function PhotoThumb({ src, alt = "", onRemove, children, className }: { src: string; alt?: string; onRemove?: () => void; children?: ReactNode; className?: string }) {
  return (
    <div className={cn("relative overflow-hidden rounded-panel bg-divider", className)}>
      <img src={src} alt={alt} className="absolute inset-0 h-full w-full object-cover" />
      {onRemove && (
        <button type="button" onClick={onRemove} aria-label="احذف الصورة" className="absolute end-2 top-2 inline-flex h-tap w-tap items-center justify-center rounded-full bg-surface/85 text-textPrimary backdrop-blur-xl hover:text-danger">
          <AppIcons.trashBinTrash className="h-5 w-5" />
        </button>
      )}
      {children}
    </div>
  );
}

/** نهاية شريط الميزانية بكل عملة لإيجار شهر، والباقي مضاعفاتها. */
const MONTH: Record<string, number> = { YER: 300000, YEA: 900000, SAR: 6000, JOD: 900, EGP: 60000, IQD: 1500000, OMR: 600, USD: 1200 };
const TIMES: Record<string, number> = { rent_daily: 0.1, rent_monthly: 1, rent_yearly: 12, sale: 400, job: 2 / 3 };
export const budgetMax = (currency: string, kind: string) => (MONTH[currency] ?? MONTH.USD) * (TIMES[kind] ?? 1);

/** أعلى ما يدفعه: يُسحب أو يُكتب، وتركه فارغاً يعني «قابل للتفاوض». */
export function Budget({ label, value, onChange, currency, kind }: { label: string; value: string; onChange: (v: string) => void; currency: string; kind: string }) {
  const max = budgetMax(currency, kind);
  const n = Number(value) || 0;
  const text = n ? formatNumber(n) : "";
  return (
    <div className="rounded-panel bg-background px-5 py-4.5">
      <p className="flex items-baseline gap-1.5">
        {/* النصّ المخفيّ يعطي الحقل عرض ما فيه، فتبقى العملة لصيقة بالرقم */}
        <span className="relative min-w-0 text-figure-lg text-textPrimary">
          <span aria-hidden className="invisible whitespace-pre">{text || "قابل للتفاوض"}</span>
          <input inputMode="numeric" aria-label={label} placeholder="قابل للتفاوض" value={text} onChange={(e) => onChange(toEnglishDigits(e.target.value).replace(/\D/g, ""))}
            className="absolute inset-0 w-full border-0 bg-transparent p-0 text-start [font:inherit] outline-none placeholder:text-textHint" />
        </span>
        {!!n && <span className="shrink-0 text-caption font-medium text-textSecondary">{CURRENCY_SYMBOLS[currency] ?? currency}</span>}
      </p>
      <input type="range" aria-label={`${label}، بالسحب`} min={max / 60} max={max} step={max / 60} value={Math.min(n, max)} onChange={(e) => onChange(e.target.value)} className="block h-11 w-full accent-primary" />
    </div>
  );
}

/** عدد يُزاد ويُنقص: الغرف والحمّامات والدور. */
export function Stepper({ label, value, onChange, max = 30 }: { label: string; value: number; onChange: (n: number) => void; max?: number }) {
  const btn = "inline-flex h-11 w-11 items-center justify-center rounded-xl bg-surface text-primary hover:bg-primary-100 disabled:opacity-40";
  return (
    <div className="flex items-center justify-between rounded-tile bg-background p-2 ps-4.5">
      <span className="text-body font-semibold text-textPrimary">{label}</span>
      <span className="flex items-center gap-0.5">
        <button type="button" aria-label={`أقل ${label}`} disabled={value <= 0} onClick={() => onChange(value - 1)} className={cn(btn, "text-figure font-normal")}>−</button>
        <output aria-label={label} className="min-w-8.5 text-center text-title text-textPrimary">{formatNumber(value)}</output>
        <button type="button" aria-label={`أكثر ${label}`} disabled={value >= max} onClick={() => onChange(value + 1)} className={cn(btn, "text-figure font-normal")}>+</button>
      </span>
    </div>
  );
}

/** تقييم من خمس نجوم. */
export function StarInput({ value, onChange }: { value: number; onChange: (n: number) => void }) {
  return (
    <div role="group" aria-label="التقييم" className="flex gap-0.5">
      {[1, 2, 3, 4, 5].map((n) => (
        <button key={n} type="button" aria-label={`${n} من 5`} aria-pressed={n <= value} onClick={() => onChange(n)} className={cn("inline-flex h-11 w-11 items-center justify-center rounded-xl transition-colors", n <= value ? "text-gold" : "text-starOff")}>
          <AppIcons.star weight="Bold" className="h-7.5 w-7.5" />
        </button>
      ))}
    </div>
  );
}
