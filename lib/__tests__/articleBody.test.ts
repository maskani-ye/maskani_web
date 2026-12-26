import { describe, expect, it } from "vitest";
import { articleParts } from "@/lib/articleBody";

describe("articleParts", () => {
  it("يفصل المقدّمة عن الأجزاء، ولكل جزء مرساة وعنوان بلا وسوم", () => {
    const { intro, parts } = articleParts('<p>مقدّمة</p>\n<h2>أوّلًا</h2><p>أ</p><h2 class="x">ثانيًا <strong>مهمّ</strong></h2><h3>فرع</h3><p>ب</p>');
    expect(intro).toBe("<p>مقدّمة</p>");
    expect(parts.map((p) => [p.id, p.title])).toEqual([["s0", "أوّلًا"], ["s1", "ثانيًا مهمّ"]]);
    expect(parts[1].html).toContain("<h3>فرع</h3><p>ب</p>");
  });

  it("مقال يبدأ بعنوان بلا مقدّمة، ومقال بلا عناوين", () => {
    expect(articleParts("<h2>أ</h2><p>ب</p>")).toMatchObject({ intro: "", parts: [{ title: "أ" }] });
    expect(articleParts("<p>وحده</p>")).toEqual({ intro: "<p>وحده</p>", parts: [] });
  });

  it("لا يفقد حرفًا من النصّ، والجدول داخل إطار يُسحب", () => {
    const body = "<p>م</p><h2>أ</h2><table><tr><td>1</td></tr></table><h2>ب</h2><p>ج</p>";
    const { intro, parts } = articleParts(body);
    expect([intro, ...parts.map((p) => p.html)].join("").replace(/<div class="article-table">|<\/div>/g, "")).toBe(body);
    expect(parts[0].html).toContain('<div class="article-table"><table>');
  });
});
