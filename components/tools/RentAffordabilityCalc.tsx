"use client";

import { useEffect, useState } from "react";
import { CalcField, CalcLayout, Result, ResultRow, useCalc, whole } from "./calc-ui";
import { Dial } from "./ToolCard";
import { Grid, Section } from "@/components/layout/PageShell";
import PropertyCard, { type PropertyCardData } from "@/components/properties/PropertyCard";
import { Tag } from "@/components/ui/Tag";
import { useCity } from "@/context/CityContext";
import { useCountry } from "@/context/CountryContext";
import * as AppIcons from "@/lib/core/themes/app_icons";
import { api } from "@/lib/api";
import { propertyTypeName } from "@/lib/utils";
import type { PaginatedResponse } from "@/types";

type Rates = Record<string, number>;

// أقصى إيجار مريح من الدخل، وتحته شقق حقيقية تتغيّر وسومها معه.
export default function RentAffordabilityCalc() {
  const c = useCalc({
    income: { min: 50000, max: 2000000, step: 10000, start: 300000, money: true },
    ratio: { min: 10, max: 60, step: 1, start: 30 },
  });
  const income = c.value("income");
  const ratio = Math.min(100, c.value("ratio"));
  const limit = (income * ratio) / 100;
  const tip = ratio > 35 ? "نسبة مرتفعة. قد يضيق عليك أي مصروف مفاجئ." : ratio < 20 ? "نسبة مريحة، ويبقى لك متّسع للادخار." : "نسبة متوازنة لأغلب الأسر.";

  return (
    <>
      <CalcLayout
        fields={
          <>
            <CalcField label="دخلك الشهري" currency={c.currency} onCurrency={c.setCurrency} {...c.field("income")} />
            <CalcField label="نسبة الإنفاق على السكن" hint="الشائع ألا تتجاوز 30%" unit="%" {...c.field("ratio")} />
            <p className="flex items-center gap-3 rounded-panel bg-background p-5 text-label text-primary"><AppIcons.infoCircle aria-hidden className="h-6 w-6 shrink-0" />{tip}</p>
          </>
        }
      >
        <Result label="أقصى إيجار شهري مريح" value={whole(limit)} unit={c.symbol} note={`${whole(limit * 12)} ${c.symbol} في السنة`}
          visual={
            <Dial percent={ratio} inner={146 / 210} hole="fill-primary" className="m-auto h-52.5 w-52.5 text-surface/20">
              <b className="text-dial text-onPrimary">{Math.round(ratio)}%</b>
              <span className="text-caption text-onDark">للسكن</span>
            </Dial>
          }>
          <ResultRow label="الإيجار" value={whole(limit)} unit={c.symbol} swatch="bg-gold" />
          <ResultRow label="يبقى لك" value={whole(income - limit)} unit={c.symbol} swatch="bg-surface/30" />
        </Result>
      </CalcLayout>
      <WithinReach limit={limit} currency={c.currency} />
    </>
  );
}

/** شقق معروضة للإيجار الشهري في مدينة الزائر، ووسمها يقول أهي ضمن حدّه. */
function WithinReach({ limit, currency }: { limit: number; currency: string }) {
  const { code, country } = useCountry();
  const { cityId } = useCity();
  const [homes, setHomes] = useState<PropertyCardData[]>([]);
  const [rates, setRates] = useState<Rates>({});

  useEffect(() => {
    if (!code) return;
    let on = true;
    api.get<PaginatedResponse<PropertyCardData>>("/properties/", { params: { offset: 0, limit: 12, country: code, city: cityId || undefined, offer_type: "rent_monthly", ordering: "price" } })
      .then(({ data }) => { if (on) setHomes(data.results.filter((p) => Number(p.price) > 0).slice(0, 4)); })
      .catch(() => { if (on) setHomes([]); });
    return () => { on = false; };
  }, [code, cityId]);

  useEffect(() => {
    api.get<{ rates: { code: string; rate_to_usd: string }[] }>("/settings/exchange-rates/")
      .then(({ data }) => setRates({ USD: 1, ...Object.fromEntries(data.rates.map((r) => [r.code, Number(r.rate_to_usd)])) }))
      .catch(() => {});
  }, []);

  if (!homes.length) return null;
  const cities = new Set(homes.map((p) => p.city_name));
  const place = cities.size === 1 ? homes[0].city_name : country?.name_ar;
  /** سعر العقار بعملة الدخل، أو لا شيء إن لم يُعرف الصرف */
  const inIncome = (p: PropertyCardData) => {
    const from = p.currency || currency;
    if (from === currency) return Number(p.price);
    return rates[from] && rates[currency] ? (Number(p.price) * rates[from]) / rates[currency] : null;
  };

  return (
    <Section className="mb-4" title={`${homes.every((p) => propertyTypeName(p.property_type) === "شقة") ? "شقق" : "مساكن"} معروضة الآن في ${place}`} href={`/${code.toLowerCase()}/properties`} linkLabel="كل العقارات">
      <Grid cols={4}>
        {homes.map((p) => {
          const price = inIncome(p);
          return <PropertyCard key={p.id} property={p} photo="short" specs={false} badge={price != null && <Tag tone={price <= limit ? "gold" : "surface"} className="h-8.5 px-3.5 text-caption text-textPrimary">{price <= limit ? "ضمن حدّك" : "فوق حدّك"}</Tag>} />;
        })}
      </Grid>
    </Section>
  );
}
