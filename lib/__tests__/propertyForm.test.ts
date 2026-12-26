import { describe, expect, it } from "vitest";
import { buildPropertyFormData, buildPropertyPatch, emptyPropertyForm, formOf } from "@/lib/propertyForm";
import type { Property } from "@/types";

const form = { ...emptyPropertyForm, title: "شقة", property_type: "3", city: "5", price: "80000", rooms: "4", has_parking: true };

describe("نموذج العقار", () => {
  it("الإنشاء يرسل ما كُتب وحده، والسعر الفارغ لا يُرسل", () => {
    const fd = buildPropertyFormData(form, [new File(["x"], "a.jpg")]);
    expect(fd.get("price")).toBe("80000");
    expect(fd.get("rooms")).toBe("4");
    expect(fd.has("area")).toBe(false);
    expect(fd.get("has_parking")).toBe("true");
    expect(fd.getAll("images")).toHaveLength(1);
    expect(buildPropertyFormData({ ...form, price: "" }, []).has("price")).toBe(false);
  });

  it("التعديل يمسح الحقل الذي أفرغه صاحبه", () => {
    const patch = buildPropertyPatch({ ...form, price: "", rooms: "" });
    expect(patch).toMatchObject({ property_type: 3, city: 5, price: null, rooms: null, neighborhood_ref: null, furnishing: null, has_parking: true });
  });

  it("العقار يعود إلى نموذجه كما نُشر", () => {
    const back = formOf({ title: "شقة", property_type: { id: 3 }, offer_type: "rent_monthly", price: "80000.00", currency: "YER", rooms: 4, area: null, city: 5, status: "reserved", has_ac: true } as unknown as Property);
    expect(back).toMatchObject({ property_type: "3", price: "80000", rooms: "4", area: "", city: "5", status: "reserved", has_ac: true, has_pool: false });
  });
});
