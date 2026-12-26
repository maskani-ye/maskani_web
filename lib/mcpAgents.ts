/**
 * وكلاء الذكاء الاصطناعي المتّصلون بخادم MCP الإداري — أنواعهم وخطوات إضافة كلٍّ منهم.
 *
 * قرار المالك (2026-12-26): مفتاح مستقلّ لكل وكيل، يُصدَر من هذه اللوحة بعد تحديد
 * نوعه، ويدخل به الوكيل في الترويسة `Authorization: Bearer` — بلا OAuth، والمفتاح
 * لا يوضع في الرابط.
 *
 * ⚠️ الخطوات هنا من توثيق كل وكيل ومن `--help` لنسخته المثبّتة، لا من الذاكرة:
 *   • Claude Code: `--transport http --header`.
 *   • تطبيق Claude: موصّل مخصّص، طريقة الدخول «API key» ثم «Authorization: Bearer».
 *   • Gemini CLI: `--transport http -H`.
 *   • Codex: `--url` مع `--bearer-token-env-var` (المفتاح في متغيّر بيئة).
 *   • ChatGPT: لا يقبل إلا OAuth — فلا يُضاف (انظر `UNSUPPORTED`).
 */

export const MCP_URL = "https://api.maskani.homes/mcp";
export const SERVER_NAME = "maskani";

export type AgentKind = "claude_code" | "claude_app" | "gemini_cli" | "codex" | "other";

export const AGENTS: { value: AgentKind; label: string; hint: string }[] = [
  { value: "claude_code", label: "Claude Code", hint: "في الطرفية أو تطبيق سطح المكتب" },
  { value: "claude_app", label: "تطبيق Claude", hint: "الويب وسطح المكتب والجوّال" },
  { value: "gemini_cli", label: "Gemini CLI", hint: "جمناي في الطرفية" },
  { value: "codex", label: "Codex", hint: "كودكس في الطرفية" },
  { value: "other", label: "وكيل آخر", hint: "أي وكيل يدعم MCP بترويسة" },
];

/** وكلاء لا يُضافون — بالاسم وبالسبب، كي لا يُجرَّبوا عبثاً. */
export const UNSUPPORTED = [
  {
    label: "ChatGPT",
    reason: "لا يقبل مفتاحاً في الترويسة: موصّلاته تشترط OAuth، وقد قرّرنا ألّا نستعمله.",
  },
];

export const SCOPES: { value: "read" | "write" | "ops"; label: string; hint: string }[] = [
  { value: "read", label: "القراءة", hint: "يرى كل ما في لوحة الإدارة" },
  { value: "write", label: "التعديل", hint: "ينشئ ويعدّل، والحذف والجماعيّ بموافقتك" },
  { value: "ops", label: "الخادم", hint: "حالة الحاويات وسجلّاتها وإعادة تشغيلها" },
];

export function agentLabel(kind: string): string {
  return AGENTS.find((a) => a.value === kind)?.label ?? kind;
}

export interface SetupStep {
  text: string;
  /** أمر أو قيمة تُنسخ كما هي. */
  code?: string;
}

/** خطوات إضافة الخادم إلى وكيل بعينه، بمفتاحه. */
export function setupSteps(kind: AgentKind | string, token: string): SetupStep[] {
  const header = `Authorization: Bearer ${token}`;
  switch (kind) {
    case "claude_code":
      return [
        { text: "انسخ هذا الأمر والصقه في الطرفية:",
          code: `claude mcp add --transport http ${SERVER_NAME} ${MCP_URL} --header "${header}"` },
        { text: "ثم افتح Claude Code واكتب /mcp لتتأكّد أنه متّصل." },
      ];
    case "claude_app":
      return [
        { text: "في تطبيق Claude افتح: الإعدادات ← الموصّلات ← إضافة موصّل مخصّص." },
        { text: "في خانة الرابط الصق:", code: MCP_URL },
        { text: "اختر طريقة الدخول «API key»، واجعل الإرسال «Authorization: Bearer»، ثم الصق المفتاح:",
          code: token },
        { text: "احفظ، ثم فعّل الموصّل في المحادثة." },
      ];
    case "gemini_cli":
      return [
        { text: "انسخ هذا الأمر والصقه في الطرفية:",
          code: `gemini mcp add --transport http -H "${header}" ${SERVER_NAME} ${MCP_URL}` },
        { text: "ثم افتح Gemini واكتب /mcp لتتأكّد أنه متّصل." },
      ];
    case "codex":
      return [
        { text: "احفظ المفتاح في متغيّر بيئة. الصق هذا السطر في الطرفية، وأضفه إلى ملف إعداد الطرفية ليبقى بعد إغلاقها:",
          code: `export MASKANI_MCP_TOKEN="${token}"` },
        { text: "ثم أضف الخادم:",
          code: `codex mcp add ${SERVER_NAME} --url ${MCP_URL} --bearer-token-env-var MASKANI_MCP_TOKEN` },
      ];
    default:
      return [
        { text: "أضف خادم MCP من نوع HTTP بهذا الرابط:", code: MCP_URL },
        { text: "وأضف هذه الترويسة لكل طلب:", code: header },
      ];
  }
}

// ── طلبات الموافقة ──────────────────────────────────────────────────────────

const VERBS: Record<string, string> = { DELETE: "حذف", POST: "تنفيذ", PUT: "استبدال", PATCH: "تعديل" };

/** أسماء أقسام الإدارة — الأطول أولاً كي يسبق الأخصُّ الأعمَّ. */
const SECTIONS: [string, string][] = [
  ["properties/bulk-import", "استيراد عقارات دفعةً واحدة"],
  ["properties/source-check", "تسجيل فحص مصدر العقارات"],
  ["properties/property-types", "نوع عقار"],
  ["dashboard/broadcast", "إشعار عامّ للمستخدمين"],
  ["helpdesk/graph", "شجرة مركز المساعدة كاملة"],
  ["accounts/users", "مستخدم"],
  ["chat/conversations", "محادثة"],
  ["cities/countries", "دولة"],
  ["cities/neighborhoods", "حيّ"],
  ["blog/categories", "تصنيف مدوّنة"],
  ["services/categories", "تصنيف خدمة"],
  ["settings/exchange-rates", "سعر صرف"],
  ["notifications/templates", "قالب إشعار"],
  ["properties", "عقار"],
  ["cities", "مدينة"],
  ["blog", "مقال"],
  ["campaigns", "حملة إعلانية"],
  ["demands", "طلب عقاري"],
  ["jobs", "طلب خدمة"],
  ["services", "مزوّد خدمة"],
  ["helpdesk", "عنصر في مركز المساعدة"],
];

const ADMIN_PREFIX = "/api/v1/admin/";

export interface ApprovalLike {
  method: string;
  path: string;
}

/**
 * وصف عربيّ قصير لطلب الموافقة: «حذف عقار رقم 5».
 * يُشتقّ من الطريقة والمسار — وهما ما سيُنفَّذ فعلاً — لا من وصف الوكيل.
 */
export function describeApproval({ method, path }: ApprovalLike): string {
  const rest = path.startsWith(ADMIN_PREFIX) ? path.slice(ADMIN_PREFIX.length) : path;
  const clean = rest.split("?")[0];
  const section = SECTIONS.find(([prefix]) => clean === prefix + "/" || clean.startsWith(prefix + "/"));
  const ids = clean.split("/").filter((part) => /^\d+$/.test(part));
  const id = ids.length ? ` رقم ${ids[ids.length - 1]}` : "";
  if (!section) return `${VERBS[method] ?? method}: ${clean}`;
  const [prefix, name] = section;
  // العملية الجماعية اسمها هو الفعل نفسه.
  if (method !== "DELETE" && !ids.length) return name;
  const tail = clean.slice(prefix.length);
  if (/\/sessions\/$/.test(tail)) return `إخراج ${name}${id} من كل أجهزته`;
  if (/\/messages\/\d+\/$/.test(tail)) return `${VERBS[method] ?? method} رسالة${id} من ${name}`;
  if (/\/images\/\d+\/$/.test(tail)) return `${VERBS[method] ?? method} صورة${id} من ${name}`;
  return `${VERBS[method] ?? method} ${name}${id}`;
}

export const KEY_STATES: Record<string, { label: string; variant: "green" | "red" | "gray" }> = {
  active: { label: "يعمل", variant: "green" },
  revoked: { label: "مُبطَل", variant: "red" },
  expired: { label: "منتهٍ", variant: "gray" },
};

export const APPROVAL_STATES: Record<string, { label: string; variant: "green" | "red" | "gray" | "gold" | "blue" }> = {
  pending: { label: "ينتظر", variant: "gold" },
  approved: { label: "وافقتَ — ينتظر الوكيل", variant: "blue" },
  used: { label: "نُفِّذ", variant: "green" },
  rejected: { label: "رفضتَه", variant: "red" },
  expired: { label: "انتهت مهلته", variant: "gray" },
};
