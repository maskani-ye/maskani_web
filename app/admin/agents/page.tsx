"use client";

/**
 * وكلاء الذكاء — مفاتيح خادم MCP الإداري وطلبات الموافقة.
 *
 * قرار المالك (2026-12-26):
 *   • مفتاح مستقلّ لكل وكيل، يُصدَر هنا بعد تحديد نوعه، ويبقى صفّه ظاهراً
 *     (اسمه · نوعه · آخر استعمال) ويُبطَل أو يُحذف من هنا فوراً.
 *   • الوكيل ينفّذ كل شيء مباشرة، إلا الحذف والعملية الجماعية: يطلبهما فيظهران
 *     هنا، ولا يُنفَّذان إلا بموافقة المشرف من هذه الصفحة.
 *
 * ⚠️ مسارا `tokens/` و`approvals/` لجلسة المشرف وحدها: الخادم يرفضهما على مفتاح
 * الوكيل، فالموافقة لا تكون إلا من إنسان في هذه اللوحة.
 */
import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import * as AppIcons from "@/lib/core/themes/app_icons";
import { api, getErrorMessage } from "@/lib/api";
import { endpoints as ep } from "@/lib/endpoints";
import { useAuth } from "@/context/AuthContext";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { Input } from "@/components/ui/Input";
import { PageHeader } from "@/components/ui/PageHeader";
import { Select } from "@/components/ui/Select";
import { formatRelativeTime } from "@/lib/utils";
import {
  AGENTS, APPROVAL_STATES, KEY_STATES, SCOPES, UNSUPPORTED,
  type AgentKind, agentLabel, describeApproval, setupSteps,
} from "@/lib/mcpAgents";

interface McpKey {
  id: number;
  name: string;
  agent: string;
  agent_label: string;
  hint: string;
  scopes: string[];
  state: string;
  can_reveal: boolean;
  last_used_at: string | null;
  created_at: string;
}

interface Approval {
  id: number;
  token_name: string;
  agent: string;
  tool: string;
  method: string;
  path: string;
  body: unknown;
  preview: unknown;
  state: string;
  created_at: string;
  decided_at: string | null;
}

type Paged<T> = { results?: T[] } | T[];
const rowsOf = <T,>(data: Paged<T>): T[] => (Array.isArray(data) ? data : data.results ?? []);

/** كل كم يُعاد جلب طلبات الموافقة — الوكيل ينتظر ردّ المالك. */
const REFRESH_MS = 20_000;

export default function AdminAgentsPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();

  const [keys, setKeys] = useState<McpKey[]>([]);
  const [approvals, setApprovals] = useState<Approval[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [shown, setShown] = useState<{ key: McpKey; token: string } | null>(null);
  const [confirm, setConfirm] = useState<{ key: McpKey; action: "revoke" | "delete" } | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  useEffect(() => {
    if (!authLoading && (!user || user.role !== "admin")) router.push("/");
  }, [user, authLoading, router]);

  const fetchKeys = useCallback(
    () => api.get<Paged<McpKey>>(ep.admin.mcpTokens).then((res) => setKeys(rowsOf(res.data))),
    [],
  );

  const fetchApprovals = useCallback(
    () => api.get<Paged<Approval>>(ep.admin.mcpApprovals, { params: { offset: 0, limit: 30 } })
      .then((res) => setApprovals(rowsOf(res.data))),
    [],
  );

  const isAdmin = !authLoading && user?.role === "admin";
  useEffect(() => {
    if (!isAdmin) return;
    Promise.all([fetchKeys(), fetchApprovals()])
      .catch((err) => toast.error(getErrorMessage(err)))
      .finally(() => setLoading(false));
    // الطلبات تُحدَّث وحدها: الوكيل واقف ينتظر، والمالك قد لا يحدّث الصفحة.
    const timer = setInterval(() => fetchApprovals().catch(() => {}), REFRESH_MS);
    return () => clearInterval(timer);
  }, [isAdmin, fetchKeys, fetchApprovals]);

  const decide = async (approval: Approval, verdict: "approve" | "reject") => {
    setBusy(`${verdict}:${approval.id}`);
    try {
      await api.post(ep.admin.mcpApprovalDecision(approval.id, verdict));
      toast.success(verdict === "approve" ? "وافقتَ. الوكيل ينفّذ عند ندائه التالي." : "رفضتَ الطلب.");
      await fetchApprovals();
    } catch (err) {
      toast.error(getErrorMessage(err));
      await fetchApprovals().catch(() => {});
    } finally {
      setBusy(null);
    }
  };

  const reveal = async (key: McpKey) => {
    setBusy(`reveal:${key.id}`);
    try {
      const res = await api.get<{ token: string }>(ep.admin.mcpTokenSecret(key.id));
      setShown({ key, token: res.data.token });
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusy(null);
    }
  };

  const runConfirmed = async () => {
    if (!confirm) return;
    const { key, action } = confirm;
    setBusy(`${action}:${key.id}`);
    try {
      if (action === "revoke") await api.post(ep.admin.mcpTokenRevoke(key.id));
      else await api.delete(ep.admin.mcpToken(key.id));
      toast.success(action === "revoke" ? "أُبطل المفتاح وتوقّف وكيله فوراً." : "حُذف المفتاح.");
      setConfirm(null);
      await Promise.all([fetchKeys(), fetchApprovals()]);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusy(null);
    }
  };

  const pending = approvals.filter((a) => a.state === "pending");
  const decided = approvals.filter((a) => a.state !== "pending").slice(0, 8);

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      <PageHeader
        icon={<AppIcons.stars />}
        title="وكلاء الذكاء"
        subtitle="مفتاح لكل وكيل يدير المنصّة بأمرك. ينفّذ مباشرة، والحذف والعمليات الجماعية بموافقتك هنا."
        actions={<Button onClick={() => setCreating(true)}>مفتاح لوكيل جديد</Button>}
      />

      {/* ── طلبات تنتظر الموافقة ── */}
      {pending.length > 0 && (
        <section className="space-y-3">
          <h2 className="font-bold text-ink text-h3">طلبات تنتظر موافقتك ({pending.length})</h2>
          {pending.map((a) => (
            <div key={a.id} className="bg-white rounded-2xl card-shadow p-5 border border-gold-200">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-bold text-ink text-body">{describeApproval(a)}</p>
                  <p className="text-caption text-muted-500 mt-1">
                    طلبه «{a.token_name}» ({agentLabel(a.agent)}) · {formatRelativeTime(a.created_at)} · طلب رقم {a.id}
                  </p>
                </div>
                <div className="flex gap-2 shrink-0">
                  <Button size="sm" onClick={() => decide(a, "approve")} loading={busy === `approve:${a.id}`}>
                    وافق
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => decide(a, "reject")}
                    loading={busy === `reject:${a.id}`}>
                    ارفض
                  </Button>
                </div>
              </div>
              <ApprovalDetails approval={a} />
            </div>
          ))}
        </section>
      )}

      {/* ── المفاتيح ── */}
      <section className="space-y-3">
        <h2 className="font-bold text-ink text-h3">المفاتيح</h2>
        {loading ? (
          <div className="space-y-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="h-16 bg-muted-100 rounded-xl animate-pulse" />
            ))}
          </div>
        ) : keys.length === 0 ? (
          <div className="bg-white rounded-2xl card-shadow p-8 text-center text-muted-500 text-body">
            لا مفاتيح بعد. أصدر مفتاحاً لأوّل وكيل، ثم اتبع خطوات إضافته.
          </div>
        ) : (
          <div className="bg-white rounded-2xl card-shadow overflow-x-auto">
            {/* بلا التفاف: على الجوّال يُمرَّر الجدول أفقياً بدل أن تنكسر خلاياه كلمةً كلمة. */}
            <table className="w-full text-body whitespace-nowrap">
              <thead>
                <tr className="bg-muted-50 text-muted-500 text-caption">
                  <th className="text-right py-3 px-4 font-semibold">الاسم</th>
                  <th className="text-right py-3 px-4 font-semibold">الوكيل</th>
                  <th className="text-right py-3 px-4 font-semibold">الحالة</th>
                  <th className="text-right py-3 px-4 font-semibold">آخر استعمال</th>
                  <th className="text-right py-3 px-4 font-semibold">إجراء</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-muted-50">
                {keys.map((k) => {
                  const state = KEY_STATES[k.state] ?? { label: k.state, variant: "gray" as const };
                  return (
                    <tr key={k.id} className="hover:bg-muted-50/50 transition-colors">
                      <td className="py-3 px-4">
                        <p className="font-semibold text-ink">{k.name}</p>
                        <p className="text-caption text-muted-500" dir="ltr">{k.hint}…</p>
                      </td>
                      <td className="py-3 px-4 text-muted-700">{agentLabel(k.agent)}</td>
                      <td className="py-3 px-4"><Badge variant={state.variant}>{state.label}</Badge></td>
                      <td className="py-3 px-4 text-muted-500">
                        {k.last_used_at ? formatRelativeTime(k.last_used_at) : "لم يُستعمل بعد"}
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex flex-wrap gap-x-4 gap-y-1 text-caption font-medium">
                          {k.state === "active" && k.can_reveal && (
                            <button onClick={() => reveal(k)} disabled={busy === `reveal:${k.id}`}
                              className="text-primary hover:underline">
                              المفتاح وخطوات الإضافة
                            </button>
                          )}
                          {k.state === "active" && (
                            <button onClick={() => setConfirm({ key: k, action: "revoke" })}
                              className="text-danger-700 hover:underline">
                              إبطال
                            </button>
                          )}
                          <button onClick={() => setConfirm({ key: k, action: "delete" })}
                            className="text-danger-700 hover:underline">
                            حذف
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        {UNSUPPORTED.map((u) => (
          <p key={u.label} className="text-caption text-muted-500">
            <span className="font-semibold text-muted-700" dir="ltr">{u.label}</span>: {u.reason}
          </p>
        ))}
      </section>

      {/* ── آخر ما بُتّ فيه ── */}
      {decided.length > 0 && (
        <section className="space-y-3">
          <h2 className="font-bold text-ink text-h3">آخر الطلبات</h2>
          <div className="bg-white rounded-2xl card-shadow divide-y divide-muted-50">
            {decided.map((a) => {
              const state = APPROVAL_STATES[a.state] ?? { label: a.state, variant: "gray" as const };
              return (
                <div key={a.id} className="flex flex-wrap items-center justify-between gap-2 py-3 px-4">
                  <div className="min-w-0">
                    <p className="text-body text-ink">{describeApproval(a)}</p>
                    <p className="text-caption text-muted-500">
                      «{a.token_name}» · {formatRelativeTime(a.created_at)}
                    </p>
                  </div>
                  <Badge variant={state.variant}>{state.label}</Badge>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {creating && (
        <CreateKeyModal
          onClose={() => setCreating(false)}
          onCreated={async (key, token) => {
            setCreating(false);
            setShown({ key, token });
            await fetchKeys().catch(() => {});
          }}
        />
      )}

      {shown && <SetupModal entry={shown} onClose={() => setShown(null)} />}

      <ConfirmDialog
        open={confirm !== null}
        variant="danger"
        loading={busy === `${confirm?.action}:${confirm?.key.id}`}
        title={confirm?.action === "revoke" ? `إبطال مفتاح «${confirm?.key.name}»؟` : `حذف مفتاح «${confirm?.key.name}»؟`}
        message={confirm?.action === "revoke"
          ? "يتوقّف الوكيل فوراً ولا يعود هذا المفتاح للعمل. يبقى صفّه وسجلّه هنا."
          : "يتوقّف الوكيل فوراً ويزول المفتاح من القائمة. سجلّ ما فعله يبقى."}
        confirmLabel={confirm?.action === "revoke" ? "أبطِل" : "احذف"}
        onConfirm={runConfirmed}
        onCancel={() => setConfirm(null)}
      />
    </div>
  );
}

/** ما سيُنفَّذ فعلاً (الطريقة والمسار والجسم)، ثم وصف الوكيل له. */
function ApprovalDetails({ approval }: { approval: Approval }) {
  const hasBody = approval.body !== null && typeof approval.body === "object"
    && Object.keys(approval.body as object).length > 0;
  return (
    <details className="mt-3">
      <summary className="text-caption text-primary cursor-pointer font-medium">التفاصيل</summary>
      <div className="mt-2 space-y-2">
        <p className="text-caption text-muted-500">ما سيُنفَّذ بالضبط:</p>
        <pre dir="ltr" className="text-caption bg-muted-50 rounded-lg p-3 overflow-x-auto text-muted-700">
          {approval.method} {approval.path}
          {hasBody ? "\n" + JSON.stringify(approval.body, null, 2) : ""}
        </pre>
        {approval.preview !== null && approval.preview !== undefined && (
          <>
            <p className="text-caption text-muted-500">وصف الوكيل لما سيحدث:</p>
            <pre dir="auto" className="text-caption bg-muted-50 rounded-lg p-3 overflow-x-auto text-muted-700">
              {JSON.stringify(approval.preview, null, 2)}
            </pre>
          </>
        )}
      </div>
    </details>
  );
}

function CreateKeyModal({
  onClose, onCreated,
}: {
  onClose: () => void;
  onCreated: (key: McpKey, token: string) => void;
}) {
  const [name, setName] = useState("");
  const [agent, setAgent] = useState<AgentKind>("claude_code");
  const [scopes, setScopes] = useState<string[]>(SCOPES.map((s) => s.value));
  const [saving, setSaving] = useState(false);

  const submit = async () => {
    if (!name.trim()) return toast.error("اكتب اسماً يذكّرك أين يُستعمل هذا المفتاح.");
    if (scopes.length === 0) return toast.error("اختر صلاحية واحدة على الأقل.");
    setSaving(true);
    try {
      const res = await api.post<McpKey & { token: string }>(ep.admin.mcpTokens, {
        name: name.trim(), agent, scopes,
      });
      const { token, ...key } = res.data;
      onCreated(key, token);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal title="مفتاح لوكيل جديد" onClose={onClose}>
      <div className="space-y-4">
        <Select
          label="نوع الوكيل"
          value={agent}
          onChange={(e) => setAgent(e.target.value as AgentKind)}
          options={AGENTS.map((a) => ({ value: a.value, label: `${a.label} — ${a.hint}` }))}
        />
        <Input
          label="اسم المفتاح"
          required
          placeholder="مثال: كلود على جهازي"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <div>
          <p className="block text-body font-medium text-muted-700 mb-1.5">الصلاحيات</p>
          <div className="space-y-2">
            {SCOPES.map((s) => (
              <label key={s.value} className="flex items-start gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  className="rounded mt-1"
                  checked={scopes.includes(s.value)}
                  onChange={(e) => setScopes((prev) =>
                    e.target.checked ? [...prev, s.value] : prev.filter((x) => x !== s.value))}
                />
                <span className="text-body text-muted-700">
                  <span className="font-semibold text-ink">{s.label}</span> — {s.hint}
                </span>
              </label>
            ))}
          </div>
        </div>
      </div>
      <div className="flex gap-3 mt-6">
        <Button onClick={submit} loading={saving} fullWidth>أصدر المفتاح</Button>
        <Button variant="outline" onClick={onClose} fullWidth>إلغاء</Button>
      </div>
    </Modal>
  );
}

function SetupModal({ entry, onClose }: { entry: { key: McpKey; token: string }; onClose: () => void }) {
  const steps = setupSteps(entry.key.agent, entry.token);
  const copy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      toast.success("نُسخ.");
    } catch {
      toast.error("تعذّر النسخ. انسخه يدوياً.");
    }
  };
  return (
    <Modal title={`إضافة «${entry.key.name}» إلى ${agentLabel(entry.key.agent)}`} onClose={onClose}>
      <ol className="space-y-4">
        {steps.map((step, i) => (
          <li key={i} className="space-y-2">
            <p className="text-body text-muted-700">
              <span className="font-bold text-ink">{i + 1}.</span> {step.text}
            </p>
            {step.code && (
              <div className="flex items-start gap-2">
                <pre dir="ltr"
                  className="flex-1 min-w-0 text-caption bg-muted-50 border border-muted-200 rounded-lg p-3 whitespace-pre-wrap break-all text-ink">
                  {step.code}
                </pre>
                <button onClick={() => copy(step.code!)} aria-label="نسخ"
                  className="shrink-0 p-2 rounded-lg border border-muted-200 text-primary hover:bg-muted-50">
                  <AppIcons.copy className="h-5 w-5" />
                </button>
              </div>
            )}
          </li>
        ))}
      </ol>
      <p className="flex items-start gap-2 text-caption text-muted-500 bg-muted-50 rounded-lg p-3 mt-5">
        <AppIcons.shieldCheck className="h-5 w-5 shrink-0 text-primary" />
        هذا المفتاح لهذا الوكيل وحده. من يحمله يدير المنصّة، فلا تضعه في رابط ولا ترسله لأحد. تجده هنا متى
        احتجته، وتبطله أو تحذفه بضغطة.
      </p>
      <div className="mt-6">
        <Button variant="outline" onClick={onClose} fullWidth>تم</Button>
      </div>
    </Modal>
  );
}

function Modal({ title, children, onClose }: { title: string; children: React.ReactNode; onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
      <div className="bg-white rounded-2xl card-shadow w-full max-w-xl p-6 relative max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-5 gap-3">
          <h2 className="font-bold text-ink text-h3">{title}</h2>
          <button onClick={onClose} className="text-muted hover:text-muted-600" aria-label="إغلاق">
            <AppIcons.closeCircle className="h-5 w-5" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
