"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { api, getErrorMessage } from "@/lib/api";
import { JobCard } from "@/components/jobs/JobCard";
import type { PaginatedResponse } from "@/types";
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

interface ServiceCategory { id: number; name_ar: string }
interface ServiceRequestItem {
  id: number;
  title: string;
  category: { id: number; name_ar: string } | null;
  city_name: string;
  client_name: string;
  budget_max: string | null;
  currency: string;
  offers_count: number;
  created_at: string;
}

export default function JobsPage() {
  const { requireAuth } = useAuthGate();
  const { cityId, cityName, setCity } = useCity();
  // كل قائمة محصورة بدولة الزائر: سوق واحد في الشاشة لا خليط أسواق.
  const { code: countryCode, country } = useCountry();
  const router = useRouter();
  const [requests, setRequests] = useState<ServiceRequestItem[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [categories, setCategories] = useState<ServiceCategory[]>([]);
  const [category, setCategory] = useState("");

  useEffect(() => {
    api.get("/services/categories/").then((r) => setCategories(r.data.results ?? r.data ?? [])).catch(() => {});
  }, []);

  const fetchRequests = useCallback(async () => {
    setLoading(true);
    try {
      const params: Record<string, string> = { offset: "0", limit: "20" };
      if (category) params.category = category;
      if (cityId) params.city = cityId;
      if (countryCode) params.country = countryCode;
      const { data } = await api.get<PaginatedResponse<ServiceRequestItem>>("/jobs/", { params });
      setRequests(data.results);
      setTotal(data.count);
    } catch (err) { toast.error(getErrorMessage(err)); }
    finally { setLoading(false); }
  }, [category, cityId, countryCode]);

  useEffect(() => { fetchRequests(); }, [fetchRequests]);

  const create = () => requireAuth(() => router.push("/jobs/create"));
  const chips = [
    ...(category ? [{ key: "cat", label: categories.find((c) => String(c.id) === category)?.name_ar ?? "التخصص", clear: () => setCategory("") }] : []),
  ];

  return (
    <PageShell title="عمل ينتظر من ينجزه" lead="طلبات من أصحاب البيوت في مدينتك.">
      <JsonLd data={breadcrumbList([{ name: "الرئيسية", path: "/" }, { name: sectionLabel("jobs"), path: "/jobs" }])} />
      <OpenRequests
        tabs={<RequestsTabs active="service" />}
        loading={loading}
        total={total}
        noun={["عمل مفتوح", "عملان مفتوحان", "أعمال مفتوحة", "عملًا مفتوحًا"]}
        where={cityName || country?.name_ar || ""}
        filters={
          <Select aria-label="التخصص" options={categories.map((c) => ({ value: c.id, label: c.name_ar }))} value={category} placeholder="كل التخصصات"
            onChange={(e) => setCategory(e.target.value)} />
        }
        chips={chips.length ? <FilterChips chips={chips} /> : null}
        empty={{ title: "لا أعمال مفتوحة الآن", text: "أضف خدمتك، ويصلك إشعار حين يُنشر عمل في تخصصك." }}
        rail={{ photo: "plumb", title: "عندك ما يحتاج إلى إصلاح؟", text: "صوّره واكتب ميزانيتك، وتختار أنت من ينفّذ.", cta: "اطلب خدمة", onClick: create }}
      >
        {requests.map((req) => <JobCard key={req.id} job={req} />)}
      </OpenRequests>
    </PageShell>
  );
}
