import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { propertyGallery, propertyPhoto } from "@/lib/propertyPhotos";

const KINDS = ["شقة", "بيت أو فيلا", "أرض", "محل تجاري", "مستودع", "عمارة", "مزرعة", "غرف"];

describe("الصور التوضيحية", () => {
  it("الصورة ثابتة للعقار نفسه، والمعرض يبدأ بها بلا تكرار", () => {
    for (const kind of KINDS) for (let id = 1; id < 12; id++) {
      const gallery = propertyGallery(id, kind);
      expect(gallery[0]).toBe(propertyPhoto(id, kind));
      expect(new Set(gallery).size).toBe(gallery.length);
    }
  });
  it("الأرض لا تُعرض لها غرفة", () => expect(propertyGallery(3, "أرض")).toEqual(["/photos/plot.webp"]));
  it("كل صورة منها موجودة في الموقع", () => {
    const all = new Set(KINDS.flatMap((k) => Array.from({ length: 12 }, (_, id) => propertyGallery(id, k)).flat()));
    expect([...all].filter((p) => !existsSync(`public${p}`))).toEqual([]);
  });
});
