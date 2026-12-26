import { metresPerPixel, STREET_NOTE, StreetImage } from "@/components/tools/Street";
import { Panel } from "@/components/layout/PageShell";
import { ALL_UNITS, unitLabel } from "@/lib/areaUnits";
import { cn, cssVars } from "@/lib/utils";

/** اللبن الأربع من أصغرها. القيم من المحوّل نفسه، فلا رقمان لوحدة واحدة. */
const UNITS = ALL_UNITS.filter((u) => u.key.startsWith("libnah_")).sort((a, b) => a.m2 - b.m2)
  .map((u) => ({ key: u.key, name: unitLabel(u).replace("اللبنة ال", ""), m2: u.m2 }));
const LARGEST = UNITS[UNITS.length - 1]?.m2 ?? 1;

/** مقارنة اللبن بأعمدة: طول كل عمود مساحته. */
export function UnitBars() {
  return (
    <div className="mb-1.5 mt-6 flex flex-col gap-4.5">
      {UNITS.map((u) => (
        <div key={u.key}>
          <div className="mb-1.5 flex items-center justify-between text-label text-textPrimary"><span>{u.name}</span><span>{u.m2} م²</span></div>
          <progress aria-label={`${u.name}، ${u.m2} م²`} value={u.m2} max={LARGEST} className={cn("bar bar-md", u.m2 === LARGEST && "bar-gold")} />
        </div>
      ))}
    </div>
  );
}

const STEP = 52;

/** لبنة واحدة من كل نوع بمقياسها على شارع حقيقي. */
export function UnitStreet({ className }: { className?: string }) {
  const px = (m2: number) => Math.round(Math.sqrt(m2) / metresPerPixel(21));
  return (
    <Panel className={cn("flex min-h-side flex-1 flex-col p-3 md:p-3", className)}>
      <div className="relative flex-1 overflow-hidden rounded-panel bg-mapLand">
        <StreetImage zoom={21} alt="أربع لبن مختلفة مرسومة بمقياسها على شارع في إب" className="ml-[-943px] mt-[-720px]" />
        {UNITS.map((u, i) => {
          const top = -290 + UNITS.slice(0, i).reduce((y, x) => y + px(x.m2) + STEP, 0);
          return (
            <div key={u.key} className="absolute left-1/2 top-[calc(50%+var(--y))]" style={cssVars({ y: `${top}px`, s: `${px(u.m2)}px` })}>
              <i aria-hidden className="absolute -left-32.5 top-0 h-[var(--s)] w-[var(--s)] rounded-plot border-2.5 border-gold bg-gold/[.42]" />
              <span className="absolute left-10 top-[calc(var(--s)/2-27px)] whitespace-nowrap rounded-card bg-surface px-3.5 py-1.5 shadow-e2">
                <b className="block text-body font-bold leading-[1.4] text-textPrimary">{u.name}</b>
                <span className="text-caption text-textSecondary">{u.m2} م²</span>
              </span>
            </div>
          );
        })}
        <span className="absolute bottom-2 left-3 text-tiny text-textSecondary">{STREET_NOTE}</span>
      </div>
      <p className="px-2.5 pb-1 pt-3 text-caption text-textSecondary">لبنة واحدة من كل نوع، بمقياسها الحقيقي على شارع في إب.</p>
    </Panel>
  );
}
