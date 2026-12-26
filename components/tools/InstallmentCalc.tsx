"use client";

import { CalcField, CalcLayout, Result, ResultRow, Swatch, useCalc, whole } from "./calc-ui";

/** «3 سنوات» حين تكتمل، وإلا بالأشهر. */
const duration = (months: number) => {
  const y = months / 12;
  if (months % 12) return `${months} ${months > 2 && months < 11 ? "أشهر" : months > 10 ? "شهرًا" : "شهر"}`;
  return y === 1 ? "سنة" : y === 2 ? "سنتين" : `${y} ${y > 10 ? "سنة" : "سنوات"}`;
};

// البيع بالتقسيط المباشر: نسبة ربح ثابتة على المتبقّي، لا فائدة مركّبة.
export default function InstallmentCalc() {
  const c = useCalc({
    price: { min: 1000000, max: 150000000, step: 500000, start: 30000000, money: true },
    down: { min: 0, max: 100000000, step: 500000, start: 9000000, money: true },
    months: { min: 1, max: 120, step: 1, start: 36 },
    rate: { min: 0, max: 30, step: 1, start: 5 },
  });
  const months = Math.min(120, Math.max(1, Math.round(c.value("months"))));
  const rest = Math.max(0, c.value("price") - c.value("down"));
  const profit = (((rest * c.value("rate")) / 100) * months) / 12;
  const due = rest + profit;
  const forProfit = due ? Math.round((months * profit) / due) : 0;

  return (
    <CalcLayout
      fields={
        <>
          <CalcField label="السعر الكلّي للعقار" currency={c.currency} onCurrency={c.setCurrency} {...c.field("price")} />
          <CalcField label="الدفعة المقدّمة" hint="كلّما زادت قلّ القسط" unit={c.symbol} {...c.field("down")} />
          <CalcField label="عدد الأشهر" unit="شهرًا" {...c.field("months")} />
          <CalcField label="نسبة الربح السنوية" hint="اتركها 0 للتقسيط بلا زيادة" unit="%" {...c.field("rate")} />
        </>
      }
    >
      <Result label="القسط الشهري" value={whole(due / months)} unit={c.symbol} note={`على مدى ${duration(months)}`}
        visual={
          <>
            <div aria-hidden className="m-auto grid w-full max-w-search grid-cols-12 gap-1.5">
              {Array.from({ length: months }, (_, i) => <i key={i} className={`aspect-square rounded-[7px] ${i >= months - forProfit ? "bg-gold" : "bg-surface"}`} />)}
            </div>
            <p className="mt-3.5 flex flex-wrap items-center gap-x-4.5 text-caption text-onDarkHigh">
              <span className="inline-flex items-center gap-2"><Swatch className="bg-surface" />شهر من ثمن العقار</span>
              <span className="inline-flex items-center gap-2"><Swatch className="bg-gold" />شهر يعادل حصّة الربح</span>
            </p>
          </>
        }>
        <ResultRow label="المتبقّي بعد المقدّمة" value={whole(rest)} unit={c.symbol} />
        <ResultRow label="الربح المضاف" value={whole(profit)} unit={c.symbol} />
        <ResultRow label="إجمالي الأقساط" value={whole(due)} unit={c.symbol} />
      </Result>
    </CalcLayout>
  );
}
