import type { MouseEvent, PointerEvent } from "react";
import Image from "next/image";
import { MARKETS, type MarketCode } from "@/lib/markets";
import { MARKET_SHAPES } from "@/lib/map/markets";
import * as AppIcons from "@/lib/core/themes/app_icons";
import { cn } from "@/lib/utils";

const FILE = "/map/markets.svg";

/** رابط السوق في القائمة وعلى الخريطة: النقر يختار، والمرور يلوّن الموضعين معًا. */
export interface MarketLinkProps {
  href: string;
  onClick: (e: MouseEvent) => void;
  onPointerEnter: (e: PointerEvent) => void;
  onPointerLeave: () => void;
}

/**
 * خريطة الأسواق: ستّ دول بيضاء على البحر، والمختارة ترتفع بلون العلامة وعليها
 * مدنها وصورة منها. تُختار بالنقر على أرضها أو اسمها، ومرور المؤشّر يلوّنها فقط:
 * لو اختار المرورُ لتبدّل الاختيار في الطريق إلى زرّ الدخول.
 */
export function MarketsMap({ active, over, names, lang, linkOf }: {
  active: MarketCode;
  /** ما يمرّ عليه المؤشّر، هنا أو في القائمة */
  over: MarketCode | null;
  names: Record<string, string>; lang: "ar" | "en"; linkOf: (code: MarketCode) => MarketLinkProps;
}) {
  // الأرض والاسم رابط واحد، والقائمة هي طريق لوحة المفاتيح.
  const link = (m: MarketCode) => ({ ...linkOf(m), tabIndex: -1 });

  return (
    <div className="markets-map" data-active={active} aria-hidden>
      <svg width="1440" height="900" viewBox="0 0 1440 900">
        <g fill="none" className="stroke-surface" strokeLinejoin="round">
          {[54, 32, 14].map((w, i) => <use key={w} href={`${FILE}#shore`} strokeWidth={w} opacity={[0.16, 0.22, 0.36][i]} />)}
        </g>
        <use href={`${FILE}#rest`} className="fill-land stroke-land" />
        {MARKETS.map((m) => (
          <a key={m} {...link(m)}><use href={`${FILE}#${m}`} className={cn("markets-plate", m === active && "opacity-0")} data-over={m === over || undefined} /></a>
        ))}
        {MARKETS.map((m) => {
          const { name, cities } = MARKET_SHAPES[m];
          return (
            <g key={m}>
              <a {...link(m)}><text x={name[0]} y={name[1]} className={cn("markets-name", `markets-name-${m}`, m === active && "opacity-0")}>{names[m]}</text></a>
              <g className="markets-active" data-on={m === active || undefined}>
                <use href={`${FILE}#${m}`} className="markets-slab" />
                {cities.map(([x, y, text, side]) => (
                  <g key={text.en}>
                    <circle cx={x} cy={y} r="4.5" className="fill-gold stroke-primary" strokeWidth="2" />
                    <text x={side === "right" ? x + 10 : x - 10} y={y + 5} textAnchor={side === "right" ? "start" : "end"} direction="ltr" className="markets-city">{text[lang]}</text>
                  </g>
                ))}
              </g>
            </g>
          );
        })}
      </svg>
      {MARKETS.map((m) => {
        const { at: [x, y], caption } = MARKET_SHAPES[m].photo;
        return (
          <svg key={m} width="1" height="1" className="markets-photo" data-on={m === active || undefined}>
            <foreignObject x={x} y={y} width="196" height="150" className="overflow-visible">
              <figure>
                <Image src={`/photos/market-${m}.webp`} alt="" width={364} height={200} loading="lazy" className="h-25 w-full object-cover" />
                <figcaption className="flex items-center gap-1 px-1 pb-0.5 pt-1.5 text-micro font-semibold">
                  <AppIcons.mapPoint weight="Bold" className="h-4 w-4 shrink-0 text-gold" />{caption[lang]}
                </figcaption>
              </figure>
            </foreignObject>
          </svg>
        );
      })}
    </div>
  );
}
