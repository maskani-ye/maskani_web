import type { ReactNode } from "react";
import Link from "@/components/nav/MarketLink";
import { STREET_NOTE, StreetImage } from "@/components/tools/Street";
import * as AppIcons from "@/lib/core/themes/app_icons";
import { cssVars } from "@/lib/utils";
import { toolBySlug } from "@/lib/toolsMeta";

/** ألوان بنود البناء بترتيبها، في البطاقة وفي الحاسبة. */
export const PARTS = ["bg-gold", "bg-tide", "bg-surface", "bg-goldLight"];
const GROWTH = [9, 18, 27, 36, 45, 54, 63, 72, 81, 90];

/** شكل كل أداة: مثال مرسوم على ما تحسبه. */
const VISUALS: Record<string, ReactNode> = {
  "construction-cost": (
    <span className="flex flex-1 items-center gap-5.5 bg-primary p-6">
      <span className="flex h-full w-18.5 flex-col gap-0.75">
        {[46, 34, 9, 11].map((n, i) => <i key={n} className={`grow-[var(--w)] basis-0 rounded-md ${PARTS[i]}`} style={cssVars({ w: n })} />)}
      </span>
      <span className="flex h-full flex-1 flex-col justify-between text-body font-bold text-onPrimary">
        <span>العظم</span><span>التشطيب</span><span>بنود إضافية</span><span>الطوارئ</span>
      </span>
    </span>
  ),
  installment: (
    <span className="flex flex-1 flex-col justify-center bg-primary-200 p-6">
      <span className="m-auto grid w-full max-w-search grid-cols-12 gap-1.5">
        {Array.from({ length: 36 }, (_, i) => <i key={i} className={`aspect-square rounded-md ${i > 31 ? "bg-gold" : "bg-primary"}`} />)}
      </span>
    </span>
  ),
  "rental-yield": (
    <span className="relative flex flex-1 items-end gap-[3.4%] bg-gold px-6 pt-6">
      {GROWTH.map((h) => <i key={h} className={`h-[var(--h)] flex-1 rounded-t-md ${h < 62 ? "bg-primary" : "bg-surface"}`} style={cssVars({ h: `${h}%` })} />)}
      <i className="absolute inset-x-6 bottom-[57%] border-t-1.5 border-dashed border-textPrimary" />
    </span>
  ),
  "rent-affordability": (
    <span className="flex flex-1 items-center justify-center bg-sand">
      <Dial percent={30} className="h-42.5 w-42.5 text-primary" hole="fill-sand" inner={112 / 170}><b className="text-dial-sm text-textPrimary">30%</b></Dial>
    </span>
  ),
  "area-converter": (
    <span className="relative flex-1 overflow-hidden bg-mapLand">
      <StreetImage zoom={20} className="ml-[-750px] mt-[-385px]" />
      <i className="absolute left-1/2 top-1/2 h-28 w-28 -translate-x-1/2 -translate-y-1/2 rounded-plot border-2.5 border-gold bg-gold/[.42]" />
      <span className="absolute bottom-2 left-3 text-tiny text-textSecondary">{STREET_NOTE}</span>
    </span>
  ),
};

/** حلقة نسبة: الذهبي حصّتها من الدخل، وما بقي بلون النصّ المحيط. */
export function Dial({ percent, className, hole, inner, children }: { percent: number; className?: string; /** لون الوسط، ونسبة قطره */ hole: string; inner: number; children: ReactNode }) {
  return (
    <span className={`relative flex items-center justify-center ${className}`}>
      <svg viewBox="0 0 100 100" aria-hidden className="absolute inset-0 h-full w-full -rotate-90">
        <circle cx="50" cy="50" r="50" className="fill-current" />
        <circle cx="50" cy="50" r="25" fill="none" pathLength={100} strokeWidth="50" strokeDasharray={`${percent} 100`} className="stroke-gold transition-[stroke-dasharray] duration-300" />
        <circle cx="50" cy="50" r={inner * 50} className={hole} />
      </svg>
      <span className="relative flex flex-col items-center">{children}</span>
    </span>
  );
}

export const ToolVisual = ({ slug }: { slug: string }) => VISUALS[slug];

export function ToolCard({ slug }: { slug: string }) {
  const tool = toolBySlug(slug);
  if (!tool) return null;
  return (
    <Link href={`/tools/${slug}`} className="group flex flex-col rounded-2xl border border-divider bg-surface p-3 pb-5.5 transition-shadow hover:shadow-float md:rounded-3xl">
      <span aria-hidden className="relative flex h-57.5 overflow-hidden rounded-panel"><ToolVisual slug={slug} /></span>
      <span className="flex items-center justify-between gap-3 px-3 pt-4.5">
        <span>
          <b className="block text-h3 text-textPrimary">{tool.name}</b>
          <span className="text-body text-textSecondary">{tool.sub}</span>
        </span>
        <span aria-hidden className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-background text-primary">
          <AppIcons.arrowLeft className="h-5 w-5" />
        </span>
      </span>
    </Link>
  );
}
