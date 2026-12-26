"use client";

import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { BrowseBar } from "@/components/browse/BrowseBar";
import { PhotoHalf } from "@/components/cards/PhotoCta";
import { JsonLd } from "@/components/JsonLd";
import { Grid, PageShell } from "@/components/layout/PageShell";
import Link from "@/components/nav/MarketLink";
import { ReportCard } from "@/components/reports/ReportCard";
import { RulesBand } from "@/components/reports/RulesBand";
import { Button } from "@/components/ui/Button";
import { buttonClass } from "@/components/ui/buttonClass";
import { useCity } from "@/context/CityContext";
import { api, getErrorMessage } from "@/lib/api";
import * as AppIcons from "@/lib/core/themes/app_icons";
import { breadcrumbList, sectionLabel } from "@/lib/seo";
import { cn, formatNumber } from "@/lib/utils";
import type { FraudReport, FraudType, PaginatedResponse } from "@/types";

const KINDS: { value: FraudType | ""; label: string }[] = [
  { value: "", label: "الكل" }, { value: "deposit_theft", label: "عربون" }, { value: "fake_photos", label: "صور" },
  { value: "fake_owner", label: "انتحال" }, { value: "forged_documents", label: "وثائق" },
];
const PAGE = 20;
/** البحث باسم أو رقم يظهر حين تكثر البلاغات */
const MANY = 8;

export default function ReportsListClient() {
  const { cityId, cityName, setCity } = useCity();
  const [reports, setReports] = useState<FraudReport[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [kind, setKind] = useState<FraudType | "">("");
  const [query, setQuery] = useState("");
  const [search, setSearch] = useState("");
  const [here, setHere] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setSearch(query.trim()), 400);
    return () => clearTimeout(t);
  }, [query]);

  const load = useCallback(async (offset: number) => {
    setLoading(true);
    try {
      const params = { offset, limit: PAGE, ...(kind && { fraud_type: kind }), ...(search && { search }), ...(here && cityId && { city: cityId }) };
      const { data } = await api.get<PaginatedResponse<FraudReport>>("/reports/", { params });
      setReports((prev) => (offset ? [...prev, ...data.results] : data.results));
      setTotal(data.count);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [kind, search, here, cityId]);
  useEffect(() => { load(0); }, [load]);

  const filtered = !!kind || !!search || here;
  return (
    <PageShell
      title="اقرأ قبل أن تدفع"
      lead="بلاغات يكتبها المستخدمون ويصوّتون عليها."
      extra={(total > MANY || query) && <div className="xl:max-w-headline"><BrowseBar value={query} onChange={setQuery} placeholder="ابحث باسم أو رقم هاتف" chips={cityId ? [{ key: "city", label: `في ${cityName}`, active: here }] : undefined} onChip={() => setHere((v) => !v)} /></div>}
    >
      <JsonLd data={breadcrumbList([{ name: "الرئيسية", path: "/" }, { name: sectionLabel("reports"), path: "/reports" }])} />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div role="group" aria-label="نوع البلاغ" className="flex flex-wrap gap-2">
          {KINDS.map((k) => (
            <button key={k.value || "all"} type="button" aria-pressed={k.value === kind} onClick={() => setKind(k.value)}
              className={cn("min-h-13 rounded-full px-5.5 text-body font-semibold transition-colors", k.value === kind ? "bg-primary text-onPrimary" : "bg-surface text-textPrimary hover:bg-primary-50")}>
              {k.label}
            </button>
          ))}
        </div>
        <Link href="/reports/create" className={buttonClass({ variant: "gold" })}><AppIcons.shieldWarning className="h-5 w-5" /> ارفع بلاغًا</Link>
      </div>

      {loading && !reports.length ? (
        <Grid cols={2}>{[1, 2, 3, 4].map((i) => <div key={i} aria-hidden className="h-52.5 animate-pulse rounded-3xl bg-divider" />)}</Grid>
      ) : reports.length ? (
        <>
          <Grid cols={2}>{reports.map((r) => <ReportCard key={r.id} report={r} />)}</Grid>
          {reports.length < total && <Button variant="soft" className="self-center" loading={loading} onClick={() => load(reports.length)}>{`أظهر المزيد، بقي ${formatNumber(total - reports.length)}`}</Button>}
        </>
      ) : (
        <Grid cols={2}>
          <PhotoHalf dark photo="plans" title={filtered ? "لا بلاغ من هذا النوع" : "لا بلاغات منشورة بعد"} text="إن طُلب منك عربون قبل المعاينة، أو وجدت العقار غير الذي في الصور، فأخبر غيرك." cta="ارفع بلاغًا" href="/reports/create" />
          {filtered
            ? <PhotoHalf photo="green" title="انظر في كل البلاغات" text="قد يكون ما تبحث عنه مسجّلًا بنوع آخر أو في مدينة أخرى." cta="كل البلاغات" onClick={() => { setKind(""); setQuery(""); setHere(false); setCity(cityId, cityName); }} />
            : <PhotoHalf photo="green" title="تتصفّح عقارًا الآن؟" text="راسل صاحبه من مسكني، فتبقى محادثتكما محفوظة إن احتجتها." cta="العقارات" href="/properties" />}
        </Grid>
      )}
      <RulesBand />
    </PageShell>
  );
}
