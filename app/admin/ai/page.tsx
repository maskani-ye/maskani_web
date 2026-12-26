"use client";

import { useState, useEffect, useCallback } from "react";
import { NUMERIC_LOCALE } from "@/lib/utils";
import { api, getErrorMessage } from "@/lib/api";
import { endpoints as ep } from "@/lib/endpoints";
import { PageHeader } from "@/components/ui/PageHeader";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Dialog } from "@/components/ui/Dialog";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import * as AppIcons from "@/lib/core/themes/app_icons";
import { toast } from "sonner";

interface AIKey {
  id: number; name: string; provider: string; masked_key: string; base_url: string;
  default_model: string; is_active: boolean; last_used_at: string | null;
  last_error: string; last_error_at: string | null;
  /** حالة الحصّة: شغّال · خلص الحدّ (يتجدّد في quota_resets_at) · موقوف. */
  status?: "ok" | "exhausted" | "suspended"; status_display?: string; status_reason?: string;
  quota_resets_at?: string | null; last_checked_at?: string | null; last_latency_ms?: number | null;
}
interface Provider {
  id: number; name: string; slug: string; base_url: string; default_model: string;
  simple_model: string; sensitive_model: string;
  is_active: boolean; order: number; keys_count: number;
}
interface RemoteUsage {
  ok: boolean; error?: string;
  key?: { label?: string; usage?: number; limit?: number | null; limit_remaining?: number | null; is_free_tier?: boolean };
  credits?: { total_credits?: number; total_usage?: number; remaining?: number | null };
}
interface ModelOption { id: string; label: string }
interface ModelsResult { ok: boolean; models: ModelOption[]; error?: string }

interface TestResult {
  ok: boolean; provider?: string; model?: string; reply?: string;
  error?: string; error_type?: string; elapsed_ms?: number;
  usage?: { prompt_tokens?: number; completion_tokens?: number; total_tokens?: number };
}
interface CatalogEntry {
  slug: string; name: string; base_url: string; default_model: string;
  free_quota: string; keys_url: string; openai_compatible: boolean;
  registered: boolean; has_key: boolean;
}
interface LocalStats { total_requests: number; success: number; error: number; total_tokens: number; last_24h: number; by_task: { task_name: string; n: number; tokens: number }[] }
interface Tiers { simple_model: string; sensitive_model: string; tasks: { name: string; description: string; sensitive: boolean; tier: string; model: string }[] }

const emptyKey = { name: "", provider: "openrouter", api_key: "", default_model: "" };
const emptyProv = { name: "", slug: "", base_url: "", default_model: "", simple_model: "", sensitive_model: "", is_active: true };

const money = (v: number | null | undefined) => (typeof v === "number" ? `$${v.toFixed(4)}` : "—");
const fmt = (n: number) => n.toLocaleString(NUMERIC_LOCALE);

export default function AdminAIPage() {
  const [keys, setKeys] = useState<AIKey[]>([]);
  const [providers, setProviders] = useState<Provider[]>([]);
  const [local, setLocal] = useState<LocalStats | null>(null);
  const [tiers, setTiers] = useState<Tiers | null>(null);
  const [loading, setLoading] = useState(true);
  const [localLoading, setLocalLoading] = useState(false);

  // محرّر المفتاح
  const [editing, setEditing] = useState<AIKey | null>(null);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ ...emptyKey });
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<AIKey | null>(null);
  const [busy, setBusy] = useState(false);
  // إحصائيات مفتاح مفرد
  const [statsKey, setStatsKey] = useState<AIKey | null>(null);
  const [statsData, setStatsData] = useState<RemoteUsage | null>(null);
  const [statsLoading, setStatsLoading] = useState(false);
  // محرّر المزوّد
  const [provEditing, setProvEditing] = useState<Provider | null>(null);
  const [provOpen, setProvOpen] = useState(false);
  const [provForm, setProvForm] = useState({ ...emptyProv });
  const [provSaving, setProvSaving] = useState(false);
  const [provDelete, setProvDelete] = useState<Provider | null>(null);

  // اختبار النموذج النشط
  const [testPrompt, setTestPrompt] = useState("");
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<TestResult | null>(null);
  // كتالوج المزوّدين المجّانيين
  const [catalog, setCatalog] = useState<CatalogEntry[]>([]);
  // نماذج المزوّد المختار — تُجلب حيّةً بمفتاحه (لا قائمة مكتوبة في الشيفرة)
  const [models, setModels] = useState<ModelsResult | null>(null);
  const [modelsLoading, setModelsLoading] = useState(false);

  const fetchAll = useCallback(async () => {
    setLoading(true);
    try {
      const [k, p, c] = await Promise.all([
        api.get<AIKey[]>(ep.admin.aiKeys),
        api.get<Provider[]>(ep.admin.aiProviders),
        api.get<CatalogEntry[]>(ep.admin.aiProvidersCatalog),
      ]);
      setKeys(Array.isArray(k.data) ? k.data : []);
      setProviders(Array.isArray(p.data) ? p.data : []);
      setCatalog(Array.isArray(c.data) ? c.data : []);
    } catch (err) { toast.error(getErrorMessage(err)); }
    finally { setLoading(false); }
  }, []);

  const fetchLocal = useCallback(async () => {
    setLocalLoading(true);
    try {
      const res = await api.get<{ local: LocalStats; tiers: Tiers }>(ep.admin.aiUsage);
      setLocal(res.data.local);
      setTiers(res.data.tiers);
    } catch { /* إضافي */ }
    finally { setLocalLoading(false); }
  }, []);

  useEffect(() => { fetchAll(); fetchLocal(); }, [fetchAll, fetchLocal]);

  const activeKey = keys.find((k) => k.is_active) || null;
  const provName = (slug: string) => providers.find((p) => p.slug === slug)?.name || slug;

  // ── مفاتيح ──
  const openStats = useCallback(async (key: AIKey) => {
    setStatsKey(key); setStatsData(null); setStatsLoading(true);
    try {
      const res = await api.get<RemoteUsage>(ep.admin.aiKeyUsage(key.id));
      setStatsData(res.data);
    } catch (err) { setStatsData({ ok: false, error: getErrorMessage(err) }); }
    finally { setStatsLoading(false); }
  }, []);

  const openNew = () => {
    const slug = providers[0]?.slug || "openrouter";
    setEditing(null); setForm({ ...emptyKey, provider: slug }); setOpen(true);
    setModels(null);
  };
  const openEdit = (k: AIKey) => {
    setEditing(k); setForm({ name: k.name, provider: k.provider, api_key: "", default_model: k.default_model });
    setOpen(true); loadModels(k.provider);
  };
  const setF = <K extends keyof typeof form>(k: K, v: (typeof form)[K]) => setForm((p) => ({ ...p, [k]: v }));

  const save = async () => {
    if (!form.name.trim()) { toast.error("الاسم مطلوب"); return; }
    if (!editing && !form.api_key.trim()) { toast.error("المفتاح مطلوب"); return; }
    setSaving(true);
    try {
      const payload: Record<string, string> = { name: form.name.trim(), provider: form.provider, default_model: form.default_model.trim() };
      if (form.api_key.trim()) payload.api_key = form.api_key.trim();
      if (editing) await api.patch(ep.admin.aiKey(editing.id), payload);
      else await api.post(ep.admin.aiKeys, payload);
      toast.success(editing ? "تم حفظ المفتاح" : "تمت إضافة المفتاح");
      setOpen(false); fetchAll();
    } catch (err) { toast.error(getErrorMessage(err)); }
    finally { setSaving(false); }
  };

  const [checking, setChecking] = useState<number | "all" | null>(null);
  const checkKey = async (k: AIKey) => {
    setChecking(k.id);
    try {
      const { data } = await api.post<AIKey>(ep.admin.aiKeyCheck(k.id));
      setKeys((list) => list.map((x) => (x.id === data.id ? data : x)));
      toast.success(`«${k.name}»: ${data.status_display || data.status}`);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setChecking(null);
    }
  };
  const checkAll = async () => {
    setChecking("all");
    try {
      const { data } = await api.post<{ keys: AIKey[] }>(ep.admin.aiKeysCheckAll);
      setKeys(data.keys || []);
      toast.success("فُحصت المفاتيح كلّها");
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setChecking(null);
    }
  };

  const setActive = async (k: AIKey) => {
    try {
      await api.post(ep.admin.aiKeySetActive(k.id));
      toast.success(`«${k.name}» صار المفتاح النشط`);
      fetchAll();
    } catch (err) { toast.error(getErrorMessage(err)); }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setBusy(true);
    try {
      await api.delete(ep.admin.aiKey(deleteTarget.id));
      setDeleteTarget(null);
      toast.success("تم حذف المفتاح");
      fetchAll();
    } catch (err) { toast.error(getErrorMessage(err)); }
    finally { setBusy(false); }
  };

  // ── مزوّدون ──
  const openNewProv = () => { setProvEditing(null); setProvForm({ ...emptyProv, order: providers.length } as typeof emptyProv); setProvOpen(true); setModels(null); };
  const openEditProv = (p: Provider) => {
    setProvEditing(p);
    setProvForm({ name: p.name, slug: p.slug, base_url: p.base_url, default_model: p.default_model, simple_model: p.simple_model, sensitive_model: p.sensitive_model, is_active: p.is_active });
    setProvOpen(true); loadModels(p.slug);
  };
  const setPF = <K extends keyof typeof provForm>(k: K, v: (typeof provForm)[K]) => setProvForm((p) => ({ ...p, [k]: v }));

  const saveProv = async () => {
    if (!provForm.name.trim()) { toast.error("اسم المزوّد مطلوب"); return; }
    setProvSaving(true);
    try {
      const payload = { name: provForm.name.trim(), slug: provForm.slug.trim(), base_url: provForm.base_url.trim(), default_model: provForm.default_model.trim(), simple_model: provForm.simple_model.trim(), sensitive_model: provForm.sensitive_model.trim(), is_active: provForm.is_active };
      if (provEditing) await api.patch(ep.admin.aiProvider(provEditing.id), payload);
      else await api.post(ep.admin.aiProviders, payload);
      toast.success(provEditing ? "تم حفظ المزوّد" : "تمت إضافة المزوّد");
      setProvOpen(false); fetchAll();
    } catch (err) { toast.error(getErrorMessage(err)); }
    finally { setProvSaving(false); }
  };

  /**
   * يجلب نماذج مزوّد بمفتاحٍ بعينه — حيّةً من المزوّد نفسه.
   *
   * ⚠️ **بمفتاح النموذج الجاري إنشاؤه لا بمفتاحٍ محفوظ**: حسابان لدى المزوّد
   * نفسه قد يريان كتالوجين مختلفين (مقاس 2026‑08‑27: كتالوج Cerebras المجّاني
   * نموذجان، وGroq أربعة عشر). لذلك يُمرَّر المفتاح المكتوب في النموذج إن وُجد.
   */
  const loadModels = useCallback(async (provider: string, apiKey?: string) => {
    if (!provider) { setModels(null); return; }
    setModelsLoading(true); setModels(null);
    try {
      const res = await api.post<ModelsResult>(ep.admin.aiProbeModels, {
        provider, ...(apiKey ? { api_key: apiKey } : {}),
      });
      setModels(res.data);
    } catch (err) {
      setModels({ ok: false, models: [], error: getErrorMessage(err) });
    } finally { setModelsLoading(false); }
  }, []);

  /**
   * يختبر النموذج النشط بنداء حقيقي.
   *
   * ⚠️ **الخطأ نتيجةٌ لا فشل**: الخادم يعيد 200 بـ`ok:false` ورسالة، فلا نعرض
   * «تعذّر الاتصال» — بل السبب نفسه («النموذج لم يعد متاحاً»، «تجاوزت الحصّة»)،
   * وهو الغرض كلّه من الحقل.
   */
  const runTest = async () => {
    setTesting(true); setTestResult(null);
    try {
      const res = await api.post<TestResult>(ep.admin.aiTestActive,
        testPrompt.trim() ? { prompt: testPrompt.trim() } : {});
      setTestResult(res.data);
      if (res.data.ok) toast.success(`النموذج يعمل — ${res.data.model}`);
      else toast.error("النموذج لم يستجب");
    } catch (err) {
      setTestResult({ ok: false, error: getErrorMessage(err) });
    } finally { setTesting(false); }
  };

  const confirmDeleteProv = async () => {
    if (!provDelete) return;
    setBusy(true);
    try {
      await api.delete(ep.admin.aiProvider(provDelete.id));
      setProvDelete(null);
      toast.success("تم حذف المزوّد");
      fetchAll();
    } catch (err) { toast.error(getErrorMessage(err)); }
    finally { setBusy(false); }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <PageHeader icon={<AppIcons.stars />} title="الذكاء الاصطناعي" subtitle="إدارة المزوّدين والمفاتيح وتفاصيل الاستخدام"
        actions={<Button onClick={openNew}><AppIcons.addCircle className="h-4 w-4" /> مفتاح جديد</Button>} />

      {/* ── المفتاح النشط الآن — بارز جداً ── */}
      {activeKey ? (
        <div className="rounded-2xl border-2 border-primary bg-primary/5 p-5">
          <div className="flex items-center gap-2 text-primary font-bold mb-2">
            <AppIcons.checkCircle className="h-5 w-5" /> المفتاح المُستخدَم الآن
          </div>
          <div className="flex items-center gap-3 flex-wrap">
            <span className="text-h3 font-extrabold text-ink">{activeKey.name}</span>
            <Badge variant="info">{provName(activeKey.provider)}</Badge>
            <span dir="ltr" className="font-mono text-caption bg-white px-2 py-1 rounded border border-primary/20">{activeKey.masked_key}</span>
          </div>
          <p className="text-caption text-muted mt-2">هذا هو المفتاح الذي تعمل به المنصّة فعلياً. لتبديله، اضغط «تفعيل» على مفتاح آخر في القائمة أدناه.</p>
        </div>
      ) : (
        <div className="rounded-2xl border-2 border-warning-200 bg-warning-50 p-5 text-warning-700 text-body">
          ⚠️ لا يوجد مفتاح نشط — أضِف مفتاحاً وفعّله لبدء استخدام الذكاء الاصطناعي.
        </div>
      )}

      {/* ── اختبار النموذج النشط ── */}
      <div className="bg-white rounded-2xl shadow-e2 p-5">
        <h2 className="font-bold text-ink flex items-center gap-2 mb-1">
          <AppIcons.play className="h-5 w-5 text-primary" /> اختبار النموذج النشط
        </h2>
        <p className="text-caption text-muted mb-4">
          نداء حقيقي بالمفتاح النشط — يكشف المفتاح الميّت أو معرّف النموذج المتقاعد
          قبل أن يصطدم به المستخدم. اتركه فارغاً لاستخدام سؤال تجريبي.
        </p>
        <div className="flex flex-col sm:flex-row gap-2">
          <Input value={testPrompt} onChange={(e) => setTestPrompt(e.target.value)}
            placeholder="اكتب سؤالاً للنموذج (اختياري)" className="flex-1"
            onKeyDown={(e) => { if (e.key === "Enter" && !testing) runTest(); }} />
          <Button onClick={runTest} loading={testing} disabled={!activeKey}>
            <AppIcons.play className="h-4 w-4" /> شغّل الاختبار
          </Button>
        </div>

        {testResult && (
          <div className={`mt-4 rounded-xl border p-4 ${testResult.ok ? "border-success-200 bg-success-50/60" : "border-danger-200 bg-danger-50/60"}`}>
            <div className="flex items-center gap-2 flex-wrap text-body font-bold mb-2">
              {testResult.ok
                ? <><AppIcons.checkCircle className="h-4 w-4 text-success-600" /><span className="text-success-700">النموذج يعمل</span></>
                : <><AppIcons.dangerTriangle className="h-4 w-4 text-danger-500" /><span className="text-danger-600">فشل الاختبار</span></>}
              {testResult.model && <span dir="ltr" className="font-mono text-caption bg-white px-1.5 py-0.5 rounded border">{testResult.model}</span>}
              {typeof testResult.elapsed_ms === "number" &&
                <span className="text-caption font-normal text-muted">{fmt(Math.round(testResult.elapsed_ms))} م.ث</span>}
              {testResult.usage?.total_tokens != null &&
                <span className="text-caption font-normal text-muted">{fmt(testResult.usage.total_tokens)} رمزاً</span>}
            </div>
            <p className="text-body text-ink whitespace-pre-wrap leading-relaxed">
              {testResult.ok ? testResult.reply : testResult.error}
            </p>
          </div>
        )}
      </div>

      {/* ── إحصاء طلبات المنصّة ── */}
      {local && (
        <div className="bg-white rounded-2xl shadow-e2 p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-bold text-ink flex items-center gap-2"><AppIcons.chartSquare className="h-5 w-5 text-primary" /> إحصاء طلبات المنصّة</h2>
            <button onClick={fetchLocal} disabled={localLoading} title="تحديث" className="w-9 h-9 rounded-lg bg-muted-50 hover:bg-primary/10 flex items-center justify-center">
              <AppIcons.refresh className={`h-4 w-4 text-muted ${localLoading ? "animate-spin" : ""}`} />
            </button>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
            <Stat label="إجمالي الطلبات" value={fmt(local.total_requests)} />
            <Stat label="ناجحة" value={fmt(local.success)} tone="green" />
            <Stat label="فاشلة" value={fmt(local.error)} tone={local.error ? "red" : "default"} />
            <Stat label="إجمالي التوكنات" value={fmt(local.total_tokens)} />
            <Stat label="آخر 24 ساعة" value={fmt(local.last_24h)} />
          </div>
        </div>
      )}

      {/* ── توزيع النماذج (استراتيجية مختلطة) ── */}
      {tiers && (
        <div className="bg-white rounded-2xl shadow-e2 p-5">
          <h2 className="font-bold text-ink mb-1">توزيع النماذج (مختلط)</h2>
          <p className="text-caption text-muted mb-4">المهام البسيطة تعمل بنموذج مجاني، والحسّاسة بنموذج مدفوع — توفيراً للتكلفة. النماذج التالية مأخوذة من <b>المزوّد النشط</b> (تُضبط لكل مزوّد في قسم «المزوّدون» أدناه، لأن المعرّفات تختلف بينها).</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-4">
            <div className="rounded-xl border border-success-100 bg-success-50/50 p-3">
              <p className="text-caption text-success-700 font-semibold mb-1">🆓 المهام البسيطة → مجاني</p>
              <p dir="ltr" className="font-mono text-caption text-muted text-left break-all">{tiers.simple_model}</p>
            </div>
            <div className="rounded-xl border border-warning-100 bg-warning-50/50 p-3">
              <p className="text-caption text-warning-700 font-semibold mb-1">💳 المهام الحسّاسة → مدفوع</p>
              <p dir="ltr" className="font-mono text-caption text-muted text-left break-all">{tiers.sensitive_model}</p>
            </div>
          </div>
          <div className="space-y-1.5">
            {tiers.tasks.map((t) => (
              <div key={t.name} className="flex items-center gap-2 text-body py-1.5 border-b border-muted-50 last:border-0">
                <span className="font-semibold text-ink" dir="ltr">{t.name}</span>
                <Badge variant={t.sensitive ? "warning" : "success"}>{t.sensitive ? "مدفوع" : "مجاني"}</Badge>
                <span className="text-caption text-muted truncate flex-1 text-left" dir="ltr">{t.model}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── قائمة المفاتيح ── */}
      <div className="bg-white rounded-2xl shadow-e2 overflow-hidden">
        <div className="px-5 py-3 border-b border-muted-100 flex items-center justify-between gap-3">
          <div>
            <h2 className="font-bold text-ink">المفاتيح</h2>
            <p className="text-caption text-muted">يُفحص كل مفتاح عبر مزوّده كل ٢٤ ساعة، والمنتهية حصّته يُفحص في موعد تجدّدها. التبديل التلقائي لا يذهب إلا إلى مفتاحٍ «شغّال».</p>
          </div>
          <button onClick={checkAll} disabled={checking === "all"}
            className="shrink-0 text-caption font-bold px-3 h-9 rounded-lg bg-primary text-white hover:bg-primary/90 flex items-center gap-1 disabled:opacity-60">
            <AppIcons.refresh className={`h-4 w-4 ${checking === "all" ? "animate-spin" : ""}`} /> افحص الكل
          </button>
        </div>
        {loading ? (
          <div className="divide-y divide-muted-100">{[0, 1].map((i) => <div key={i} className="h-16 bg-muted-50 animate-pulse m-3 rounded-xl" />)}</div>
        ) : keys.length === 0 ? (
          <div className="py-16 text-center text-muted"><AppIcons.stars className="h-12 w-12 mx-auto mb-3 opacity-30" /><p>لا مفاتيح بعد — أضِف أول مفتاح</p></div>
        ) : (
          <div className="p-3 space-y-2">
            {keys.map((key) => (
              <div key={key.id} className={`flex items-center gap-4 p-3.5 rounded-xl transition-colors ${key.is_active ? "border-2 border-primary bg-primary/5" : "border border-muted-100 hover:bg-muted-50/70"}`}>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="font-bold text-ink text-body">{key.name}</h3>
                    {key.is_active
                      ? <span className="inline-flex items-center gap-1 text-caption font-bold text-white bg-primary px-2 py-0.5 rounded-full"><AppIcons.checkCircle className="h-3.5 w-3.5" /> نشط الآن</span>
                      : <span className="text-caption text-muted bg-muted-100 px-2 py-0.5 rounded-full">غير نشط</span>}
                    <Badge variant="info">{provName(key.provider)}</Badge>
                    <KeyStatus k={key} />
                  </div>
                  <div className="flex items-center gap-3 text-caption text-muted mt-1 flex-wrap">
                    <span dir="ltr" className="font-mono bg-muted-100 px-1.5 py-0.5 rounded">{key.masked_key || "—"}</span>
                    {key.last_used_at && <span>آخر استخدام: {new Date(key.last_used_at).toLocaleDateString(NUMERIC_LOCALE)}</span>}
                    {key.last_checked_at && <span>آخر فحص: {when(key.last_checked_at)}</span>}
                    {key.status === "ok" && key.last_latency_ms != null && <span>يردّ في {fmt(key.last_latency_ms)} م.ث</span>}
                  </div>
                  {key.status === "exhausted" && key.quota_resets_at && (
                    <p className="text-caption text-warning-700 mt-1">يتجدّد {when(key.quota_resets_at)} — يُفحص تلقائياً في موعده ويعود «شغّالاً».</p>
                  )}
                  {key.status !== "ok" && key.status_reason && <p className="text-caption text-danger-500 mt-1 line-clamp-1" title={key.status_reason}>السبب: {key.status_reason}</p>}
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button onClick={() => checkKey(key)} disabled={checking === key.id} title="افحص الآن"
                    className="text-caption font-bold px-3 h-9 rounded-lg bg-muted-50 hover:bg-primary/10 text-ink flex items-center gap-1 disabled:opacity-50">
                    <AppIcons.refresh className={`h-4 w-4 ${checking === key.id ? "animate-spin" : ""}`} /> افحص
                  </button>
                  {!key.is_active && key.status === "ok" && (
                    <button onClick={() => setActive(key)} className="text-caption font-bold px-3 h-9 rounded-lg bg-primary text-white hover:bg-primary/90 flex items-center gap-1">
                      <AppIcons.checkCircle className="h-4 w-4" /> تفعيل
                    </button>
                  )}
                  <button onClick={() => openStats(key)} title="الإحصائيات" className="w-9 h-9 rounded-lg bg-muted-50 hover:bg-primary/10 flex items-center justify-center"><AppIcons.chartSquare className="h-4 w-4 text-muted" /></button>
                  <button onClick={() => openEdit(key)} title="تعديل" className="w-9 h-9 rounded-lg bg-muted-50 hover:bg-primary/10 flex items-center justify-center"><AppIcons.pen className="h-4 w-4 text-muted" /></button>
                  <button onClick={() => setDeleteTarget(key)} title="حذف" className="w-9 h-9 rounded-lg bg-danger-50 hover:bg-danger-100 flex items-center justify-center"><AppIcons.trashBinMinimalistic className="h-4 w-4 text-danger-500" /></button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* ── المزوّدون ── */}
      <div className="bg-white rounded-2xl shadow-e2 overflow-hidden">
        <div className="px-5 py-3 border-b border-muted-100 flex items-center justify-between">
          <h2 className="font-bold text-ink flex items-center gap-2"><AppIcons.serverSquare className="h-5 w-5 text-primary" /> المزوّدون</h2>
          <Button size="sm" variant="outline" onClick={openNewProv}><AppIcons.addCircle className="h-4 w-4" /> مزوّد جديد</Button>
        </div>
        {providers.length === 0 ? (
          <div className="py-10 text-center text-muted text-body">لا مزوّدون بعد</div>
        ) : (
          <div className="divide-y divide-muted-100">
            {providers.map((p) => (
              <div key={p.id} className="flex items-center gap-4 p-4 hover:bg-muted-50/70 transition-colors">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="font-bold text-ink text-body">{p.name}</h3>
                    <span dir="ltr" className="font-mono text-caption bg-muted-100 px-1.5 py-0.5 rounded text-muted">{p.slug}</span>
                    {p.keys_count > 0 && <Badge variant="info">{p.keys_count} مفتاح</Badge>}
                    {!p.is_active && <Badge variant="default">معطّل</Badge>}
                  </div>
                  <p dir="ltr" className="text-caption text-muted mt-1 truncate text-left">{p.base_url || "عنوان API الافتراضي (OpenRouter)"}</p>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button onClick={() => openEditProv(p)} title="تعديل" className="w-9 h-9 rounded-lg bg-muted-50 hover:bg-primary/10 flex items-center justify-center"><AppIcons.pen className="h-4 w-4 text-muted" /></button>
                  <button onClick={() => setProvDelete(p)} title="حذف" className="w-9 h-9 rounded-lg bg-danger-50 hover:bg-danger-100 flex items-center justify-center"><AppIcons.trashBinMinimalistic className="h-4 w-4 text-danger-500" /></button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <p className="text-caption text-muted leading-relaxed">
        المزوّدون متوافقون مع OpenAI — يكفي تحديد «عنوان API» لكلٍّ (اختياري؛ يُستخدم عنوان OpenRouter عند تركه فارغاً).
        كل مفتاح يختار مزوّده من القائمة. المفتاح النشط (واحد فقط) هو ما تعمل به المنصّة. لا يُعرض المفتاح كاملاً بعد الحفظ.
      </p>

      {/* محرّر المفتاح */}
      <Dialog open={open} onClose={() => setOpen(false)} title={editing ? "تعديل المفتاح" : "مفتاح جديد"}>
        <div className="space-y-4">
          <Input label="الاسم (وصف مميّز)" value={form.name} onChange={(e) => setF("name", e.target.value)} required />
          <Select label="المزوّد"
            options={providers.map((p) => ({ value: p.slug, label: p.name }))}
            value={form.provider}
            onChange={(e) => { setF("provider", e.target.value); setF("default_model", ""); setModels(null); }} />
          <Input label={editing ? "المفتاح (اتركه فارغاً للإبقاء على الحالي)" : "المفتاح (API Key)"}
            value={form.api_key} onChange={(e) => setF("api_key", e.target.value)}
            onBlur={() => form.api_key.trim() && loadModels(form.provider, form.api_key.trim())}
            dir="ltr" type="password" placeholder="sk-..." />
          <ModelPicker
            label="نموذج هذا المفتاح (اختياري — يُورَّث من المزوّد)"
            value={form.default_model} onChange={(v) => setF("default_model", v)}
            models={models} loading={modelsLoading}
            onLoad={() => loadModels(form.provider, form.api_key.trim() || undefined)} />
          <div className="flex gap-3 pt-2">
            <Button variant="outline" fullWidth onClick={() => setOpen(false)}>إلغاء</Button>
            <Button fullWidth loading={saving} onClick={save}>{editing ? "حفظ" : "إضافة"}</Button>
          </div>
        </div>
      </Dialog>

      {/* محرّر المزوّد */}
      <Dialog open={provOpen} onClose={() => setProvOpen(false)} title={provEditing ? "تعديل المزوّد" : "مزوّد جديد"}>
        <div className="space-y-4">
          <Input label="اسم المزوّد" value={provForm.name} onChange={(e) => setPF("name", e.target.value)} required placeholder="OpenRouter" />
          <Input label="المعرّف (slug) — اتركه فارغاً للتوليد الآلي" value={provForm.slug} onChange={(e) => setPF("slug", e.target.value)} dir="ltr" />
          <Input label="عنوان API (اختياري)" value={provForm.base_url} onChange={(e) => setPF("base_url", e.target.value)} dir="ltr" placeholder="https://openrouter.ai/api/v1" />
          <ModelPicker label="النموذج الافتراضي (اختياري)"
            value={provForm.default_model} onChange={(v) => setPF("default_model", v)}
            models={models} loading={modelsLoading}
            onLoad={() => loadModels(provForm.slug || provEditing?.slug || "")} />
          <div className="rounded-xl bg-muted-50 border border-muted-100 p-3 space-y-3">
            <p className="text-caption text-muted">نماذج الاستراتيجية المختلطة لهذا المزوّد (معرّفات النماذج تختلف بين المزوّدين). اتركها فارغة لاستخدام النموذج الافتراضي أعلاه.</p>
            <ModelPicker label="🆓 نموذج المهام البسيطة (مجاني)"
              value={provForm.simple_model} onChange={(v) => setPF("simple_model", v)}
              models={models} loading={modelsLoading}
              onLoad={() => loadModels(provForm.slug || provEditing?.slug || "")} />
            <ModelPicker label="💳 نموذج المهام الحسّاسة (مدفوع)"
              value={provForm.sensitive_model} onChange={(v) => setPF("sensitive_model", v)}
              models={models} loading={modelsLoading}
              onLoad={() => loadModels(provForm.slug || provEditing?.slug || "")} />
          </div>
          <label className="flex items-center gap-2 cursor-pointer">
            <input type="checkbox" checked={provForm.is_active} onChange={(e) => setPF("is_active", e.target.checked)} className="rounded" />
            <span className="text-body text-muted">مُفعّل</span>
          </label>
          <div className="flex gap-3 pt-2">
            <Button variant="outline" fullWidth onClick={() => setProvOpen(false)}>إلغاء</Button>
            <Button fullWidth loading={provSaving} onClick={saveProv}>{provEditing ? "حفظ" : "إضافة"}</Button>
          </div>
        </div>
      </Dialog>

      {/* إحصائيات مفتاح */}
      <Dialog open={!!statsKey} onClose={() => setStatsKey(null)} title={statsKey ? `إحصائيات: ${statsKey.name}` : ""}>
        {statsLoading ? (
          <div className="py-8 text-center text-muted"><AppIcons.refresh className="h-6 w-6 mx-auto animate-spin" /><p className="mt-2 text-body">جارٍ الجلب…</p></div>
        ) : !statsData ? null : !statsData.ok ? (
          <p className="text-body text-danger-500 py-4 text-center">تعذّر الجلب: {statsData.error}</p>
        ) : (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <Stat label="الاستهلاك" value={money(statsData.key?.usage)} tone="primary" />
              <Stat label="الحدّ" value={statsData.key?.limit == null ? "غير محدود" : money(statsData.key?.limit)} />
              <Stat label="المتبقّي للمفتاح" value={statsData.key?.limit_remaining == null ? "—" : money(statsData.key?.limit_remaining)} tone="green" />
              <Stat label="رصيد الحساب المتبقّي" value={money(statsData.credits?.remaining)} />
            </div>
            <div className="text-caption text-muted space-y-1 border-t border-muted-100 pt-3">
              <div className="flex justify-between"><span>إجمالي رصيد الحساب</span><span dir="ltr" className="tabular-nums">{money(statsData.credits?.total_credits)}</span></div>
              <div className="flex justify-between"><span>إجمالي الاستهلاك</span><span dir="ltr" className="tabular-nums">{money(statsData.credits?.total_usage)}</span></div>
              <div className="flex justify-between"><span>الطبقة المجانية</span><span>{statsData.key?.is_free_tier ? "نعم" : "لا"}</span></div>
            </div>
            <Button variant="outline" fullWidth onClick={() => statsKey && openStats(statsKey)}><AppIcons.refresh className="h-4 w-4" /> تحديث</Button>
          </div>
        )}
      </Dialog>

      {/* ── مزوّدون بحصص مجانية ── */}
      {catalog.length > 0 && (
        <div className="bg-white rounded-2xl shadow-e2 overflow-hidden">
          <div className="px-5 py-3 border-b border-muted-100">
            <h2 className="font-bold text-ink flex items-center gap-2">
              <AppIcons.gift className="h-5 w-5 text-primary" /> مزوّدون بحصّة مجانية
            </h2>
            <p className="text-caption text-muted mt-1">
              الحصص إرشادية وتتغيّر — راجع صفحة المزوّد قبل الاعتماد عليها. أضِف المفتاح من «مفتاح جديد» بنفس المعرّف.
            </p>
          </div>
          <div className="divide-y divide-muted-100">
            {catalog.map((c) => (
              <div key={c.slug} className="flex items-start gap-4 p-4 hover:bg-muted-50/70 transition-colors">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="font-bold text-ink text-body">{c.name}</h3>
                    <span dir="ltr" className="font-mono text-caption bg-muted-100 px-1.5 py-0.5 rounded text-muted">{c.slug}</span>
                    {c.has_key ? <Badge variant="success">له مفتاح</Badge>
                      : c.registered ? <Badge variant="warning">مسجَّل بلا مفتاح</Badge>
                      : <Badge variant="default">غير مسجَّل</Badge>}
                    {!c.openai_compatible && <Badge variant="info">واجهة خاصّة</Badge>}
                  </div>
                  <p className="text-caption text-muted mt-1 leading-relaxed">{c.free_quota}</p>
                  <p dir="ltr" className="font-mono text-caption text-muted mt-1 text-left break-all">{c.default_model}</p>
                </div>
                <a href={c.keys_url} target="_blank" rel="noopener noreferrer"
                  className="shrink-0 text-caption font-bold px-3 h-9 rounded-lg bg-muted-50 hover:bg-primary/10 text-primary flex items-center">
                  احصل على مفتاح
                </a>
              </div>
            ))}
          </div>
        </div>
      )}

      <ConfirmDialog open={!!deleteTarget} icon={<AppIcons.trashBinMinimalistic className="h-6 w-6 text-danger-500" />}
        title="حذف المفتاح؟"
        message={deleteTarget ? `«${deleteTarget.name}»${deleteTarget.is_active ? " — هذا المفتاح النشط! ستحتاج تفعيل مفتاح آخر." : " — لا يمكن التراجع."}` : ""}
        variant="danger" confirmLabel="حذف" loading={busy} onConfirm={confirmDelete} onCancel={() => setDeleteTarget(null)} />

      <ConfirmDialog open={!!provDelete} icon={<AppIcons.trashBinMinimalistic className="h-6 w-6 text-danger-500" />}
        title="حذف المزوّد؟"
        message={provDelete ? `«${provDelete.name}»${provDelete.keys_count > 0 ? ` — يملك ${provDelete.keys_count} مفتاحاً، لن يُحذف حتى تنقلها.` : " — لا يمكن التراجع."}` : ""}
        variant="danger" confirmLabel="حذف" loading={busy} onConfirm={confirmDeleteProv} onCancel={() => setProvDelete(null)} />
    </div>
  );
}

/**
 * منتقي نموذج: قائمة النماذج الحيّة للمزوّد، مع كتابة يدوية كمخرج آمن.
 *
 * ⚠️ **لا يُستبدل الإدخال اليدوي بالقائمة**: المزوّد قد يرفض السرد أو يُخفي
 * نموذجاً حديثاً، وإجبار المشرف على الاختيار من قائمة ناقصة يمنعه من استعمال
 * نموذج يعمل. القائمة تسهيل، والحقل يبقى مفتوحاً.
 */
function ModelPicker({ label, value, onChange, models, loading, onLoad }: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  models: ModelsResult | null;
  loading: boolean;
  onLoad: () => void;
}) {
  const list = models?.models ?? [];
  const known = list.some((m) => m.id === value);

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-2">
        <label className="text-caption font-semibold text-ink">{label}</label>
        <button type="button" onClick={onLoad} disabled={loading}
          className="text-caption font-bold text-primary hover:underline disabled:opacity-50 flex items-center gap-1">
          <AppIcons.refresh className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
          {list.length ? "تحديث القائمة" : "اجلب النماذج المتاحة"}
        </button>
      </div>

      {list.length > 0 && (
        <select
          value={known ? value : ""}
          onChange={(e) => onChange(e.target.value)}
          dir="ltr"
          className="w-full h-11 rounded-xl border border-muted-200 px-3 text-body text-ink bg-white text-left"
        >
          <option value="">— اختر نموذجاً ({fmt(list.length)} متاح) —</option>
          {list.map((m) => (
            <option key={m.id} value={m.id}>{m.label === m.id ? m.id : `${m.id} — ${m.label}`}</option>
          ))}
        </select>
      )}

      <Input value={value} onChange={(e) => onChange(e.target.value)} dir="ltr"
        placeholder={list.length ? "أو اكتب المعرّف يدوياً" : "معرّف النموذج"} />

      {models && !models.ok && models.error && (
        <p className="text-caption text-warning-700 leading-relaxed">{models.error}</p>
      )}
      {list.length > 0 && value && !known && (
        <p className="text-caption text-warning-700">
          هذا المعرّف ليس في قائمة المزوّد — قد يردّ 404 عند الاستخدام.
        </p>
      )}
    </div>
  );
}

const when = (iso: string) =>
  new Date(iso).toLocaleString(NUMERIC_LOCALE, { dateStyle: "medium", timeStyle: "short" });

/** شارة حالة الحصّة — اللون يقول الحالة قبل النصّ. */
function KeyStatus({ k }: { k: AIKey }) {
  if (!k.status) return null;
  const variant = k.status === "ok" ? "success" : k.status === "exhausted" ? "warning" : "danger";
  return <Badge variant={variant}>{k.status_display || k.status}</Badge>;
}

function Stat({ label, value, tone = "default" }: { label: string; value: string; tone?: "default" | "primary" | "green" | "red" }) {
  const color = tone === "primary" ? "text-primary" : tone === "green" ? "text-success-600" : tone === "red" ? "text-danger-500" : "text-ink";
  return (
    <div className="rounded-xl border border-muted-100 bg-muted-50/50 p-3">
      <p className="text-caption text-muted mb-1">{label}</p>
      <p className={`font-bold tabular-nums ${color}`}>{value}</p>
    </div>
  );
}
