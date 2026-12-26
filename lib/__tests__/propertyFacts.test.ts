import { describe, expect, it } from "vitest";
import { describe as describeHome, propertyFacts, statusText } from "@/lib/propertyFacts";
import type { Property } from "@/types";

const home = (over: Record<string, unknown> = {}) =>
  ({ id: 1, title: "شقة 4 غرف للإيجار", description: "", property_type: { id: 1, name_ar: "شقة", slug: "apartment" }, offer_type: "rent_monthly", price: "80000", city_name: "إب", status: "available", ...over }) as unknown as Property;
const value = (p: Property, key: string) => propertyFacts(p).find((f) => f.key === key)?.value;

describe("حقائق العقار", () => {
  it("ما لا قيمة له لا يظهر", () => {
    expect(propertyFacts(home()).map((f) => f.key)).toEqual(["type", "offer", "city"]);
  });

  it("العدد يوافق معدوده", () => {
    const label = (rooms: number) => propertyFacts(home({ rooms })).find((f) => f.key === "rooms")?.label;
    expect([label(1), label(2), label(4), label(12)]).toEqual(["غرفة", "غرفتان", "غرف", "غرفة"]);
  });

  it("الدور يُقرأ من كلام المعلن، والحقل يسبقه", () => {
    expect(value(home({ description: "شقة في الدور الثاني" }), "floor")).toBe("الثاني");
    expect(value(home({ description: "الدور الثاني", floor: 3 }), "floor")).toBe("3");
    expect(value(home({ description: "بيت من دورين" }), "floor")).toBeUndefined();
  });

  it("الوصف نقاط بلا ما تقوله الصفحة نفسها", () => {
    const { points } = describeHome(home({ description: "• 4 غرف\n• السعر: 80 ألف\n• الماء متوفّر.\n• قريبة من السوق" }));
    expect(points).toEqual(["الماء متوفّر", "قريبة من السوق"]);
    expect(describeHome(home({ description: "بيت هادئ قريب من السوق." })).text).toBe("بيت هادئ قريب من السوق.");
  });

  it("الحالة توافق جنس النوع والعرض", () => {
    expect(statusText(home())).toBe("متاحة");
    expect(statusText(home({ status: "sold_rented" }))).toBe("مؤجّرة");
    expect(statusText(home({ status: "sold_rented", offer_type: "sale", property_type: { id: 2, name_ar: "بيت", slug: "house" } }))).toBe("مباع");
  });
});
