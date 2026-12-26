import { beforeEach, describe, expect, it, vi } from "vitest";

const fetchRetry = vi.hoisted(() => vi.fn());
vi.mock("@/lib/fetchRetry", () => ({ fetchRetry }));
import { getSupportPhone, whatsappLink } from "@/lib/supportPhone";

beforeEach(() => { fetchRetry.mockReset(); });

describe("رقم الدعم", () => {
  it("كما ضُبط في اللوحة", async () => {
    fetchRetry.mockResolvedValue({ ok: true, json: async () => ({ general_phone: " +967 700 000 000 " }) });
    expect(await getSupportPhone()).toBe("+967 700 000 000");
  });
  it("بلا ضبط أو بلا شبكة لا رقم", async () => {
    fetchRetry.mockResolvedValue({ ok: true, json: async () => ({}) });
    expect(await getSupportPhone()).toBe("");
    fetchRetry.mockRejectedValue(new Error("offline"));
    expect(await getSupportPhone()).toBe("");
  });
  it("رابط واتساب بأرقام فقط", () => expect(whatsappLink("+967 700-000", "مرحبا بك")).toBe(`https://wa.me/967700000?text=${encodeURIComponent("مرحبا بك")}`));
});
