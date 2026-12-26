"use client";

import { CalcField, CalcLayout, Result, Swatch, useCalc, whole } from "./calc-ui";
import { PARTS } from "./ToolCard";
import { cn, cssVars } from "@/lib/utils";

// تكلفة البناء: الأسعار يكتبها المستخدم لأنها تتقلّب وتختلف بالمنطقة.
export default function ConstructionCostCalc() {
  const c = useCalc({
    area: { min: 20, max: 1000, step: 10, start: 200 },
    shell: { min: 0, max: 300000, step: 1000, start: 60000, money: true },
    finish: { min: 0, max: 300000, step: 1000, start: 45000, money: true },
    extras: { min: 0, max: 10000000, step: 50000, start: 1500000, money: true },
    spare: { min: 0, max: 30, step: 1, start: 12 },
  });
  const area = c.value("area");
  const parts = [area * c.value("shell"), area * c.value("finish"), c.value("extras")];
  const base = parts.reduce((a, b) => a + b, 0);
  parts.push((base * c.value("spare")) / 100);
  const total = base + parts[3];
  const share = (n: number) => (total ? (n / total) * 100 : 0);

  return (
    <CalcLayout
      fields={
        <>
          <CalcField label="مساحة البناء الكلّية" hint="مجموع مساحات كل الأدوار" unit="م²" {...c.field("area")} />
          <CalcField label="سعر متر العظم" hint="الأساسات والأعمدة والأسقف" currency={c.currency} onCurrency={c.setCurrency} {...c.field("shell")} />
          <CalcField label="سعر متر التشطيب" hint="البلاط والدهان والأبواب والكهرباء" unit={c.symbol} {...c.field("finish")} />
          <CalcField label="بنود إضافية" hint="رخصة، خزان، سور، طاقة شمسية" unit={c.symbol} {...c.field("extras")} />
          <CalcField label="هامش الطوارئ" hint="يُنصح بـ 10 إلى 15%" unit="%" {...c.field("spare")} />
        </>
      }
    >
      <Result label="التكلفة التقديرية" value={whole(total)} unit={c.symbol} note={`${whole(area ? total / area : 0)} ${c.symbol} للمتر المربّع`}
        visual={
          <div className="flex flex-1 items-stretch gap-6.5">
            <div aria-hidden className="flex w-24 shrink-0 flex-col gap-0.75">
              {parts.map((n, i) => <i key={i} className={cn("shrink grow-[var(--w)] basis-0 rounded-segment transition-[flex-grow] duration-300", PARTS[i])} style={cssVars({ w: share(n).toFixed(2) })} />)}
            </div>
            <div className="flex flex-1 flex-col justify-between">
              {["العظم", "التشطيب", "بنود إضافية", "الطوارئ"].map((name, i) => (
                <div key={name} className={cn("flex flex-1 flex-col justify-center", i > 0 && "border-t border-surface/[.18]")}>
                  <p className="flex items-center justify-between text-body">
                    <span className="flex items-center gap-2.5 text-onDarkHigh"><Swatch className={PARTS[i]} />{name}</span>
                    <span className="text-onDark">{`${share(parts[i]).toFixed(1)}%`}</span>
                  </p>
                  <p className="text-h3">{whole(parts[i])} <span className="text-caption font-medium text-onDark">{c.symbol}</span></p>
                </div>
              ))}
            </div>
          </div>
        } />
    </CalcLayout>
  );
}
