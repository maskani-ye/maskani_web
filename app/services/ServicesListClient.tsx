"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "@/components/nav/MarketLink";
import { api, getErrorMessage } from "@/lib/api";
import { endpoints as ep } from "@/lib/endpoints";
import type { ServiceProvider, PaginatedResponse, ServiceCategoryItem } from "@/types";
import { ServiceCard } from "@/components/services/ServiceCard";
import { Grid, PageShell } from "@/components/layout/PageShell";
import { BrowseBar } from "@/components/browse/BrowseBar";
import { PhotoHalf } from "@/components/cards/PhotoCta";
import { toast } from "sonner";
import { useCity } from "@/context/CityContext";
import { useCountry } from "@/context/CountryContext";
import { JsonLd } from "@/components/JsonLd";
import { breadcrumbList, sectionLabel } from "@/lib/seo";
import { useAuth } from "@/context/AuthContext";
import { Tiles } from "@/components/ui/Choice";
import { Button } from "@/components/ui/Button";
import { getServiceIcon } from "@/lib/serviceIcons";
import * as AppIcons from "@/lib/core/themes/app_icons";
import { formatNumber } from "@/lib/utils";

/** حقل البحث يظهر حين يكثر المزوّدون */
const MANY = 8;
const MORE = "more";
/** أكثر ما يُطلب أولاً، والبقية بترتيب اللوحة خلف «المزيد» */
const FIRST = ["مقاول", "مهندس معماري", "كهربائي", "سباك", "فني تكييف", "دهان", "صيانة عامة"];
const rank = (name: string) => (FIRST.indexOf(name) + 1 || FIRST.length + 1);

export default function ServicesPage() {
  const { user } = useAuth();
  const { cityId, cityName, setCity } = useCity();
  // كل قائمة محصورة بدولة الزائر: سوق واحد في الشاشة لا خليط أسواق.
  const { code: countryCode, country } = useCountry();
  const [providers, setProviders] = useState<ServiceProvider[]>([]);
  const [loading, setLoading] = useState(true);
  const [categories, setCategories] = useState<ServiceCategoryItem[]>([]);
  const [filters, setFilters] = useState({ category: "", search: "" });
  const [total, setTotal] = useState(0);
  const [query, setQuery] = useState("");
  const [all, setAll] = useState(false);

  useEffect(() => {
    // التصنيفات من المرجع المُدار (نفس مصدر التطبيق) — نفلتر بالمعرّف (id).
    api.get<PaginatedResponse<ServiceCategoryItem> | ServiceCategoryItem[]>(ep.serviceCategories)
      .then((r) => setCategories(Array.isArray(r.data) ? r.data : r.data.results ?? []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    const t = setTimeout(() => setFilters((p) => (p.search === query ? p : { ...p, search: query })), 400);
    return () => clearTimeout(t);
  }, [query]);

  const fetchProviders = useCallback(async () => {
    setLoading(true);
    try {
      const params: Record<string, string> = { offset: "0", limit: "20" };
      Object.entries(filters).forEach(([k, v]) => { if (v) params[k] = v; });
      if (cityId) params.city = cityId;
      if (countryCode) params.country = countryCode;
      const { data } = await api.get<PaginatedResponse<ServiceProvider>>("/services/", { params });
      setProviders(data.results);
      setTotal(data.count ?? data.results.length);
    } catch (err) { toast.error(getErrorMessage(err)); }
    finally { setLoading(false); }
  }, [filters, cityId, countryCode]);

  useEffect(() => { fetchProviders(); }, [fetchProviders]);

  const sorted = [...categories].sort((a, b) => rank(a.name_ar) - rank(b.name_ar));
  const more = !all && sorted.length > 8 && !sorted.slice(7).some((c) => String(c.id) === filters.category);
  const shown = more ? sorted.slice(0, 7) : sorted;
  const active = categories.find((c) => String(c.id) === filters.category);
  const where = cityName || country?.name_ar || "";
  const ask = <PhotoHalf dark photo="electric" title="لا تعرف من تختار؟" text="انشر ما تحتاجه مرة واحدة، ويقدّم المزوّدون عروضهم لك." cta="اطلب خدمة" href="/jobs/create" />;
  const join = user?.is_service_provider
    ? <PhotoHalf photo="worker" title="خدمتك على مسكني" text="حدّث بياناتك وأعمالك، وتابع ما يصلك من طلبات." cta="إدارة خدمتي" href="/services/my" />
    : <PhotoHalf photo="worker" title="تعمل في البناء أو الصيانة؟" text="أضف خدمتك، وتصلك الطلبات في تخصصك." cta="أضف خدمتك" href="/services/my" />;

  return (
    <PageShell
      title="من تحتاج اليوم؟"
      lead="اختر التخصص، وشاهد من يعمل في مدينتك."
      extra={(total > MANY || query) && (
        <div className="xl:max-w-headline">
          <BrowseBar value={query} onChange={setQuery} placeholder="مقاول، كهربائي، مكتب هندسي" />
        </div>
      )}
    >
      <JsonLd data={breadcrumbList([{ name: "الرئيسية", path: "/" }, { name: sectionLabel("services"), path: "/services" }])} />

      <Tiles
        label="التخصصات"
        surface
        tall="xl"
        cols={more ? 8 : 6}
        options={[...shown.map((c) => ({ value: String(c.id), label: c.name_ar, Icon: getServiceIcon(c.icon) })), ...(more ? [{ value: MORE, label: "المزيد", Icon: AppIcons.widget }] : [])]}
        value={filters.category}
        onChange={(id) => (id === MORE ? setAll(true) : setFilters((p) => ({ ...p, category: p.category === id ? "" : id })))}
      />

      {loading ? (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3" aria-hidden>
          {Array.from({ length: 3 }).map((_, i) => <div key={i} className="h-80 animate-pulse rounded-3xl bg-divider" />)}
        </div>
      ) : providers.length === 1 ? (
        <Grid cols={2}>
          <ServiceCard provider={providers[0]} person />
          <div className="flex flex-col gap-5">{ask}{join}</div>
        </Grid>
      ) : (
        <>
          {providers.length > 0 ? (
            <>
              <h2 className="text-h2 text-textPrimary">{formatNumber(total)} {total === 2 || total > 10 ? "مزوّد خدمة" : "مزوّدي خدمات"} في {where}</h2>
              <Grid cols={3}>
                {providers.map((p) => <ServiceCard key={p.id} provider={p} person />)}
              </Grid>
            </>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-divider bg-surface p-6">
              <div>
                <h2 className="text-h2 text-textPrimary">لا أحد {active ? `في تخصص ${active.name_ar}` : "هنا"} بعد{where ? ` في ${where}` : ""}</h2>
                <p className="mt-1 text-body text-textSecondary">انشر طلبك ليصل إلى كل مزوّد جديد، أو وسّع البحث إلى بقية المدن.</p>
              </div>
              {cityId && <Button variant="soft" onClick={() => setCity("", "")}>كل المدن</Button>}
            </div>
          )}
          <Grid cols={2}>{ask}{join}</Grid>
        </>
      )}
    </PageShell>
  );
}
