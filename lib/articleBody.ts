/** جزء من المقال: عنوانه ومرساته ونصّه كما كُتب في اللوحة. */
export interface ArticlePart { id: string; title: string; html: string }

const text = (html: string) => html.replace(/<[^>]+>/g, "").replace(/&nbsp;/g, " ").trim();

/**
 * يقسّم نصّ المقال عند عناوينه، فتُبنى منه قائمة «في هذا المقال»
 * وتدخل الرسوم والإعلانات بين الأجزاء لا داخل فقرة.
 */
export function articleParts(body: string): { intro: string; parts: ArticlePart[] } {
  const wide = body.replace(/<table/g, '<div class="article-table"><table').replace(/<\/table>/g, "</table></div>");
  const [intro, ...rest] = wide.split(/(?=<h2[\s>])/);
  const chunks = /^\s*<h2[\s>]/.test(intro) ? [intro, ...rest] : rest;
  return {
    intro: chunks.length > rest.length ? "" : intro.trim(),
    parts: chunks.map((html, i) => {
      const [, title = ""] = html.match(/<h2[^>]*>([\s\S]*?)<\/h2>/) ?? [];
      return { id: `s${i}`, title: text(title), html };
    }),
  };
}
