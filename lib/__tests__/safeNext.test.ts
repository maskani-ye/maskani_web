import { expect, it } from "vitest";
import { safeNext } from "@/lib/safeNext";

it("العودة بعد الدخول إلى مسار داخل الموقع وحده", () => {
  expect(safeNext("/ye/properties?city=5")).toBe("/ye/properties?city=5");
  for (const out of ["//evil.com", "/\\evil.com", "https://evil.com", "javascript:alert(1)", "", null]) expect(safeNext(out)).toBeNull();
});
