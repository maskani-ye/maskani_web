"use client";

import { useEffect, useState } from "react";
import { Panel, PanelTitle, Section } from "@/components/layout/PageShell";
import { metresPerPixel, STREET_NOTE, StreetImage, type StreetZoom } from "@/components/tools/Street";
import { UnitGrid, unitCell } from "@/components/tools/UnitGrid";
import { Tiles } from "@/components/ui/Choice";
import { InlineInput } from "@/components/ui/InlineInput";
import { useCountry } from "@/context/CountryContext";
import { ALL_UNITS, countryByCode, GLOBAL_UNITS, smart, unitBySlug, unitLabel, unitPlace, unitsOfCountry, type AreaUnit } from "@/lib/areaUnits";
import { toEnglishDigits } from "@/lib/digits";
import { MARKET_NAMES, MARKETS } from "@/lib/markets";
import { cn, cssVars, formatNumber } from "@/lib/utils";

const LANDS = MARKETS.map((m) => ({ value: m.toUpperCase(), label: MARKET_NAMES[m] }));
const numbers = (text: string) => toEnglishDigits(text).replace(/[^0-9.,]/g, "");

/** وحدات البلد، ومعها المتر المربع حيث لا تكفي وحداته. */
const unitsFor = (code: string) => {
  const own = unitsOfCountry(code);
  return own.length > 1 ? own : [...own, GLOBAL_UNITS[0]];
};

/**
 * محوّل المساحات: البلد، ثم العدد، ثم الوحدة، والنتيجة مربع بمقياسه على شارع حقيقي.
 *
 * كل اشتقاق وحدةٌ مستقلّة برقمها: من يبيع أرضًا في إب بالقصبة لا يقصد قصبة تعز،
 * والفرق بينهما 36 مترًا في كل قصبة.
 */
export default function AreaConverter() {
  const { code } = useCountry();
  const [land, setLand] = useState<string | null>(null);
  const [key, setKey] = useState<string | null>(null);
  const [text, setText] = useState("5");
  /** قيمة الوحدة كما يحسبها أهل المنطقة (مفتاح الوحدة ← م²) */
  const [local, setLocal] = useState<Record<string, string>>({});

  // من صفحة وحدة بعينها: يفتح المحوّل عليها
  useEffect(() => {
    const u = unitBySlug(new URLSearchParams(window.location.search).get("unit") ?? "");
    if (u) { setLand(u.country === "*" ? "YE" : u.country); setKey(u.key); }
  }, []);

  const here = land ?? (code && unitsOfCountry(code).length ? code : "YE");
  const units = unitsFor(here);
  const unit = ALL_UNITS.find((u) => u.key === key) ?? units[0];
  const list = units.some((u) => u.key === unit.key) ? units : [unit, ...units];

  const sizeOf = (u: AreaUnit) => parseFloat(local[u.key] ?? "") || u.m2;
  const m2 = (parseFloat(text.replace(/,/g, "")) || 0) * sizeOf(unit);
  const side = Math.sqrt(m2);
  const zoom: StreetZoom = side <= 62 ? 20 : side <= 248 ? 18 : side <= 1600 ? 16 : 14;
  const px = Math.max(5, Math.min(900, side / metresPerPixel(zoom)));
  const country = countryByCode(here)!;
  const others = [...list, ...GLOBAL_UNITS].filter((u, i, all) => u.key !== unit.key && u.key !== "m2" && u.key !== "km2" && all.indexOf(u) === i);

  return (
    <>
      <div className="grid gap-5 lg:grid-cols-plot [&>*]:min-w-0">
        <Panel className="flex flex-col">
          <Tiles label="البلد" options={LANDS} value={here} onChange={(v) => { setLand(v); setKey(null); }} className="gap-1.5 [&>button]:min-h-12 [&>button]:font-normal" />
          <label className="my-4 flex items-center gap-3.5 rounded-2xl bg-background px-6 py-3.5 focus-within:outline focus-within:outline-2 focus-within:outline-primary">
            <input aria-label="المساحة" inputMode="decimal" value={text} onChange={(e) => setText(numbers(e.target.value))} className="w-full min-w-0 border-0 bg-transparent p-0 text-plot text-textPrimary outline-none focus:ring-0" />
            <b className="whitespace-nowrap text-title text-textPrimary">{unitLabel(unit)}</b>
          </label>
          <div role="group" aria-label="الوحدة" className="grid flex-1 auto-rows-fr grid-cols-2 gap-2 [&>:last-child:nth-child(odd)]:col-span-2">
            {list.map((u) => (
              <button key={u.key} type="button" aria-pressed={u.key === unit.key} onClick={() => setKey(u.key)}
                className={cn("flex min-h-19 flex-col items-start justify-center rounded-tile px-3.5 py-3 text-start transition-colors md:px-4.5", u.key === unit.key ? "bg-primary text-onPrimary" : "bg-background text-textPrimary hover:bg-primary-200")}>
                <b className="text-label">{unitLabel(u)}</b>
                <span className="text-caption">{unitPlace(u)}، {formatNumber(sizeOf(u), { maximumFractionDigits: 2 })} م²</span>
              </button>
            ))}
          </div>
        </Panel>

        <section aria-live="polite" className="relative min-h-plot overflow-hidden rounded-3xl bg-mapLand">
          <StreetImage zoom={zoom} alt="شوارع إب بمقياسها الحقيقي" className="ml-[-800px] mt-[-410px]" />
          <i aria-hidden className="absolute left-1/2 top-[calc(50%+40px)] h-[var(--s)] w-[var(--s)] -translate-x-1/2 -translate-y-1/2 rounded border-3 border-gold bg-gold/[.42] transition-[width,height] duration-300" style={cssVars({ s: `${px.toFixed(0)}px` })} />
          <div className="absolute right-4 top-4 max-w-[calc(100%-2rem)] rounded-2xl bg-surface px-6 pb-4.5 pt-4 shadow-float">
            <span className="text-body text-textSecondary">أرضك بالمتر</span>
            <p className="text-measure text-textPrimary">{formatNumber(m2, { maximumFractionDigits: m2 < 1 ? 4 : 2 })} <span className="text-title font-medium">م²</span></p>
          </div>
          <span className="absolute left-3 top-3 text-tiny text-textSecondary">{STREET_NOTE}</span>
          <p className="absolute inset-x-4 bottom-4 flex flex-wrap items-center justify-between gap-2.5 font-semibold">
            <span className="rounded-full bg-primary px-5 py-2.5 text-body text-onPrimary">لو كانت مربعة: ضلعها {side.toFixed(1)} م</span>
            <span className="rounded-full bg-surface px-4 py-2.5 text-caption text-textPrimary shadow-float">المربع والشوارع بالمقياس نفسه</span>
          </p>
        </section>
      </div>

      <Section title={`وحدات ${country.name} كلها`}>
        <UnitGrid cells={units.map(unitCell)} />
      </Section>

      <Section title={`${formatNumber(m2, { maximumFractionDigits: 2 })} م² بالوحدات الأخرى`}>
        {country.hint && <p className="-mt-2 mb-5 text-body-lg text-textSecondary">{country.hint}</p>}
        <UnitGrid cells={others.map((u) => ({ key: u.key, name: unitLabel(u), note: unitPlace(u), value: smart(m2 / sizeOf(u)) }))} />
        {unit.basis !== "official" && (
          <Panel className="mt-3.5 flex flex-wrap items-center justify-between gap-x-6 gap-y-4">
            <PanelTitle note={`المكتوب هنا هو المعمول به في إقليمها، وقد يختلف العرف بين مديرية وجارتها.`} className="min-w-0 flex-1 basis-60">{unitLabel(unit)} عندكم بقيمة أخرى؟</PanelTitle>
            <label className="flex min-h-13 items-center gap-2 rounded-card bg-background px-4 text-h3 text-textPrimary">
              <span className="text-caption font-normal text-textSecondary">القيمة عندكم</span>
              <InlineInput inputMode="decimal" aria-label={`قيمة ${unitLabel(unit)} بالمتر المربع`} value={local[unit.key] ?? String(unit.m2)} onChange={(e) => setLocal({ ...local, [unit.key]: numbers(e.target.value) })} className="min-w-16" />
              <span className="text-caption font-normal text-textSecondary">م²</span>
            </label>
          </Panel>
        )}
      </Section>
    </>
  );
}
