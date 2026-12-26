"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { api, getErrorMessage } from "@/lib/api";
import { endpoints as ep } from "@/lib/endpoints";
import { useAuth } from "@/context/AuthContext";
import { formatRelativeTime, fraudTypeLabels, reportStatusColors, reportStatusLabels } from "@/lib/utils";
import type { FraudReport, PaginatedResponse } from "@/types";
import { Button } from "@/components/ui/Button";
import { PageHeader } from "@/components/ui/PageHeader";
import { Input } from "@/components/ui/Input";
import { toast } from "sonner";
import * as AppIcons from "@/lib/core/themes/app_icons";

// ─── Types ────────────────────────────────────────────────────────────────

interface ReportDetail extends FraudReport {
  admin_note: string;
}

const FRAUD_TYPE_OPTIONS = [
  { value: "", label: "كل الأنواع" },
  ...Object.entries(fraudTypeLabels).map(([v, l]) => ({ value: v, label: l })),
];

// ─── Page ──────────────────────────────────────────────────────────────────

export default function AdminReportsPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();

  const [reports, setReports] = useState<FraudReport[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [offset, setOffset] = useState(0);
  const limit = 15;

  const [filters, setFilters] = useState({ search: "", status: "pending", fraud_type: "" });
  const [selected, setSelected] = useState<ReportDetail | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [adminNote, setAdminNote] = useState("");
  const [updatingStatus, setUpdatingStatus] = useState(false);

  useEffect(() => {
    if (!authLoading && (!user || user.role !== "admin")) router.push("/");
  }, [user, authLoading, router]);

  const fetchReports = useCallback(async () => {
    setLoading(true);
    try {
      const params: Record<string, string> = { offset: String(offset), limit: String(limit) };
      if (filters.search) params.search = filters.search;
      if (filters.status) params.status = filters.status;
      if (filters.fraud_type) params.fraud_type = filters.fraud_type;
      const { data } = await api.get<PaginatedResponse<FraudReport>>("/reports/", { params });
      setReports(data.results);
      setTotal(data.count);
    } catch (err) { toast.error(getErrorMessage(err)); }
    finally { setLoading(false); }
  }, [filters, offset]);

  useEffect(() => { fetchReports(); }, [fetchReports]);

  const openReport = async (id: number) => {
    setLoadingDetail(true);
    setSelected(null);
    try {
      const { data } = await api.get<ReportDetail>(`/reports/${id}/`);
      setSelected(data);
      setAdminNote(data.admin_note || "");
    } catch (err) { toast.error(getErrorMessage(err)); }
    finally { setLoadingDetail(false); }
  };

  const updateStatus = async (newStatus: string) => {
    if (!selected) return;
    setUpdatingStatus(true);
    try {
      await api.patch(ep.admin.reportUpdate(selected.id), {
        status: newStatus,
        admin_note: adminNote,
      });
      toast.success("تم تحديث الحالة");
      setSelected((prev) => prev ? { ...prev, status: newStatus as FraudReport["status"], admin_note: adminNote } : null);
      setReports((prev) => prev.map((r) => r.id === selected.id ? { ...r, status: newStatus as FraudReport["status"] } : r));
    } catch (err) { toast.error(getErrorMessage(err)); }
    finally { setUpdatingStatus(false); }
  };

  const statusIcon = (s: string) => {
    if (s === "verified") return <AppIcons.checkCircle className="h-3.5 w-3.5" />;
    if (s === "pending") return <AppIcons.clockCircle className="h-3.5 w-3.5" />;
    return <AppIcons.closeCircle className="h-3.5 w-3.5" />;
  };

  const totalPages = Math.ceil(total / limit);
  const currentPage = Math.floor(offset / limit) + 1;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <PageHeader icon={<AppIcons.shieldWarning />} title="إدارة بلاغات الاحتيال"
          subtitle={`${total} بلاغ إجمالي`} />
        <div className="flex gap-2">
          {["pending", "verified", "rejected"].map((s) => (
            <button
              key={s}
              onClick={() => { setFilters((p) => ({ ...p, status: filters.status === s ? "" : s })); setOffset(0); }}
              className={`text-caption px-3 py-1.5 rounded-full font-semibold transition-all border ${filters.status === s ? reportStatusColors[s] + " border-transparent" : "border-muted-200 text-muted-500 hover:border-muted-200"}`}
            >
              {statusIcon(s)} {reportStatusLabels[s]}
            </button>
          ))}
        </div>
      </div>

      <div className="flex gap-6">
        {/* ── List Panel ── */}
        <div className="flex-1 min-w-0">
          {/* Filters */}
          <div className="bg-white rounded-2xl card-shadow p-3 mb-4 flex gap-3 flex-wrap">
            <Input
              placeholder="بحث بالاسم أو العنوان..."
              value={filters.search}
              onChange={(e) => { setFilters((p) => ({ ...p, search: e.target.value })); setOffset(0); }}
              startIcon={<AppIcons.magnifer className="h-4 w-4" />}
              className="flex-1 min-w-48"
            />
            <select
              value={filters.fraud_type}
              onChange={(e) => { setFilters((p) => ({ ...p, fraud_type: e.target.value })); setOffset(0); }}
              className="h-10 border border-muted-200 rounded-xl px-3 text-body focus:outline-none focus:ring-2 focus:ring-primary/30"
            >
              {FRAUD_TYPE_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          </div>

          {/* Reports list */}
          {loading ? (
            <div className="space-y-3">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="h-20 bg-muted-100 rounded-2xl animate-pulse" />
              ))}
            </div>
          ) : reports.length === 0 ? (
            <div className="text-center py-20 text-muted">
              <AppIcons.shieldWarning className="h-12 w-12 mx-auto mb-3 opacity-30" />
              <p>لا توجد بلاغات مطابقة</p>
            </div>
          ) : (
            <div className="space-y-2">
              {reports.map((report) => (
                <button
                  key={report.id}
                  onClick={() => openReport(report.id)}
                  className={`w-full text-right bg-white rounded-2xl card-shadow p-4 hover:ring-2 hover:ring-primary/20 transition-all ${selected?.id === report.id ? "ring-2 ring-primary" : ""}`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1 flex-wrap">
                        <span className={`inline-flex items-center gap-1 text-caption font-semibold px-2 py-0.5 rounded-full ${reportStatusColors[report.status]}`}>
                          {statusIcon(report.status)} {reportStatusLabels[report.status]}
                        </span>
                        <span className="text-caption bg-muted-100 text-muted-500 px-2 py-0.5 rounded-full">
                          {fraudTypeLabels[report.fraud_type]}
                        </span>
                      </div>
                      <p className="font-semibold text-ink text-body line-clamp-1">{report.title}</p>
                      <p className="text-caption text-muted-500 mt-0.5">
                        المتهم: <span className="text-danger-600 font-medium">{report.accused_name}</span>
                        {report.accused_phone && <span className="mr-2 text-muted">{report.accused_phone}</span>}
                      </p>
                    </div>
                    <div className="text-left flex-shrink-0">
                      <p className="text-caption text-muted">{formatRelativeTime(report.created_at)}</p>
                      <div className="flex items-center gap-2 mt-1 justify-end">
                        <span className="flex items-center gap-0.5 text-caption text-success-600">
                          <AppIcons.like className="h-3 w-3" />{report.votes_credible}
                        </span>
                        <span className="flex items-center gap-0.5 text-caption text-danger-500">
                          <AppIcons.dislike className="h-3 w-3" />{report.votes_not_credible}
                        </span>
                        <span className="flex items-center gap-0.5 text-caption text-muted">
                          <AppIcons.chatRound className="h-3 w-3" />{report.comments_count}
                        </span>
                      </div>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          )}

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between mt-5">
              <Button
                variant="outline" size="sm"
                onClick={() => setOffset((p) => Math.max(0, p - limit))}
                disabled={offset === 0}
              >
                <AppIcons.altArrowRight className="h-4 w-4" /> السابق
              </Button>
              <span className="text-body text-muted-500">صفحة {currentPage} من {totalPages}</span>
              <Button
                variant="outline" size="sm"
                onClick={() => setOffset((p) => p + limit)}
                disabled={currentPage >= totalPages}
              >
                التالي <AppIcons.altArrowLeft className="h-4 w-4" />
              </Button>
            </div>
          )}
        </div>

        {/* ── Detail Panel ── */}
        <div className="w-96 flex-shrink-0">
          {loadingDetail ? (
            <div className="bg-white rounded-2xl card-shadow p-6 animate-pulse space-y-4">
              <div className="h-6 bg-muted-200 rounded w-3/4" />
              <div className="h-4 bg-muted-200 rounded w-1/2" />
              <div className="h-24 bg-muted-200 rounded" />
            </div>
          ) : selected ? (
            <div className="bg-white rounded-2xl card-shadow p-5 sticky top-20 space-y-5 max-h-[calc(100vh-120px)] overflow-y-auto">
              {/* Status badges */}
              <div className="flex items-center justify-between">
                <span className={`inline-flex items-center gap-1 text-caption font-bold px-3 py-1.5 rounded-full ${reportStatusColors[selected.status]}`}>
                  {statusIcon(selected.status)} {reportStatusLabels[selected.status]}
                </span>
                <span className="text-caption text-muted">#{selected.id}</span>
              </div>

              {/* Title & type */}
              <div>
                <h2 className="font-bold text-ink text-h3 leading-snug">{selected.title}</h2>
                <span className="text-caption bg-muted-100 text-muted-500 px-2 py-1 rounded-full mt-1 inline-block">
                  {fraudTypeLabels[selected.fraud_type]}
                </span>
              </div>

              {/* Accused */}
              <div className="bg-danger-50 rounded-xl p-3 space-y-1">
                <p className="text-caption font-bold text-danger-700 mb-1">المتهم</p>
                <p className="text-body font-semibold text-ink">{selected.accused_name}</p>
                {selected.accused_phone && (
                  <p className="text-caption text-muted-600 flex items-center gap-1">
                    <span>📞</span> {selected.accused_phone}
                  </p>
                )}
                {selected.accused_profile_link && (
                  <a href={selected.accused_profile_link} target="_blank" rel="noopener noreferrer"
                    className="text-caption text-primary hover:underline">رابط الملف الشخصي</a>
                )}
              </div>

              {/* Details */}
              <div>
                <p className="text-caption font-bold text-muted-500 mb-1">تفاصيل البلاغ</p>
                <p className="text-body text-muted-700 leading-relaxed whitespace-pre-line">{selected.details}</p>
              </div>

              {/* Images */}
              {(selected.images?.length ?? 0) > 0 && (
                <div>
                  <p className="text-caption font-bold text-muted-500 mb-2">صور الأدلة ({selected.images?.length ?? 0})</p>
                  <div className="grid grid-cols-3 gap-2">
                    {(selected.images ?? []).map((img) => (
                      <a key={img.id} href={img.image} target="_blank" rel="noopener noreferrer">
                        <img src={img.image} alt="" className="w-full h-20 object-cover rounded-xl hover:opacity-80 transition-opacity" />
                      </a>
                    ))}
                  </div>
                </div>
              )}

              {/* Reporter */}
              <div className="flex items-center gap-2 bg-muted-50 rounded-xl p-3">
                <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                  <AppIcons.user className="h-4 w-4 text-primary" />
                </div>
                <div>
                  <p className="text-caption text-muted">مقدّم البلاغ</p>
                  <p className="text-body font-semibold text-ink">{selected.reporter_name}</p>
                </div>
                <div className="mr-auto text-left">
                  <p className="text-caption text-muted">{formatRelativeTime(selected.created_at)}</p>
                  {selected.city_name && <p className="text-caption text-muted-500">{selected.city_name}</p>}
                </div>
              </div>

              {/* Votes */}
              <div className="flex gap-3">
                <div className="flex-1 bg-success-50 rounded-xl p-3 text-center">
                  <AppIcons.like className="h-5 w-5 text-success-600 mx-auto mb-1" />
                  <p className="text-h3 font-bold text-success-700">{selected.votes_credible}</p>
                  <p className="text-caption text-success-600">مصداقي</p>
                </div>
                <div className="flex-1 bg-danger-50 rounded-xl p-3 text-center">
                  <AppIcons.dislike className="h-5 w-5 text-danger-500 mx-auto mb-1" />
                  <p className="text-h3 font-bold text-danger-600">{selected.votes_not_credible}</p>
                  <p className="text-caption text-danger-500">غير مصداقي</p>
                </div>
                <div className="flex-1 bg-muted-50 rounded-xl p-3 text-center">
                  <p className="text-h3 font-bold text-muted-700">{selected.credibility_score > 0 ? "+" : ""}{selected.credibility_score}</p>
                  <p className="text-caption text-muted">النقاط</p>
                </div>
              </div>

              {/* Comments */}
              {(selected.comments?.length ?? 0) > 0 && (
                <div>
                  <p className="text-caption font-bold text-muted-500 mb-2">التعليقات ({selected.comments?.length ?? 0})</p>
                  <div className="space-y-2 max-h-40 overflow-y-auto">
                    {(selected.comments ?? []).map((c) => (
                      <div key={c.id} className="flex gap-2 bg-muted-50 rounded-xl p-2">
                        <div className="w-7 h-7 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                          <AppIcons.user className="h-3.5 w-3.5 text-primary" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-caption font-semibold text-muted-700">{c.user_name}</p>
                          <p className="text-caption text-muted-600 mt-0.5">{c.text}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* ── Admin Action ── */}
              <div className="border-t border-muted-100 pt-4 space-y-3">
                <p className="text-caption font-bold text-muted-700">قرار المشرف</p>
                <textarea
                  value={adminNote}
                  onChange={(e) => setAdminNote(e.target.value)}
                  placeholder="ملاحظة المشرف (اختياري)..."
                  rows={2}
                  className="w-full border border-muted-200 rounded-xl px-3 py-2 text-body focus:outline-none focus:ring-2 focus:ring-primary/30 resize-none"
                />
                <div className="grid grid-cols-2 gap-2">
                  <Button
                    size="sm"
                    onClick={() => updateStatus("verified")}
                    loading={updatingStatus}
                    disabled={selected.status === "verified"}
                    className="bg-success-600 hover:bg-success-700 text-white border-0"
                  >
                    <AppIcons.checkCircle className="h-4 w-4" /> توثيق
                  </Button>
                  <Button
                    size="sm"
                    variant="danger"
                    onClick={() => updateStatus("rejected")}
                    loading={updatingStatus}
                    disabled={selected.status === "rejected"}
                  >
                    <AppIcons.closeCircle className="h-4 w-4" /> رفض
                  </Button>
                </div>
                {selected.status !== "pending" && (
                  <Button
                    size="sm"
                    variant="outline"
                    fullWidth
                    onClick={() => updateStatus("pending")}
                    loading={updatingStatus}
                  >
                    <AppIcons.dangerTriangle className="h-4 w-4" /> إعادة للمراجعة
                  </Button>
                )}
              </div>
            </div>
          ) : (
            <div className="bg-white rounded-2xl card-shadow p-8 text-center text-muted">
              <AppIcons.shieldWarning className="h-12 w-12 mx-auto mb-3 opacity-20" />
              <p className="text-body">اختر بلاغاً للاطلاع على تفاصيله</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
