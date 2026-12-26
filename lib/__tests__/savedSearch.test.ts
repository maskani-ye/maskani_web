import { describe, expect, it } from "vitest";
import { describeSearch, searchNoun } from "@/lib/savedSearch";

const types = [{ id: 1, name_ar: "شقة", slug: "apartment" }, { id: 2, name_ar: "أرض", slug: "land" }, { id: 9, name_ar: "كوخ", slug: "hut" }];
const saved = (filters: Record<string, string | number>, name = "") => ({ id: 1, name, notify: true, filters });

describe("البحث المحفوظ", () => {
  it("يُكتب جملة مفهومة", () => {
    expect(describeSearch(saved({ property_type: 1, offer_type: "rent_monthly", price_max: 100000, price_currency: "YER", rooms_min: 3 }), types, "إب"))
      .toEqual({ title: "شقق للإيجار في إب", detail: "حتى 100,000 ر.ي شهريًا، 3 غرف فأكثر" });
  });
  it("نوع لا جمع له يُكتب باسمه، وبحث بلا حدود يقول ذلك", () => {
    expect(describeSearch(saved({ property_type: 9 }), types)).toEqual({ title: "كوخ", detail: "أي مساحة، أي سعر" });
  });
  it("اسم صاحبه يسبق العنوان المركّب", () => expect(describeSearch(saved({}, "بيت العائلة"), types).title).toBe("بيت العائلة"));
  it("النتائج تُعدّ باسمها", () => {
    expect(searchNoun(saved({ property_type: "2" }), types)[1]).toBe("أرضان");
    expect(searchNoun(saved({}), types)[1]).toBe("عقاران");
  });
});
