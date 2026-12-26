"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import Link from "next/link";
import { api, getErrorMessage } from "@/lib/api";
import { endpoints as ep } from "@/lib/endpoints";
import { formatPrice, NUMERIC_LOCALE } from "@/lib/utils";
import type { PaginatedResponse, PropertyTypeRef } from "@/types";
import { Button } from "@/components/ui/Button";
import { PageHeader } from "@/components/ui/PageHeader";
import { Badge } from "@/components/ui/Badge";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { ServiceIcon } from "@/lib/serviceIcons";
import { toast } from "sonner";
import * as AppIcons from "@/lib/core/themes/app_icons";

// ─── Types ────────────────────────────────────────────────────────────────────

interface AdminProperty {
  id: number;
  title: string;
  property_type: PropertyTypeRef | null;
  offer_type: string;
  price: string;
  currency: string;
  area: string | null;
  city: number;
  city_name?: string;
  neighborhood: string;
  user: number;
  user_name?: string;
  user_phone?: string;
  is_active: boolean;
  views_count: number;
  main_image: string | null;
  created_at: string;
  ai_risk?: string; // '' | low | medium | high
  ai_flags?: string[];
}

interface AdminCity { id: number; name_ar: string; country?: number }
interface AdminCountry { id: number; code: string; name_ar: string; cities?: AdminCity[] }
interface AdminHood { id: number; name: string; city: number }

const OFFER_LABELS: Record<string, string> = {
  sale: "بيع", rent_monthly: "إيجار شهري", rent_yearly: "إيجار سنوي", rent_daily: "إيجار يومي",
};
const OFFER_COLORS: Record<string, "green" | "yellow" | "blue" | "gold"> = {
  sale: "green", rent_monthly: "yellow", rent_yearly: "blue", rent_daily: "gold",
};

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function AdminPropertiesPage() {
  const [properties, setProperties]   = useState<AdminProperty[]>([]);
  const [total, setTotal]         = useState(0);
  const [loading, setLoading]     = useState(true);
  const [offset, setOffset]       = useState(0);
  const LIMIT = 20;

  const [search, setSearch]           = useState("");
  const [offerFilter, setOffer]       = useState("");
  const [typeFilter, setType]         = useState("");
  const [activeFilter, setActive]     = useState("");
  const [riskFilter, setRisk]         = useState("");
  const [countryFilter, setCountry]   = useState("");
  const [cityFilter, setCity]         = useState("");
  const [hoodFilter, setHood]         = useState("");

  const [countries, setCountries]     = useState<AdminCountry[]>([]);
  const [cities, setCities]           = useState<AdminCity[]>([]);
  const [hoods, setHoods]             = useState<AdminHood[]>([]);

  const [selected, setSelected]       = useState<AdminProperty | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<AdminProperty | null>(null);
  const [deleting, setDeleting]       = useState(false);

  const [propertyTypes, setPropertyTypes] = useState<PropertyTypeRef[]>([]);

  const searchTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const didMount = useRef(false);

  // ── fetch ──────────────────────────────────────────────────────────────────
  const fetchProperties = useCallback(async (off = 0) => {
    setLoading(true);
    try {
      const params: Record<string, string | number> = { offset: off, limit: LIMIT };
      if (search)       params.search        = search;
      if (offerFilter)  params.offer_type    = offerFilter;
      if (typeFilter)   params.property_type = typeFilter;
      if (activeFilter) params.is_active     = activeFilter;
      if (riskFilter)   params.ai_risk       = riskFilter;
      if (countryFilter) params.country      = countryFilter;
      if (cityFilter)    params.city         = cityFilter;
      if (hoodFilter)    params.neighborhood = hoodFilter;
      const res = await api.get<PaginatedResponse<AdminProperty>>(ep.admin.properties, { params });
      setProperties(res.data.results);
      setTotal(res.data.count);
      setOffset(off);
    } catch (err) { toast.error(getErrorMessage(err)); }
    finally { setLoading(false); }
  }, [search, offerFilter, typeFilter, activeFilter, riskFilter,
      countryFilter, cityFilter, hoodFilter]);

  // ── fetch property types (plain array, not paginated) ────────────────────────
  useEffect(() => {
    api.get<PropertyTypeRef[]>("/properties/property-types/")
      .then((res) => setPropertyTypes(res.data))
      .catch(() => setPropertyTypes([]));
  }, []);

  // ── الدول ومدنها: نداءٌ واحد يكفي لبناء السلسلة كلّها ─────────────────────
  useEffect(() => {
    api.get(ep.admin.countries)
      .then((res) => {
        const list: AdminCountry[] = Array.isArray(res.data) ? res.data : (res.data?.results ?? []);
        setCountries(list);
        setCities(list.flatMap((c) => (c.cities ?? []).map((x) => ({ ...x, country: c.id }))));
      })
      .catch(() => { setCountries([]); setCities([]); });
  }, []);

  // الأحياء تُجلب لمدينةٍ بعينها — الجدول فيه 8,985 حياً، وجلبها كلّها لملء
  // قائمةٍ منسدلة حملٌ بلا فائدة.
  useEffect(() => {
    if (!cityFilter) { setHoods([]); return; }
    api.get(ep.admin.neighborhoods, { params: { city: cityFilter } })
      .then((res) => setHoods(Array.isArray(res.data) ? res.data : (res.data?.results ?? [])))
      .catch(() => setHoods([]));
  }, [cityFilter]);

  // ── single fetch driver: immediate on mount, debounced on filter changes ──────
  useEffect(() => {
    if (!didMount.current) {
      didMount.current = true;
      fetchProperties(0);
      return;
    }
    if (searchTimer.current) clearTimeout(searchTimer.current);
    searchTimer.current = setTimeout(() => fetchProperties(0), 400);
    return () => { if (searchTimer.current) clearTimeout(searchTimer.current); };
    // ⚠️ `riskFilter` كان غائباً عن هذه المصفوفة، فتغيير فلتر فحص الذكاء
    // الاصطناعي لا يُعيد الجلب حتى يتحرّك فلترٌ آخر — عطلٌ قائم أُصلح هنا
    // لأنّ الفلاتر الجديدة تمرّ بالمسار نفسه.
  }, [search, offerFilter, typeFilter, activeFilter, riskFilter,
      countryFilter, cityFilter, hoodFilter, fetchProperties]);

  // ── actions ────────────────────────────────────────────────────────────────
  const toggleActive = async (l: AdminProperty) => {
    try {
      const res = await api.patch<AdminProperty>(ep.admin.property(l.id), { is_active: !l.is_active });
      const updated = res.data;
      setProperties((prev) => prev.map((x) => x.id === updated.id ? updated : x));
      if (selected?.id === updated.id) setSelected(updated);
      toast.success(updated.is_active ? "تم تفعيل العقار" : "تم إيقاف العقار");
    } catch (err) { toast.error(getErrorMessage(err)); }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      // Soft delete: backend returns 200 with the deactivated property body.
      const res = await api.delete<AdminProperty>(ep.admin.property(deleteTarget.id));
      const updated = res.data ?? { ...deleteTarget, is_active: false };
      toast.success("تم إيقاف العقار");
      setProperties((prev) => prev.map((x) => x.id === deleteTarget.id ? updated : x));
      if (selected?.id === deleteTarget.id) setSelected(updated);
      setDeleteTarget(null);
    } catch (err) { toast.error(getErrorMessage(err)); }
    finally { setDeleting(false); }
  };

  // ── render ─────────────────────────────────────────────────────────────────
  return (
    <div className="px-4 sm:px-6 py-8">

      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <PageHeader icon={<AppIcons.buildings2 />} title="إدارة العقارات"
          subtitle={`${total.toLocaleString(NUMERIC_LOCALE)} عقار`} />
      </div>

      {/* Filters */}
      <div className="bg-white rounded-2xl card-shadow p-4 mb-6 flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-48">
          <AppIcons.magnifer className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="ابحث بالعنوان أو المالك..."
            className="w-full h-10 border border-muted-200 rounded-xl pr-9 pl-4 text-body focus:outline-none focus:ring-2 focus:ring-primary/30"
          />
          {search && (
            <button onClick={() => setSearch("")} className="absolute left-3 top-1/2 -translate-y-1/2">
              <AppIcons.closeCircle className="h-4 w-4 text-muted" />
            </button>
          )}
        </div>
        <select value={offerFilter} onChange={(e) => setOffer(e.target.value)}
          className="h-10 border border-muted-200 rounded-xl px-3 text-body focus:outline-none">
          <option value="">كل أنواع العرض</option>
          {Object.entries(OFFER_LABELS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
        <select value={typeFilter} onChange={(e) => setType(e.target.value)}
          className="h-10 border border-muted-200 rounded-xl px-3 text-body focus:outline-none">
          <option value="">كل أنواع العقار</option>
          {propertyTypes.map((t) => <option key={t.id} value={String(t.id)}>{t.name_ar}</option>)}
        </select>
        <select value={activeFilter} onChange={(e) => setActive(e.target.value)}
          className="h-10 border border-muted-200 rounded-xl px-3 text-body focus:outline-none">
          <option value="">كل الحالات</option>
          <option value="true">نشط</option>
          <option value="false">موقوف</option>
        </select>
        <select
          value={countryFilter}
          onChange={(e) => { setCountry(e.target.value); setCity(""); setHood(""); }}
          className="h-10 border border-muted-200 rounded-xl px-3 text-body focus:outline-none">
          <option value="">كل الدول</option>
          {countries.map((c) => <option key={c.id} value={c.code}>{c.name_ar}</option>)}
        </select>
        <select
          value={cityFilter}
          onChange={(e) => { setCity(e.target.value); setHood(""); }}
          className="h-10 border border-muted-200 rounded-xl px-3 text-body focus:outline-none">
          <option value="">كل المدن</option>
          {cities
            .filter((c) => !countryFilter ||
              countries.find((k) => k.code === countryFilter)?.id === c.country)
            .map((c) => <option key={c.id} value={String(c.id)}>{c.name_ar}</option>)}
        </select>
        <select
          value={hoodFilter}
          onChange={(e) => setHood(e.target.value)}
          disabled={!cityFilter}
          title={cityFilter ? "" : "اختر مدينةً أولاً"}
          className="h-10 border border-muted-200 rounded-xl px-3 text-body focus:outline-none disabled:opacity-50 disabled:cursor-not-allowed">
          <option value="">{cityFilter ? "كل الأحياء" : "الأحياء (اختر مدينة)"}</option>
          {hoods.map((h) => <option key={h.id} value={String(h.id)}>{h.name}</option>)}
        </select>
        <select value={riskFilter} onChange={(e) => setRisk(e.target.value)}
          className="h-10 border border-muted-200 rounded-xl px-3 text-body focus:outline-none">
          <option value="">فحص AI: الكل</option>
          <option value="high">🔴 خطورة عالية</option>
          <option value="medium">🟡 مشتبه</option>
          <option value="low">🟢 سليم</option>
        </select>
      </div>

      {/* Split panel */}
      <div className="flex gap-6">

        {/* Table */}
        <div className="flex-1 bg-white rounded-2xl card-shadow overflow-hidden">
          {loading ? (
            <div className="p-4 space-y-2">
              {Array.from({ length: 8 }).map((_, i) => (
                <div key={i} className="h-14 bg-muted-50 animate-pulse rounded-xl" />
              ))}
            </div>
          ) : properties.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 text-muted">
              <AppIcons.buildings2 className="h-10 w-10 mb-3 opacity-30" />
              <p className="text-body">لا توجد عقارات</p>
            </div>
          ) : (
            <table className="w-full text-body">
              <thead className="bg-muted-50 border-b border-muted-100">
                <tr>
                  <th className="text-right px-4 py-3 font-semibold text-muted-600">العقار</th>
                  <th className="text-right px-4 py-3 font-semibold text-muted-600 hidden lg:table-cell">المالك</th>
                  <th className="text-right px-4 py-3 font-semibold text-muted-600">النوع</th>
                  <th className="text-right px-4 py-3 font-semibold text-muted-600 hidden md:table-cell">السعر</th>
                  <th className="text-right px-4 py-3 font-semibold text-muted-600 hidden sm:table-cell">الحالة</th>
                  <th className="px-4 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-muted-50">
                {properties.map((l) => (
                  <tr
                    key={l.id}
                    onClick={() => setSelected(l)}
                    className={`cursor-pointer hover:bg-muted-50 transition-colors ${selected?.id === l.id ? "bg-primary/5" : ""}`}
                  >
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <div className="w-10 h-10 rounded-xl overflow-hidden shrink-0 bg-muted-100">
                          {l.main_image
                            ? <img src={l.main_image} className="w-full h-full object-cover" alt="" />
                            : <div className="w-full h-full flex items-center justify-center"><AppIcons.buildings2 className="h-4 w-4 text-muted-200" /></div>}
                        </div>
                        <div>
                          <p className="font-medium text-ink leading-tight line-clamp-1">{l.title}</p>
                          <div className="flex items-center gap-1.5">
                            <p className="text-caption text-muted">{l.city_name}</p>
                            {(l.ai_risk === "high" || l.ai_risk === "medium") && (
                              <span
                                title={(l.ai_flags ?? []).join(" · ")}
                                className={`text-micro font-bold px-1.5 py-0.5 rounded-full ${l.ai_risk === "high" ? "bg-danger-100 text-danger-600" : "bg-warning-100 text-warning-700"}`}>
                                {l.ai_risk === "high" ? "⚠ خطورة عالية" : "⚠ مشتبه"}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-muted-600 hidden lg:table-cell">
                      <p className="text-body">{l.user_name}</p>
                      <p className="text-caption text-muted" dir="ltr">{l.user_phone}</p>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-col gap-1">
                        <Badge variant={OFFER_COLORS[l.offer_type] ?? "gray"}>
                          {OFFER_LABELS[l.offer_type] ?? l.offer_type}
                        </Badge>
                        <span className="flex items-center gap-1 text-caption text-muted-500">
                          {l.property_type ? (
                            <>
                              <ServiceIcon icon={l.property_type.icon} className="h-3.5 w-3.5" />
                              {l.property_type.name_ar}
                            </>
                          ) : "—"}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3 font-semibold text-primary hidden md:table-cell">
                      {formatPrice(l.price, l.currency)}
                    </td>
                    <td className="px-4 py-3 hidden sm:table-cell">
                      {l.is_active
                        ? <span className="flex items-center gap-1 text-caption text-success-600 font-medium"><AppIcons.checkCircle className="h-3.5 w-3.5" />نشط</span>
                        : <span className="flex items-center gap-1 text-caption text-danger-500 font-medium"><AppIcons.dangerCircle className="h-3.5 w-3.5" />موقوف</span>}
                    </td>
                    <td className="px-4 py-3">
                      {/* النقر على الصفّ يفتح المعاينة الجانبية السريعة،
                          وزرّ العين يفتح صفحة العقار الكاملة (تعديل · صور · تحليلات). */}
                      <Link
                        href={`/admin/properties/${l.id}`}
                        onClick={(e) => e.stopPropagation()}
                        title="فتح صفحة العقار"
                        className="inline-flex p-1.5 rounded-lg hover:bg-muted-100 text-muted hover:text-primary transition-colors"
                      >
                        <AppIcons.eye className="h-4 w-4" />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {/* Pagination */}
          {total > LIMIT && (
            <div className="flex items-center justify-between px-4 py-3 border-t border-muted-100">
              <span className="text-caption text-muted-500">
                {offset + 1}–{Math.min(offset + LIMIT, total)} من {total}
              </span>
              <div className="flex gap-2">
                <Button size="sm" variant="outline" disabled={offset === 0} onClick={() => fetchProperties(offset - LIMIT)}>السابق</Button>
                <Button size="sm" variant="outline" disabled={offset + LIMIT >= total} onClick={() => fetchProperties(offset + LIMIT)}>التالي</Button>
              </div>
            </div>
          )}
        </div>

        {/* Detail Panel */}
        {selected && (
          <div className="w-72 shrink-0 bg-white rounded-2xl card-shadow p-5 self-start sticky top-6">
            {/* Image */}
            <div className="w-full h-36 rounded-xl overflow-hidden bg-muted-100 mb-4">
              {selected.main_image
                ? <img src={selected.main_image} className="w-full h-full object-cover" alt="" />
                : <div className="w-full h-full flex items-center justify-center"><AppIcons.buildings2 className="h-8 w-8 text-muted-200" /></div>}
            </div>

            {/* Info */}
            <h2 className="font-bold text-ink mb-1 leading-snug">{selected.title}</h2>
            <p className="text-caption text-muted-500 mb-3">{selected.city_name} • {selected.neighborhood}</p>

            <div className="grid grid-cols-2 gap-2 mb-4">
              <div className="bg-muted-50 rounded-xl p-2.5 text-center">
                <p className="text-body font-bold text-primary">{formatPrice(selected.price, selected.currency)}</p>
                <p className="text-caption text-muted-500">السعر</p>
              </div>
              <div className="bg-muted-50 rounded-xl p-2.5 text-center">
                <p className="text-body font-bold text-ink">{selected.views_count}</p>
                <p className="text-caption text-muted-500">مشاهدة</p>
              </div>
            </div>

            <div className="space-y-1.5 mb-4 text-body">
              <div className="flex justify-between">
                <span className="text-muted-500">نوع العرض</span>
                <span className="font-medium">{OFFER_LABELS[selected.offer_type] ?? selected.offer_type}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-500">نوع العقار</span>
                <span className="flex items-center gap-1 font-medium">
                  {selected.property_type ? (
                    <>
                      <ServiceIcon icon={selected.property_type.icon} className="h-4 w-4" />
                      {selected.property_type.name_ar}
                    </>
                  ) : "—"}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-500">المالك</span>
                <span className="font-medium">{selected.user_name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-500">الهاتف</span>
                <span className="font-medium text-caption" dir="ltr">{selected.user_phone}</span>
              </div>
            </div>

            {/* Actions */}
            <div className="space-y-2">
              <Button onClick={() => toggleActive(selected)} variant="outline" fullWidth size="sm">
                {selected.is_active
                  ? <><AppIcons.dangerCircle className="h-4 w-4" /> إيقاف العقار</>
                  : <><AppIcons.checkCircle className="h-4 w-4" /> تفعيل العقار</>}
              </Button>
              <Button onClick={() => setDeleteTarget(selected)} variant="danger" fullWidth size="sm">
                <AppIcons.trashBinTrash className="h-4 w-4" /> حذف نهائي
              </Button>
            </div>

            <p className="text-caption text-muted text-center mt-3">
              {new Date(selected.created_at).toLocaleDateString("ar-YE")}
            </p>
          </div>
        )}
      </div>

      {/* Delete Confirm */}
      <ConfirmDialog
        open={!!deleteTarget}
        title="تأكيد الإيقاف"
        message={
          deleteTarget
            ? <>هل أنت متأكد من إيقاف عقار <strong>{deleteTarget.title}</strong>؟</>
            : ""
        }
        confirmLabel="إيقاف"
        variant="danger"
        loading={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
