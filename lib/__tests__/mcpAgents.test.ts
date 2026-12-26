import { describe, expect, it } from "vitest";
import {
  AGENTS, APPROVAL_STATES, KEY_STATES, MCP_URL, UNSUPPORTED, agentLabel, describeApproval, setupSteps,
} from "@/lib/mcpAgents";

const TOKEN = "mcp_test_key_123";

describe("setupSteps", () => {
  it("لكل نوع وكيل خطوات تحمل الرابط والمفتاح في الترويسة", () => {
    for (const { value } of AGENTS) {
      const text = setupSteps(value, TOKEN).map((s) => `${s.text} ${s.code ?? ""}`).join("\n");
      expect(text, value).toContain(MCP_URL);
      expect(text, value).toContain(TOKEN);
    }
  });

  it("المفتاح لا يوضع في الرابط أبداً", () => {
    for (const { value } of AGENTS) {
      for (const step of setupSteps(value, TOKEN)) {
        const urls = (step.code ?? "").match(/https?:\/\/\S+/g) ?? [];
        for (const url of urls) expect(url, value).not.toContain(TOKEN);
      }
    }
    expect(MCP_URL).not.toMatch(/[?&](key|token)=/);
  });

  it("أوامر الطرفية بصيغة كل وكيل", () => {
    expect(setupSteps("claude_code", TOKEN)[0].code).toBe(
      `claude mcp add --transport http maskani ${MCP_URL} --header "Authorization: Bearer ${TOKEN}"`);
    expect(setupSteps("gemini_cli", TOKEN)[0].code).toBe(
      `gemini mcp add --transport http -H "Authorization: Bearer ${TOKEN}" maskani ${MCP_URL}`);
    const codex = setupSteps("codex", TOKEN);
    expect(codex[0].code).toBe(`export MASKANI_MCP_TOKEN="${TOKEN}"`);
    expect(codex[1].code).toContain("--bearer-token-env-var MASKANI_MCP_TOKEN");
    expect(codex[1].code).not.toContain(TOKEN);
  });

  it("نوع مجهول يأخذ الخطوات العامّة: رابط وترويسة", () => {
    const steps = setupSteps("something_new", TOKEN);
    expect(steps.map((s) => s.code)).toEqual([MCP_URL, `Authorization: Bearer ${TOKEN}`]);
  });

  it("لا خطوة تذكر OAuth، وChatGPT مستثنى بالاسم", () => {
    for (const { value } of AGENTS) {
      expect(JSON.stringify(setupSteps(value, TOKEN))).not.toMatch(/oauth/i);
    }
    expect(AGENTS.map((a) => a.label)).not.toContain("ChatGPT");
    expect(UNSUPPORTED.map((u) => u.label)).toEqual(["ChatGPT"]);
  });
});

describe("agentLabel", () => {
  it("الاسم المعروض، والمعرّف نفسه لنوع مجهول", () => {
    expect(agentLabel("gemini_cli")).toBe("Gemini CLI");
    expect(agentLabel("future")).toBe("future");
  });
});

describe("describeApproval", () => {
  const cases: [string, string, string][] = [
    ["DELETE", "/api/v1/admin/properties/5/", "حذف عقار رقم 5"],
    ["DELETE", "/api/v1/admin/accounts/users/12/", "حذف مستخدم رقم 12"],
    ["DELETE", "/api/v1/admin/accounts/users/12/sessions/", "إخراج مستخدم رقم 12 من كل أجهزته"],
    ["DELETE", "/api/v1/admin/cities/3/", "حذف مدينة رقم 3"],
    ["DELETE", "/api/v1/admin/cities/neighborhoods/9/", "حذف حيّ رقم 9"],
    ["DELETE", "/api/v1/admin/properties/5/images/40/", "حذف صورة رقم 40 من عقار"],
    ["DELETE", "/api/v1/admin/chat/conversations/7/messages/88/", "حذف رسالة رقم 88 من محادثة"],
    ["POST", "/api/v1/admin/properties/bulk-import/", "استيراد عقارات دفعةً واحدة"],
    ["POST", "/api/v1/admin/dashboard/broadcast/", "إشعار عامّ للمستخدمين"],
    ["PUT", "/api/v1/admin/helpdesk/graph/", "شجرة مركز المساعدة كاملة"],
  ];
  it.each(cases)("%s %s ← %s", (method, path, expected) => {
    expect(describeApproval({ method, path })).toBe(expected);
  });

  it("مسار غير معروف يُعرض كما هو مع الفعل — لا وصف مخترع", () => {
    expect(describeApproval({ method: "DELETE", path: "/api/v1/admin/future/thing/4/" }))
      .toBe("حذف: future/thing/4/");
  });
});

describe("الحالات", () => {
  it("لكل حالة يرسلها الخادم اسم عربيّ", () => {
    for (const state of ["active", "revoked", "expired"]) expect(KEY_STATES[state].label).toBeTruthy();
    for (const state of ["pending", "approved", "used", "rejected", "expired"]) {
      expect(APPROVAL_STATES[state].label).toBeTruthy();
    }
  });
});
