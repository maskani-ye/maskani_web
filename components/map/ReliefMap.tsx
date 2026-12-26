import type { MarketCode } from "@/lib/markets";
import type { Relief } from "@/lib/map/relief";
import { cn } from "@/lib/utils";

/** ما يراه كل عرض شاشة: تكبيره، وحدود ما يظهر فيه من الأسماء حول المركز. */
export interface ReliefView { id: "s" | "m" | "l" | "xl"; z: number; box: [number, number, number, number] }

const BANNER: ReliefView[] = [
  { id: "s", z: 0.6, box: [-150, 150, -120, 130] },
  { id: "m", z: 0.8, box: [-270, 270, -120, 130] },
  { id: "l", z: 1, box: [-420, 420, -205, 215] },
  { id: "xl", z: 1, box: [-630, 630, -205, 215] },
];

interface Label { text: string; x: number; y: number; around?: boolean }

/** الأسماء التي تتّسع لها مواضعها عند هذا التكبير، بلا تراكب بينها ولا مع اسم المدينة. */
function visible(map: Relief, cityId: number, scale: number, view: ReliefView, name: string): Label[] {
  const city = map.cities[cityId];
  const pin = [(city.p[0] - city.c[0]) * scale * view.z, (city.p[1] - city.c[1]) * scale * view.z];
  const all: [string, number, number, number, boolean][] = [
    ...map.names.filter((n) => n[4] !== cityId && n[0] !== name).map((n): [string, number, number, number, boolean] => [n[0], n[1], n[2], n[3], false]),
    ...Object.entries(map.cities).filter(([id, c]) => Number(id) !== cityId && c.l && c.n).map(([, c]): [string, number, number, number, boolean] => [c.n!, c.l![0], c.l![1], c.l![2], false]),
    ...map.around.map((n): [string, number, number, number, boolean] => [n[0], n[1], n[2], Infinity, true]),
  ];
  const placed: { x: number; y: number; w: number }[] = [];
  const out: Label[] = [];
  for (const [text, lx, ly, room, around] of all) {
    const x = (lx - city.c[0]) * scale * view.z, y = (ly - city.c[1]) * scale * view.z;
    const w = text.length * 4.2 + 6;
    if (room * scale * view.z <= w) continue;
    if (x - w < view.box[0] || x + w > view.box[1] || y < view.box[2] || y > view.box[3]) continue;
    if (Math.abs(x - pin[0]) < 78 + w && y - pin[1] > -84 && y - pin[1] < 26) continue;
    if (placed.some((p) => p.w !== undefined && Math.abs(p.x - x) < p.w + w && Math.abs(p.y - y) < 20)) continue;
    placed.push({ x, y, w });
    out.push({ text, x: Math.round(x / view.z), y: Math.round(y / view.z), around });
  }
  return out;
}

/**
 * الخريطة البارزة: دولة بألواحها البيضاء على البحر، والمدينة المختارة ترتفع
 * بلون العلامة وعليها اسمها. الرسم ملفٌّ واحد مشترك، وهنا الموضع والأسماء.
 */
export function ReliefMap({ market, map, cityId, name, note, fit = 0.74, views = BANNER, onPick, className }: {
  market: MarketCode; map: Relief; cityId: number; name: string; note?: string;
  /** نصيب المدينة من الإطار */
  fit?: number; views?: ReliefView[];
  onPick?: (id: number) => void; className?: string;
}) {
  const city = map.cities[cityId];
  if (!city) return null;
  const file = `/map/relief-${market}.svg`;
  const s = Math.round(city.s * fit * 100) / 100;
  const at = `scale(${s}) translate(${-city.c[0]} ${-city.c[1]})`;
  const plates = Object.keys(map.cities).filter((id) => Number(id) !== cityId);
  return (
    <div className={cn("relief", className)} role="img" aria-label={`${name} على الخريطة`}>
      <div className="relief-at" aria-hidden>
        <svg width="1" height="1">
          <g transform={at} className="relief-move">
            {[46, 28, 12].map((w, i) => (
              <g key={w} fill="none" className="stroke-surface" strokeLinejoin="round" strokeWidth={w} opacity={[0.16, 0.22, 0.36][i]}>
                <use href={`${file}#rest`} /><use href={`${file}#land`} />
              </g>
            ))}
            <use href={`${file}#rest`} className="fill-land" />
            <use href={`${file}#land`} className="fill-surface" />
            <use href={`${file}#plates`} className="relief-plates" />
            {(onPick || market !== "ye") && plates.map((id) => (
              <use key={id} href={`${file}#c${id}`} className={cn("relief-plates", onPick && "relief-pick")} onClick={onPick ? () => onPick(Number(id)) : undefined} />
            ))}
          </g>
          <g className="relief-rise" key={cityId}>
            <g transform={at}>
              {[5, 4, 3, 2, 1, 0].map((k) => <use key={k} href={`${file}#c${cityId}`} className="fill-primaryDark" transform={`translate(0 ${(k * 2.4) / s})`} />)}
              <use href={`${file}#c${cityId}`} className="fill-primary" transform={`translate(0 ${-3 / s})`} />
            </g>
          </g>
          {views.map((v) => (
            <g key={v.id} className={`relief-names relief-${v.id}`}>
              {visible(map, cityId, s, v, name).map((l) => <text key={l.text} x={l.x} y={l.y} dy=".35em" className={l.around ? "relief-around" : undefined}>{l.text}</text>)}
            </g>
          ))}
          <foreignObject x={(city.p[0] - city.c[0]) * s} y={(city.p[1] - city.c[1]) * s} width="1" height="1" className="overflow-visible">
            <div className="relief-pin"><i /><b>{name}{note && <small>{note}</small>}</b></div>
          </foreignObject>
        </svg>
      </div>
    </div>
  );
}
