import type { ReactNode } from "react";
import Link from "@/components/nav/MarketLink";
import { ALL_UNITS, COUNTRIES, unitLabel, unitPlace, unitsOfCountry, type AreaUnit } from "@/lib/areaUnits";
import { Panel, Section } from "@/components/layout/PageShell";
import { cn, formatNumber } from "@/lib/utils";

/** مكان الخلية من اثني عشر عمودًا: الصفّ الأخير يملأ العرض مهما كان عددها. */
function span(i: number, n: number) {
  const last = n % 4;
  const wide = last && i >= n - last ? { 1: "xl:col-span-12", 2: "xl:col-span-6", 3: "xl:col-span-4" }[last] : "xl:col-span-3";
  return cn(n % 2 && i === n - 1 ? "sm:col-span-12" : "sm:col-span-6", wide);
}

const CELL = "flex min-h-23 items-center justify-between gap-3 rounded-fact border border-divider bg-surface px-5 py-4.5";

export interface UnitCell { key: string; name: string; note?: string; value: ReactNode; unit?: string; href?: string }

/** وحدات بأسمائها وأرقامها، أربع في الصفّ. */
export function UnitGrid({ cells }: { cells: UnitCell[] }) {
  return (
    <div className="grid gap-3.5 sm:grid-cols-12 [&>*]:min-w-0">
      {cells.map((c, i) => {
        const body = (
          <>
            <span className="min-w-0">
              <b className="block text-label text-textPrimary">{c.name}</b>
              {c.note && <span className="text-caption text-textSecondary">{c.note}</span>}
            </span>
            <b className="whitespace-nowrap text-h3 text-textPrimary">{c.value} {c.unit && <span className="text-caption font-medium">{c.unit}</span>}</b>
          </>
        );
        return c.href
          ? <Link key={c.key} href={c.href} className={cn(CELL, "transition-shadow hover:shadow-float", span(i, cells.length))}>{body}</Link>
          : <div key={c.key} className={cn(CELL, span(i, cells.length))}>{body}</div>;
      })}
    </div>
  );
}

export const unitCell = (u: AreaUnit): UnitCell => ({
  key: u.key, name: unitLabel(u), note: unitPlace(u), value: formatNumber(u.m2, { maximumFractionDigits: u.m2 < 10 ? 4 : 2 }), unit: "م²", href: `/tools/area-converter/${u.slug}`,
});

/** بقية البلاد: صفحة لكل وحدة، بلا حاجة إلى تشغيل المحوّل. */
export function OtherUnits({ except }: { except: string }) {
  const lands = COUNTRIES.filter((c) => c.code !== except && unitsOfCountry(c.code).length);
  const world = ALL_UNITS.filter((u) => u.country === "*");
  const groups = [...lands.map((c) => ({ name: c.name, units: unitsOfCountry(c.code) })), ...(except === "*" ? [] : [{ name: "وحدات ثابتة", units: world }])];
  return (
    <Section title="وحدات البلاد الأخرى">
      <Panel className="grid gap-x-10 md:grid-cols-2 md:py-3.5 xl:grid-cols-3">
        {groups.map((g, i) => (
          <div key={g.name} className={cn("border-divider py-3.5", i > 0 && "border-t", i === 1 && "md:border-t-0", i === 2 && "xl:border-t-0")}>
            <h3 className="text-label text-textPrimary">{g.name}</h3>
            <p className="flex flex-wrap gap-x-4">
              {g.units.map((u) => <Link key={u.key} href={`/tools/area-converter/${u.slug}`} className="inline-flex min-h-9 items-center text-body text-primary hover:underline">{unitLabel(u)}</Link>)}
            </p>
          </div>
        ))}
      </Panel>
    </Section>
  );
}
