"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import { useRouter } from "next/navigation";
import { api, getErrorMessage } from "@/lib/api";
import { endpoints } from "@/lib/endpoints";
import { RequestCard } from "@/components/requests/RequestCard";
import type { ClientRequest, PaginatedResponse, PropertyTypeItem } from "@/types";
import { Select } from "@/components/ui/Select";
import { PageShell } from "@/components/layout/PageShell";
import { RequestsTabs } from "@/components/layout/RequestsTabs";
import { FilterChips } from "@/components/browse/BrowseBar";
import { OpenRequests } from "@/components/requests/OpenRequests";
import { useAuthGate } from "@/context/AuthGate";
import { useCity } from "@/context/CityContext";
import { useCountry } from "@/context/CountryContext";
import { JsonLd } from "@/components/JsonLd";
import { breadcrumbList, sectionLabel } from "@/lib/seo";
import { toast } from "sonner";

const OFFERS = [
  { value: "sale", label: "للشراء" }, { value: "rent_monthly", label: "إيجار شهري" },
  { value: "rent_yearly", label: "إيجار سنوي" }, { value: "rent_daily", label: "إيجار يومي" },
];

export default function RequestsPage() {
  const { requireAuth } = useAuthGate();
  const { cityId, cityName, setCity } = useCity();
  // كل قائمة محصورة بدولة الزائر: سوق واحد في الشاشة لا خليط أسواق.
  const { code: countryCode, country } = useCountry();
  const router = useRouter();
  const [requests, setRequests] = useState<ClientRequest[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({ property_type: "", offer_type: "" });

  // الأنواع من الجدول الذي تديره اللوحة — نفس مصدر نموذج النشر، فلا ينحرف
  // ما يستطيع الباحث فلترته عمّا يستطيع الناشر عرضه.
  const [propertyTypes, setPropertyTypes] = useState<PropertyTypeItem[]>([]);

  useEffect(() => {
    api
      .get<{ results: PropertyTypeItem[] }>(endpoints.propertyTypes, { params: { limit: 100 } })
      .then(({ data }) => setPropertyTypes(data.results ?? []))
      .catch(() => setPropertyTypes([]));
  }, []);

  const propertyTypeOpts = useMemo(
    () => [
      { value: "any", label: "أي نوع" },
      ...propertyTypes.map((p) => ({ value: p.slug, label: p.name_ar })),
    ],
    [propertyTypes]
  );

  const fetchRequests = useCallback(async () => {
    setLoading(true);
    try {
      const params: Record<string, string> = { offset: "0", limit: "20" };
      Object.entries(filters).forEach(([k, v]) => { if (v) params[k] = v; });
      if (cityId) params.city = cityId;
      if (countryCode) params.country = countryCode;
      const { data } = await api.get<PaginatedResponse<ClientRequest>>("/requests/", { params });
      setRequests(data.results);
      setTotal(data.count);
    } catch (err) { toast.error(getErrorMessage(err)); }
    finally { setLoading(false); }
  }, [filters, cityId, countryCode]);

  useEffect(() => { fetchRequests(); }, [fetchRequests]);

  const create = () => requireAuth(() => router.push("/requests/create"));
  const chips = [
    ...(filters.property_type ? [{ key: "pt", label: propertyTypeOpts.find((o) => o.value === filters.property_type)?.label ?? "النوع", clear: () => setFilters((p) => ({ ...p, property_type: "" })) }] : []),
    ...(filters.offer_type ? [{ key: "ot", label: OFFERS.find((o) => o.value === filters.offer_type)?.label ?? "العرض", clear: () => setFilters((p) => ({ ...p, offer_type: "" })) }] : []),
  ];

  return (
    <PageShell title="يبحثون الآن" lead="ناس يعرفون ما يريدون. إن كان عندك، فقدّم عرضك.">
      <JsonLd data={breadcrumbList([{ name: "الرئيسية", path: "/" }, { name: sectionLabel("requests"), path: "/requests" }])} />
      <OpenRequests
        tabs={<RequestsTabs active="property" />}
        loading={loading}
        total={total}
        noun={["طلب مفتوح", "طلبان مفتوحان", "طلبات مفتوحة", "طلبًا مفتوحًا"]}
        where={cityName || country?.name_ar || ""}
        filters={
          <>
            <Select aria-label="نوع العقار" options={propertyTypeOpts} value={filters.property_type} placeholder="كل الأنواع"
              onChange={(e) => setFilters((p) => ({ ...p, property_type: e.target.value }))} />
            <Select aria-label="شراء أو إيجار" options={OFFERS} value={filters.offer_type} placeholder="شراء أو إيجار"
              onChange={(e) => setFilters((p) => ({ ...p, offer_type: e.target.value }))} />
          </>
        }
        chips={chips.length ? <FilterChips chips={chips} /> : null}
        empty={{ title: "لا طلبات مفتوحة الآن", text: "حين ينشر أحدهم طلبًا يظهر هنا، ويصلك إشعار إن كان يطابق عقارك." }}
        rail={{ photo: "apt", title: "تبحث عن شيء محدّد؟", text: "اكتبه مرة، ويصلك من الملّاك مباشرة.", cta: "اكتب ما تبحث عنه", onClick: create }}
      >
        {requests.map((req) => <RequestCard key={req.id} request={req} />)}
      </OpenRequests>
    </PageShell>
  );
}
