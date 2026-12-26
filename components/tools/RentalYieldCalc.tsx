"use client";

import { CalcField, CalcLayout, Result, ResultRow, useCalc, whole } from "./calc-ui";
import { cssVars } from "@/lib/utils";

const YEARS = Array.from({ length: 10 }, (_, i) => (i + 1) * 3);
const yearsWord = (n: number) => (n === 1 ? "سنة" : n === 2 ? "سنتين" : `${n} ${n < 11 ? "سنوات" : "سنة"}`);

// العائد الإيجاري: كم يجمع الدخل الصافي من ثمن العقار سنةً بعد سنة.
export default function RentalYieldCalc() {
  const c = useCalc({
    price: { min: 1000000, max: 150000000, step: 500000, start: 24000000, money: true },
    rent: { min: 0, max: 1000000, step: 5000, start: 150000, money: true },
    costs: { min: 0, max: 5000000, step: 10000, start: 200000, money: true },
  });
  const price = c.value("price");
  const yearly = c.value("rent") * 12;
  const net = Math.max(0, yearly - c.value("costs"));
  const percent = (n: number) => (price ? (n / price) * 100 : 0).toFixed(1);
  const back = net ? Math.round(price / net) : 0;
  // سقف الرسم: يعلو خطّ الثمن دائماً، ويتّسع لما يجمعه في 30 سنة
  const top = Math.max(1.35, Math.min(2.2, price ? (30 * net) / price : 0) * 1.05);

  return (
    <CalcLayout
      fields={
        <>
          <CalcField label="سعر شراء العقار" currency={c.currency} onCurrency={c.setCurrency} {...c.field("price")} />
          <CalcField label="الإيجار الشهري" unit={c.symbol} {...c.field("rent")} />
          <CalcField label="المصاريف السنوية" hint="صيانة، أشهر شغور، إدارة" unit={c.symbol} {...c.field("costs")} />
        </>
      }
    >
      <Result label="العائد الصافي" value={percent(net)} unit="%"
        note={`${back ? `يستردّ ثمنه خلال ${yearsWord(back)} تقريبًا` : "لا يحقق دخلًا بعد المصاريف"}، والإجمالي قبل المصاريف ${percent(yearly)}%`}
        visual={
          <div className="relative flex flex-1 flex-col">
            <div className="relative flex flex-1 items-end justify-between border-b border-surface/40">
              {YEARS.map((y) => {
                const gained = price ? (y * net) / price : 0;
                return (
                  <span key={y} title={`بعد ${y} سنة: ${whole(gained * price)} ${c.symbol}`} className="flex h-full w-[9%] items-end justify-center">
                    <i className={`h-[var(--h)] w-6 max-w-full rounded-t-md transition-[height] duration-300 ${gained >= 1 ? "bg-gold" : "bg-tide"}`} style={cssVars({ h: `${Math.min(100, Math.max(1, (gained / top) * 100)).toFixed(1)}%` })} />
                  </span>
                );
              })}
              <span className="absolute inset-x-0 bottom-[var(--b)] border-t-1.5 border-dashed border-surface" style={cssVars({ b: `${(100 / top).toFixed(1)}%` })}>
                <b className="absolute bottom-1 right-0 text-caption font-bold">ثمن العقار</b>
              </span>
            </div>
            <p className="flex items-center justify-between pt-1.5 text-caption text-onDark"><span>بعد 3 سنوات</span><span>بعد 30 سنة</span></p>
          </div>
        }>
        <ResultRow label="الإيجار السنوي" value={whole(yearly)} unit={c.symbol} />
        <ResultRow label="صافي الدخل السنوي" value={whole(net)} unit={c.symbol} />
      </Result>
    </CalcLayout>
  );
}
