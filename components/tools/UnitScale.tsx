import { metresPerPixel, STREET_NOTE, StreetImage, type StreetZoom } from "@/components/tools/Street";
import { GLOBAL_UNITS, smart, unitFamily, unitLabel, unitsOfCountry, type AreaUnit } from "@/lib/areaUnits";
import { cn, cssVars } from "@/lib/utils";

/** كيف تُسمّى ثلاثة من العائلة الواحدة. */
const TRIO: Record<string, string> = { القصبة: "ثلاث قصبات، ثلاث مساحات", اللبنة: "ثلاث لبن، ثلاث مساحات", الدونم: "ثلاثة دونمات، ثلاث مساحات" };

/** الوحدة ومعها اثنتان تُقارَن بهما: من عائلتها أوّلاً، ثم من بلدها، ثم الأقرب إليها حجمًا. */
function trio(u: AreaUnit): AreaUnit[] {
  const pool = [...(u.country === "*" ? [] : unitsOfCountry(u.country)), ...GLOBAL_UNITS].filter((x) => x.key !== u.key && Math.abs(x.m2 - u.m2) > 0.01);
  const far = (x: AreaUnit) => Math.abs(Math.log(x.m2 / u.m2));
  const rank = (x: AreaUnit) => (unitFamily(x) === unitFamily(u) ? 0 : x.country === u.country ? 10 : 20) + far(x);
  return [u, ...pool.filter((x) => far(x) < 4).sort((a, b) => rank(a) - rank(b)).slice(0, 2)].sort((a, b) => (a.key === u.key ? -1 : b.key === u.key ? 1 : b.m2 - a.m2));
}

/** مربعات بمقياس واحد على شارع حقيقي. */
export function UnitScale({ unit }: { unit: AreaUnit }) {
  const units = trio(unit);
  const widest = Math.sqrt(Math.max(...units.map((x) => x.m2)));
  const zoom = ([21, 20, 18, 16, 14] as StreetZoom[]).find((z) => widest / metresPerPixel(z) <= 230) ?? 14;
  const family = unitFamily(unit);
  const same = units.length === 3 && units.every((x) => unitFamily(x) === family);
  /** «الإبي» داخل عائلتها، والاسم كاملاً خارجها */
  const short = (x: AreaUnit) => (same ? unitLabel(x).replace(`${family} `, "") : unitLabel(x));
  return (
    <section className="relative min-h-units overflow-hidden rounded-3xl bg-mapLand">
      <StreetImage zoom={zoom} alt={`${unitLabel(unit)} بمقياسها على شارع في إب`} className={zoom === 21 ? "ml-[-530px] mt-[-590px]" : "ml-[-800px] mt-[-450px]"} />
      <ul dir="ltr" className="absolute inset-x-0 bottom-[calc(50%-50px)] flex items-end justify-center gap-12 max-sm:scale-[.84]">
        {units.map((x) => (
          <li key={x.key} className="relative flex min-w-15 justify-center">
            <i aria-hidden className={cn("h-[var(--s)] w-[var(--s)] rounded-plot border-2.5 border-gold", x.key === unit.key ? "bg-gold/[.55]" : "bg-gold/30")} style={cssVars({ s: `${Math.max(4, Math.round(Math.sqrt(x.m2) / metresPerPixel(zoom)))}px` })} />
            <span dir="rtl" className="absolute left-1/2 top-[calc(100%+16px)] -translate-x-1/2 whitespace-nowrap rounded-card bg-surface px-3.5 py-1.5 text-center shadow-float">
              <b className="block text-body font-bold leading-snug text-textPrimary">{short(x)}</b>
              <span className="text-caption text-textSecondary">{smart(x.m2)} م²</span>
            </span>
          </li>
        ))}
      </ul>
      <span className="absolute right-4 top-4 rounded-full bg-primary px-5 py-2.5 text-body font-semibold text-onPrimary">{same ? TRIO[family] ?? "ثلاث مساحات باسم واحد" : "بمقياسها الحقيقي على شارع في إب"}</span>
      <span className="absolute bottom-2 left-3 text-tiny text-textSecondary">{STREET_NOTE}</span>
    </section>
  );
}
