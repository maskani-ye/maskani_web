import { describe, expect, it, vi } from "vitest";

vi.mock("next/headers", () => ({ cookies: vi.fn() }));
import { byPick, categoryOf, inMarket, labelOf, shortTitle, toolOf, withPhotos, type ArticleCard } from "@/lib/blog";

const article = (over: Partial<ArticleCard>): ArticleCard => ({
  id: 1, title: "دليل", slug: "x", excerpt: "", cover_image: null, category: "tips", category_display: "نصائح", author_name: "", reading_minutes: 4, ...over,
});

describe("المدوّنة", () => {
  it("التصنيف المسجّل باسمه يعود إلى معرّفه", () => {
    expect(categoryOf(article({ category: "شراء العقارات" }))).toBe("buying");
    expect(categoryOf(article({ category: "renting" }))).toBe("renting");
  });

  it("العنوان يقف عند سؤاله أو قبل شرحه", () => {
    expect(shortTitle("كيف تتأكد من الملكية؟ خطوات وأوراق")).toBe("كيف تتأكد من الملكية؟");
    expect(shortTitle("أحياء صنعاء — دليل السكن")).toBe("أحياء صنعاء");
  });

  it("مقال بلا بلد لكل الأسواق، وما له بلد لبلده وحده", () => {
    expect(inMarket(article({ country_code: "" }), "sa")).toBe(true);
    expect(inMarket(article({ country_code: "YE" }), "ye")).toBe(true);
    expect(inMarket(article({ country_code: "YE" }), "sa")).toBe(false);
  });

  it("البناء والأراضي يُكتبان موضوعًا، وما سواهما بتصنيفه", () => {
    expect(labelOf(article({ title: "كم تكلفة بناء بيت؟" }))).toBe("البناء");
    expect(labelOf(article({ title: "عقد الإيجار", category: "renting" }))).toBe("الإيجار");
  });

  it("لا تتكرّر صورة ما دام في القائمة بديل، وغلاف المقال يسبق كل صورة", () => {
    const list = withPhotos([1, 2, 3, 4, 5].map((id) => article({ id, slug: `a${id}` })), ["house"]);
    expect(new Set(list.map((a) => a.photo)).size).toBe(5);
    expect(list.map((a) => a.photo)).not.toContain("/photos/house.webp");
    expect(withPhotos([article({ cover_image: "https://x/y.webp" })])[0].photo).toBe("https://x/y.webp");
  });

  it("الأداة المربوطة بالمقال تسبق أداة موضوعه", () => {
    expect(toolOf(article({ slug: "yemen-renting-guide", title: "بناء" }))).toBe("rent-affordability");
    expect(toolOf(article({ title: "قياس الأرض" }))).toBe("area-converter");
    expect(toolOf(article({ title: "أحياء عدن" }))).toBeUndefined();
  });

  it("المختار أوّلًا، ثم المميّز، ثم الأكثر قراءة", () => {
    const order = [article({ slug: "low", views_count: 1 }), article({ slug: "read", views_count: 90 }), article({ slug: "star", is_featured: true }), article({ slug: "yemen-renting-guide" })].sort(byPick).map((a) => a.slug);
    expect(order).toEqual(["yemen-renting-guide", "star", "read", "low"]);
  });
});
