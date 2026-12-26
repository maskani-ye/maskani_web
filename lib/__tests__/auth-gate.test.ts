import { execSync } from "node:child_process";
import { describe, expect, it } from "vitest";

/**
 * `requireAuth(fn)` يشغّل `fn` بنفسه حين يكون الزائر مسجّلًا، ثم يعيد true.
 * من يكتب `if (requireAuth(send)) send()` يرسل النموذج مرّتين: إعلان مكرّر بضغطة واحدة.
 */
describe("بوّابة الدخول", () => {
  it("لا يُفحص ناتجها في شرط وهي تحمل ما تشغّله", () => {
    const found = execSync(String.raw`grep -rnE "if \(!?requireAuth\([^)]" app components --include=*.tsx || true`, { encoding: "utf8" });
    expect(found).toBe("");
  });
});
