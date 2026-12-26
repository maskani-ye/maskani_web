"use client";

import { useState, useEffect, useMemo } from "react";
import { MarketLink } from "@/components/nav/MarketLink";
import { useRouter } from "next/navigation";
import Link from "@/components/nav/MarketLink";
import { api, getErrorMessage } from "@/lib/api";
import { endpoints } from "@/lib/endpoints";
import { useAuth } from "@/context/AuthContext";
import { useAuthGate } from "@/context/AuthGate";
import { useCity } from "@/context/CityContext";
import type { City, PropertyTypeItem } from "@/types";
import { Button } from "@/components/ui/Button";
import { PageHeader } from "@/components/ui/PageHeader";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { PhoneField } from "@/components/ui/PhoneField";
import { MoneyInput } from "@/components/ui/MoneyInput";
import * as AppIcons from "@/lib/core/themes/app_icons";
import { toast } from "sonner";
import { SuggestDescriptionButton } from "@/components/ai/SuggestDescriptionButton";
import { ImproveTextButton } from "@/components/ai/ImproveTextButton";
import { CURRENCIES } from "@/lib/utils";

// أنواع العقارات تُجلب من الجدول الذي تديره اللوحة لا من قائمة مجمّدة هنا:
// حتى يستطيع الباحث أن يطلب «مزرعة» أو «مكتب» تماماً كما ينشرها الناشر.
const OFFER_TYPE_OPTS = [
  { value: "sale", label: "للشراء" },
  { value: "rent_monthly", label: "إيجار شهري" },
  { value: "rent_yearly", label: "إيجار سنوي" },
  { value: "rent_daily", label: "إيجار يومي" },
  { value: "any", label: "أي نوع" },
];
// المصدر الموحّد للعملات — لا تُكرَّر القائمة في الصفحات.
const CURRENCY_OPTS = CURRENCIES.map((c) => ({ value: c.value, label: c.label }));

export default function CreateRequestPage() {
  const { user, loading: authLoading } = useAuth();
  const { requireAuth } = useAuthGate();
  const { cityId: globalCityId } = useCity();
  const router = useRouter();
  const [cities, setCities] = useState<City[]>([]);
  const [saving, setSaving] = useState(false);
  const [propertyTypes, setPropertyTypes] = useState<PropertyTypeItem[]>([]);
  const [form, setForm] = useState({
    property_type: "any",
    offer_type: "any",
    city: "",
    neighborhood: "",
    budget_min: "",
    budget_max: "",
    currency: "YER",
    rooms_needed: "",
    additional_specs: "",
    video_url: "",
    contact_phone: "",
    duration_days: "30",
  });

  // تعبئة المدينة والحيّ من الرابط — تأتي من صفحة حيٍّ لا عقار فيه
  // («اطلب عقاراً في حي …»). `window.location` لا `useSearchParams`: الأخير
  // يستلزم حدّ Suspense وإلّا سقط البناء المسبق للصفحة. التأثير يُعلَن قبل
  // تعبئة المدينة العامّة ويكتب فوقها دون شرط، فيفوز ما جاء في الرابط.
  useEffect(() => {
    try {
      const sp = new URLSearchParams(window.location.search);
      const city = sp.get("city");
      const neighborhood = sp.get("neighborhood");
      if (city || neighborhood) {
        setForm((p) => ({
          ...p,
          ...(city ? { city } : {}),
          ...(neighborhood ? { neighborhood } : {}),
        }));
      }
    } catch { /* رابط مشوّه — نبقى على القيم الافتراضية */ }
  }, []);

  useEffect(() => {
    api
      .get<{ results: PropertyTypeItem[] }>(endpoints.propertyTypes, { params: { limit: 100 } })
      .then(({ data }) => setPropertyTypes(data.results ?? []))
      .catch(() => setPropertyTypes([]));
  }, []);

  // «أي نوع» يبقى أوّل الخيارات: أغلب الباحثين لا يقيّدون أنفسهم بنوع واحد.
  const propertyTypeOpts = useMemo(
    () => [
      { value: "any", label: "أي نوع" },
      ...propertyTypes.map((p) => ({ value: p.slug, label: p.name_ar })),
    ],
    [propertyTypes]
  );

  // ⚠️ **لا بوّابة دخول عند الفتح** — الدرس نفسه في صفحة نشر العقار. كانت
  // الصفحة لا تُرسم للزائر المجهول وتطرده للرئيسية إن أغلق نافذة الدخول، فزرّ
  // «اطلب عقاراً في حي …» على صفحات الأحياء كان يفتح نافذة دخولٍ لا نموذجاً.
  // يملأ أوّلاً، ولا نطلب الدخول إلا عند الإرسال، ويُستأنف الإرسال بما كتب.

  useEffect(() => {
    api.get("/cities/").then((r) => setCities(r.data.results ?? [])).catch(() => {});
  }, []);

  useEffect(() => {
    if (user?.phone) setForm((p) => (p.contact_phone ? p : { ...p, contact_phone: user.phone }));
  }, [user]);

  // المدينة الافتراضية: المدينة العالمية المختارة ثم مدينة المستخدم (قابلة للتغيير).
  useEffect(() => {
    setForm((p) => {
      if (p.city) return p;
      const def = globalCityId || (user?.city ? String(user.city) : "");
      return def ? { ...p, city: def } : p;
    });
  }, [user, globalCityId]);

  const setField = (k: string, v: string) => setForm((p) => ({ ...p, [k]: v }));

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.property_type || !form.offer_type || !form.city) {
      toast.error("يرجى تعبئة الحقول المطلوبة");
      return;
    }
    if (!user) {
      requireAuth(() => { void submitRequest(); });
      return;
    }
    void submitRequest();
  };

  const submitRequest = async () => {
    setSaving(true);
    try {
      const payload: Record<string, unknown> = {
        property_type: form.property_type,
        offer_type: form.offer_type,
        city: Number(form.city),
        currency: form.currency,
        duration_days: Number(form.duration_days) || 30,
      };
      if (form.neighborhood) payload.neighborhood = form.neighborhood;
      if (form.budget_min) payload.budget_min = form.budget_min;
      if (form.budget_max) payload.budget_max = form.budget_max;
      if (form.rooms_needed) payload.rooms_needed = Number(form.rooms_needed);
      if (form.additional_specs) payload.additional_specs = form.additional_specs;
      if (form.video_url) payload.video_url = form.video_url;
      if (form.contact_phone) payload.contact_phone = form.contact_phone;

      const { data } = await api.post("/requests/create/", payload);
      toast.success("تم نشر طلبك");
      // خادم الإنشاء قد لا يُرجع id — نعود لقائمة الطلبات في هذه الحالة
      router.push(data?.id ? `/requests/${data.id}` : "/requests");
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  if (authLoading) return null;

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 py-8">
      <div className="flex items-center gap-2 text-body text-muted mb-6">
        <MarketLink href="/requests" className="hover:text-primary">طلبات العملاء</MarketLink>
        <AppIcons.altArrowRight className="h-3.5 w-3.5" />
        <span className="text-muted-700 font-medium">طلب جديد</span>
      </div>

      <div className="mb-6">
        <PageHeader icon={<AppIcons.penNewSquare />} title="نشر طلب عقار"
          subtitle="اكتب ما تبحث عنه ودع أصحاب العقارات يتواصلون معك" />
      </div>

      <form onSubmit={handleSubmit} className="bg-white rounded-3xl card-shadow p-6 space-y-5">
        <div className="grid grid-cols-2 gap-4">
          <Select label="نوع العقار المطلوب" options={propertyTypeOpts} value={form.property_type} onChange={(e) => setField("property_type", e.target.value)} required />
          <Select label="نوع العرض" options={OFFER_TYPE_OPTS} value={form.offer_type} onChange={(e) => setField("offer_type", e.target.value)} required />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <Select label="المدينة" options={cities.map((c) => ({ value: c.id, label: c.name_ar }))} value={form.city} onChange={(e) => setField("city", e.target.value)} placeholder="اختر المدينة" required />
          <Input label="الحي المفضّل" placeholder="اختياري" value={form.neighborhood} onChange={(e) => setField("neighborhood", e.target.value)} />
        </div>

        <div className="grid grid-cols-3 gap-4">
          <div>
            <label className="text-body font-semibold text-muted-700 mb-1.5 block">أقل ميزانية</label>
            <MoneyInput value={form.budget_min} onChange={(raw) => setField("budget_min", raw)} placeholder="اختياري" />
          </div>
          <div>
            <label className="text-body font-semibold text-muted-700 mb-1.5 block">أعلى ميزانية</label>
            <MoneyInput value={form.budget_max} onChange={(raw) => setField("budget_max", raw)} placeholder="اختياري" />
          </div>
          <Select label="العملة" options={CURRENCY_OPTS} value={form.currency} onChange={(e) => setField("currency", e.target.value)} />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <Input label="عدد الغرف المطلوبة" type="number" placeholder="أي عدد" value={form.rooms_needed} onChange={(e) => setField("rooms_needed", e.target.value)} />
          <Input label="مدة الطلب (أيام)" type="number" placeholder="30" value={form.duration_days} onChange={(e) => setField("duration_days", e.target.value)} hint="1 إلى 90 يوماً" />
        </div>

        <div>
          <div className="flex items-center justify-between gap-2 mb-1.5">
            <label className="block min-w-0 truncate text-body font-semibold text-muted-700">مواصفات إضافية</label>
            <SuggestDescriptionButton kind="request" title={"طلب عقاري"} fields={{ "النوع": form.property_type, "العرض": form.offer_type, "الحي": form.neighborhood }} onSuggest={(d) => setField("additional_specs", d)} />
            {form.additional_specs?.trim().length >= 10 && (
              <ImproveTextButton kind="request" text={form.additional_specs} onImprove={(d) => setField("additional_specs", d)} />
            )}
          </div>
          <textarea
            value={form.additional_specs}
            onChange={(e) => setField("additional_specs", e.target.value)}
            rows={4}
            placeholder="اذكر أي تفاصيل تساعد أصحاب العقارات على فهم طلبك..."
            className="w-full border border-muted-200 rounded-xl px-4 py-3 text-body focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary resize-none"
          />
        </div>

        <Input
          label="رابط فيديو يوتيوب (اختياري)"
          placeholder="https://youtu.be/..."
          dir="ltr"
          value={form.video_url}
          onChange={(e) => setField("video_url", e.target.value)}
        />

        <PhoneField label="رقم التواصل" value={form.contact_phone} onChange={(v) => setField("contact_phone", v)} />

        <Button type="submit" fullWidth loading={saving} size="lg">
          <AppIcons.penNewSquare className="h-4 w-4" /> نشر الطلب
        </Button>
      </form>
    </div>
  );
}
