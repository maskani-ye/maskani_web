import type { ReactNode } from "react";
import { PageShell, Panel } from "@/components/layout/PageShell";
import { Note } from "@/components/ui/Note";
import { articleParts, type ArticlePart } from "@/lib/articleBody";
import { fetchRetry } from "@/lib/fetchRetry";
import * as AppIcons from "@/lib/core/themes/app_icons";
import { cn } from "@/lib/utils";

const API = process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") || "https://api.maskani.homes/api/v1";

interface LegalDoc { slug: string; title: string; body: string; updated_at: string }

async function getDoc(slug: string): Promise<LegalDoc | null> {
  try {
    const res = await fetchRetry(`${API}/legal/${slug}/`, { next: { revalidate: 3600 } });
    return res?.ok ? ((await res.json()) as LegalDoc) : null;
  } catch {
    return null;
  }
}

const TONES = {
  soft: "bg-primary-200 text-textPrimary",
  gold: "bg-gold text-onGold",
  dark: "bg-primary text-onPrimary",
  plain: "bg-surface text-textPrimary",
};

export interface Point { Icon: AppIcons.Icon; title: string; text: string; tone: keyof typeof TONES }

/** خلاصة ملوّنة تُقرأ قبل النصّ الكامل. */
export function Points({ items }: { items: Point[] }) {
  return (
    <div className={cn("grid gap-5", items.length === 2 ? "md:grid-cols-2" : "sm:grid-cols-2 xl:grid-cols-4")}>
      {items.map(({ Icon, title, text, tone }) => (
        <section key={title} className={cn("flex min-h-52.5 flex-col justify-between gap-5 rounded-3xl p-6.5", TONES[tone])}>
          <Icon aria-hidden className="h-10 w-10" />
          <div>
            <h2 className="text-h3">{title}</h2>
            <p className="text-body">{text}</p>
          </div>
        </section>
      ))}
    </div>
  );
}

/** ارتفاع البند تقديرًا: عنوانه وحوافّه، ثم أسطر كل فقرة ونقطة فيه. */
const tall = (p: ArticlePart) =>
  p.html.replace(/^\s*<h2[\s\S]*?<\/h2>/, "").split(/<\/(?:p|li)>/).map((t) => t.replace(/<[^>]+>/g, "").trim()).filter(Boolean)
    .reduce((h, t) => h + Math.ceil(t.length / 95) * 29 + 4, 122);

/** عمودان متقاربا الطول، وترتيب البنود محفوظ حين يصيران عمودًا واحدًا. */
function columns(parts: ArticlePart[]): ArticlePart[][] {
  if (parts.length < 2) return [parts];
  const sum = (list: ArticlePart[]) => list.reduce((n, p) => n + tall(p), 0);
  const gap = (at: number) => Math.abs(sum(parts.slice(0, at)) - sum(parts.slice(at)));
  const at = parts.slice(1).reduce((best, _, i) => (gap(i + 1) < gap(best) ? i + 1 : best), 1);
  return [parts.slice(0, at), parts.slice(at)];
}

/**
 * صفحة قانونية: خلاصة ملوّنة، ثم النصّ الذي تديره اللوحة بندًا بندًا، ثم دعوتان.
 *
 * ⚠️ النصّ يُعرض كاملًا كما هو. الخلاصة تعين على القراءة ولا تغني عنه.
 */
export async function LegalPage({ slug, title, lead, points, children }: { slug: "privacy" | "terms"; title: string; lead: string; points: ReactNode; children: ReactNode }) {
  const doc = await getDoc(slug);
  const { intro, parts } = articleParts(doc?.body ?? "");
  const updated = doc?.updated_at && new Date(doc.updated_at).toLocaleDateString("ar-u-nu-latn", { year: "numeric", month: "long", day: "numeric" });

  return (
    <PageShell title={title} lead={updated ? <>{lead} <span className="inline-block">آخر تحديث: {updated}.</span></> : lead}>
      {points}
      {intro && <Note><div dangerouslySetInnerHTML={{ __html: intro }} /></Note>}
      {parts.length > 0 ? (
        <div className="grid gap-5 md:grid-cols-2">
          {columns(parts).map((col) => (
            <div key={col[0].id} className="flex min-w-0 flex-col gap-5">
              {col.map((p) => (
                <Panel key={p.id} className="grow p-7.5 md:p-7.5">
                  {/* الترقيم يُكتب في اللوحة بأرقام مشرقية، والموقع كلّه بالغربية؛ والترتيب ظاهر بلا رقم. */}
                  <h2 className="text-h2 text-textPrimary">{p.title.replace(/^[٠-٩\d]+\s*[).\-]\s*/, "")}</h2>
                  <div className="legal-body mt-2 text-body-lg text-textSecondary" dangerouslySetInnerHTML={{ __html: p.html.replace(/^\s*<h2[\s\S]*?<\/h2>/, "") }} />
                </Panel>
              ))}
            </div>
          ))}
        </div>
      ) : (
        <Panel><p className="py-10 text-center text-body-lg text-textSecondary">تعذّر تحميل النصّ الآن. أعد فتح الصفحة بعد قليل.</p></Panel>
      )}
      <div className="grid gap-5 md:grid-cols-2">{children}</div>
    </PageShell>
  );
}
