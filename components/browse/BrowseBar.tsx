"use client";

import * as AppIcons from "@/lib/core/themes/app_icons";
import { cn, formatNumber } from "@/lib/utils";

/**
 * صفّ البحث فوق البحر — واحد لكل الأقسام: حقل واسع، شرائح النوع، وزرّ الفلاتر.
 * تحت 1300 بكسل ينزل الشريط سطراً ويُسحب أفقياً، والحقل يأخذ العرض كلّه.
 */
export function BrowseBar({
  value, onChange, onSubmit, busy, placeholder, chips, onChip, onOpenFilters, filterLabel = "الفلاتر", filterCount = 0,
}: {
  value: string;
  onChange: (v: string) => void;
  onSubmit?: () => void;
  busy?: boolean;
  placeholder: string;
  chips?: { key: string; label: string; active: boolean }[];
  onChip?: (key: string) => void;
  onOpenFilters?: () => void;
  filterLabel?: string;
  filterCount?: number;
}) {
  const pill = "inline-flex h-14 shrink-0 items-center whitespace-nowrap rounded-full px-5 text-body font-semibold shadow-e2 transition-colors";
  return (
    <div className="flex flex-col gap-2.5 wrap:flex-row">
      <form role="search" onSubmit={(e) => { e.preventDefault(); onSubmit?.(); }} className="relative min-w-0 flex-1">
        <button type="submit" aria-label="بحث" className="absolute start-1.5 top-1.5 inline-flex h-11 w-11 items-center justify-center rounded-full text-textPrimary">
          {busy ? <AppIcons.refresh className="h-5 w-5 animate-spin" /> : <AppIcons.magnifer className="h-6 w-6" />}
        </button>
        <input
          type="search"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          aria-label={placeholder}
          className="h-14 w-full rounded-full border-0 bg-surface pe-6 ps-14 text-body text-textPrimary shadow-e2 outline-none placeholder:text-textHint focus-visible:ring-2 focus-visible:ring-primary"
        />
      </form>
      <div className="-mx-5 -my-1.5 flex gap-2.5 overflow-x-auto px-5 py-1.5 scrollbar-none md:-mx-8 md:px-8 xl:-mx-10 xl:px-10 wrap:m-0 wrap:p-0">
        {chips?.map((c) => (
          <button key={c.key || "all"} type="button" aria-pressed={c.active} onClick={() => onChip?.(c.key)}
            className={cn(pill, c.active ? "bg-primary text-onPrimary" : "bg-surface text-textPrimary hover:bg-primary-50")}>
            {c.label}
          </button>
        ))}
        {onOpenFilters && (
          <button type="button" onClick={onOpenFilters} className={cn(pill, "gap-2 bg-surface text-textPrimary hover:bg-primary-50")}>
            <AppIcons.tuning2 className="h-5 w-5" />
            {filterLabel}
            {filterCount > 0 && (
              <span className="inline-flex h-6 min-w-6 items-center justify-center rounded-full bg-primary px-1.5 text-caption text-onPrimary">{formatNumber(filterCount)}</span>
            )}
          </button>
        )}
      </div>
    </div>
  );
}

/** الفلاتر النشطة تُسمّى وتُزال بنقرة: العدد وحده لا يقول ما الذي يُخفي النتائج. */
export function FilterChips({ chips, onReset }: { chips: { key: string; label: string; clear: () => void }[]; onReset?: () => void }) {
  if (!chips.length) return null;
  return (
    <div className="mb-5 flex flex-wrap items-center gap-2">
      {chips.map((c) => (
        <button key={c.key} type="button" onClick={c.clear} aria-label={`أزل فلتر ${c.label}`}
          className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-divider bg-surface px-3.5 text-caption font-semibold text-textPrimary hover:border-primary">
          {c.label}
          <AppIcons.closeCircle className="h-4 w-4 text-textHint" />
        </button>
      ))}
      {onReset && <button type="button" onClick={onReset} className="min-h-10 px-2 text-caption font-semibold text-primary hover:underline">امسح الكل</button>}
    </div>
  );
}
