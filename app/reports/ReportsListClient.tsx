"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { api, getErrorMessage } from "@/lib/api";
import { formatRelativeTime, fraudTypeLabels, reportStatusColors, reportStatusLabels } from "@/lib/utils";
import type { FraudReport, PaginatedResponse, City } from "@/types";
import { Button } from "@/components/ui/Button";
import { PageHeader } from "@/components/ui/PageHeader";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import * as AppIcons from "@/lib/core/themes/app_icons";
import { toast } from "sonner";
import { useAuth } from "@/context/AuthContext";
import { useAuthGate } from "@/context/AuthGate";
import { useCity } from "@/context/CityContext";
import { JsonLd } from "@/components/JsonLd";
import { breadcrumbList, sectionLabel } from "@/lib/seo";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { useRouter } from "next/navigation";

export default function FraudReportsPage() {
  const { user } = useAuth();
  const { requireAuth } = useAuthGate();
  const { cityId, setCity } = useCity();
  const router = useRouter();
  const [reports, setReports] = useState<FraudReport[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [cities, setCities] = useState<City[]>([]);
  const [filters, setFilters] = useState({ search: "", fraud_type: "", status: "" });

  useEffect(() => {
    api.get("/cities/").then((r) => setCities(r.data.results ?? [])).catch(() => {});
  }, []);

  const fetchReports = useCallback(async () => {
    setLoading(true);
    try {
      const params: Record<string, string> = { offset: "0", limit: "20" };
      Object.entries(filters).forEach(([k, v]) => { if (v) params[k] = v; });
      if (cityId) params.city = cityId;
      const { data } = await api.get<PaginatedResponse<FraudReport>>("/reports/", { params });
      setReports(data.results);
      setTotal(data.count);
    } catch (err) { toast.error(getErrorMessage(err)); }
    finally { setLoading(false); }
  }, [filters, cityId]);

  useEffect(() => { fetchReports(); }, [fetchReports]);

  const handleVote = async (reportId: number, isCredible: boolean, e: React.MouseEvent) => {
    e.preventDefault();
    if (!requireAuth()) return;
    try {
      const { data } = await api.post(`/reports/${reportId}/vote/`, { is_credible: isCredible });
      setReports((prev) => prev.map((r) => r.id === reportId ? { ...r, credibility_score: data.credibility_score } : r));
      toast.success("تم تسجيل تصويتك");
    } catch (err) { toast.error(getErrorMessage(err)); }
  };

  const statusIcon = (s: string) => {
    if (s === "verified") return <AppIcons.checkCircle className="h-4 w-4 text-danger-600" />;
    if (s === "pending") return <AppIcons.clockCircle className="h-4 w-4 text-warning-600" />;
    return <AppIcons.dangerTriangle className="h-4 w-4 text-muted" />;
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8">
      <JsonLd data={breadcrumbList([{ name: "الرئيسية", path: "/" }, { name: sectionLabel("reports"), path: "/reports" }])} />
      <Breadcrumbs items={[{ name: "الرئيسية", href: "/" }, { name: sectionLabel("reports") }]} />
      {/* Header */}
      <div className="mb-6">
        <PageHeader as="h2" icon={<AppIcons.shieldWarning />} title="مجتمع الشكاوى"
          subtitle={`${total} بلاغ | الشفافية تحمي الجميع`}
          actions={
            <Button onClick={() => requireAuth(() => router.push("/reports/create"))}>
              <AppIcons.addCircle className="h-4 w-4" /> رفع بلاغ
            </Button>
          } />
      </div>

      {/* Warning Banner */}
      <div className="bg-warning-50 border border-warning-200 rounded-2xl p-4 mb-6 flex items-start gap-3">
        <AppIcons.dangerTriangle className="h-5 w-5 text-warning-600 flex-shrink-0 mt-0.5" />
        <p className="text-body text-warning-700">
          البلاغات المنشورة هنا لأغراض تحذيرية وقائية. يُرجى الالتزام بالمصداقية والدقة عند رفع أي بلاغ.
        </p>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-2xl card-shadow p-4 mb-6 grid grid-cols-2 md:grid-cols-4 gap-3">
        <Input
          placeholder="بحث..."
          value={filters.search}
          onChange={(e) => setFilters((p) => ({ ...p, search: e.target.value }))}
          startIcon={<AppIcons.magnifer className="h-4 w-4" />}
          className="col-span-2 md:col-span-1"
        />
        <Select
          options={Object.entries(fraudTypeLabels).map(([v, l]) => ({ value: v, label: l }))}
          value={filters.fraud_type}
          onChange={(e) => setFilters((p) => ({ ...p, fraud_type: e.target.value }))}
          placeholder="نوع الاحتيال"
        />
        <Select
          options={cities.map((c) => ({ value: c.id, label: c.name_ar }))}
          value={cityId}
          onChange={(e) => {
            const id = e.target.value;
            const name = cities.find((c) => String(c.id) === id)?.name_ar ?? "";
            setCity(id, name);
          }}
          placeholder="المدينة"
        />
        <Select
          options={[
            { value: "pending", label: "قيد المراجعة" },
            { value: "verified", label: "موثّق" },
            { value: "rejected", label: "مرفوض" },
          ]}
          value={filters.status}
          onChange={(e) => setFilters((p) => ({ ...p, status: e.target.value }))}
          placeholder="الحالة"
        />
      </div>

      {/* Reports List */}
      {loading ? (
        <div className="space-y-4">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="bg-white rounded-2xl card-shadow p-5 animate-pulse">
              <div className="h-5 bg-muted-200 rounded w-2/3 mb-3" />
              <div className="h-4 bg-muted-200 rounded w-full mb-2" />
              <div className="h-4 bg-muted-200 rounded w-3/4" />
            </div>
          ))}
        </div>
      ) : reports.length === 0 ? (
        <div className="text-center py-20">
          <AppIcons.shieldWarning className="h-16 w-16 text-muted-200 mx-auto mb-4" />
          <p className="text-muted-500 text-h3">لا توجد بلاغات مطابقة</p>
        </div>
      ) : (
        <div className="space-y-4">
          {reports.map((report) => (
            <Link key={report.id} href={`/reports/${report.id}`}>
              <div className="bg-white rounded-2xl card-shadow hover:card-shadow-hover transition-all duration-200 p-5 cursor-pointer">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    {/* Status & Type */}
                    <div className="flex items-center gap-2 mb-2 flex-wrap">
                      <span className={`inline-flex items-center gap-1 text-caption font-semibold px-2.5 py-1 rounded-full ${reportStatusColors[report.status]}`}>
                        {statusIcon(report.status)}
                        {reportStatusLabels[report.status]}
                      </span>
                      <span className="text-caption bg-muted-100 text-muted-600 px-2.5 py-1 rounded-full">
                        {fraudTypeLabels[report.fraud_type]}
                      </span>
                      {report.city_name && (
                        <span className="text-caption text-muted">{report.city_name}</span>
                      )}
                    </div>

                    <h3 className="font-bold text-ink mb-1 line-clamp-1">{report.title}</h3>
                    <p className="text-body text-muted-500 mb-1">
                      <span className="text-danger-600 font-semibold">المتهم:</span> {report.accused_name}
                      {report.accused_phone && <span className="mr-2 text-muted">({report.accused_phone})</span>}
                    </p>
                    <p className="text-caption text-muted">
                      بلاغ من {report.reporter_name} • {formatRelativeTime(report.created_at)}
                    </p>
                  </div>
                  {report.first_image && (
                    <img src={report.first_image} alt="" className="w-16 h-14 rounded-xl object-cover flex-shrink-0" />
                  )}
                </div>

                {/* Actions */}
                <div className="flex items-center gap-4 mt-4 pt-3 border-t border-muted-100">
                  <button
                    onClick={(e) => handleVote(report.id, true, e)}
                    className="flex items-center gap-1.5 text-body text-success-600 hover:bg-success-50 px-3 py-1.5 rounded-lg transition-colors"
                  >
                    <AppIcons.like className="h-4 w-4" />
                    <span>مصداقي ({report.votes_credible})</span>
                  </button>
                  <button
                    onClick={(e) => handleVote(report.id, false, e)}
                    className="flex items-center gap-1.5 text-body text-danger-500 hover:bg-danger-50 px-3 py-1.5 rounded-lg transition-colors"
                  >
                    <AppIcons.dislike className="h-4 w-4" />
                    <span>غير مصداقي ({report.votes_not_credible})</span>
                  </button>
                  <div className="flex items-center gap-1 text-body text-muted mr-auto">
                    <AppIcons.chatRound className="h-4 w-4" />
                    <span>{report.comments_count} تعليق</span>
                  </div>
                  <div className="text-body font-bold text-muted-600">
                    النقاط: {report.credibility_score > 0 ? "+" : ""}{report.credibility_score}
                  </div>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
