import Link from "next/link";
import { BlogCard, type BlogCardData } from "@/components/blog/BlogCard";
import { Panel, Section } from "@/components/layout/PageShell";
import { shortTitle, topicLabel, type ArticleCard } from "@/lib/blog";
import { MARKET_NAMES, MARKETS } from "@/lib/markets";
import { cn } from "@/lib/utils";

/** مكان البطاقة من ستّة أعمدة: ثلاث في الصفّ، وآخر الصفوف يملأ العرض مهما كان عددها. */
function span(i: number, n: number) {
  const tail = n % 3 === 1 ? 4 : n % 3;
  const wide = n === 1 ? "xl:col-span-6" : i >= n - tail ? "xl:col-span-3" : "xl:col-span-2";
  return cn(n % 2 && i === 0 ? "md:col-span-6" : "md:col-span-3", wide);
}

/** ثلاث بطاقات في الصفّ، بموضوع كل مقال فوق عنوانه. */
export function BlogGrid({ articles }: { articles: BlogCardData[] }) {
  return (
    <div className="grid gap-x-5 gap-y-8 md:grid-cols-6 [&>*]:min-w-0">
      {articles.map((a, i) => <BlogCard key={a.id} a={a} size="grid" label={topicLabel(a)} className={span(i, articles.length)} />)}
    </div>
  );
}

/** مقالات التصنيف في بقية الأسواق، بعناوينها. */
export function OtherMarkets({ articles, except }: { articles: ArticleCard[]; except: string }) {
  const groups = MARKETS.filter((m) => m !== except)
    .map((m) => ({ market: m, list: articles.filter((a) => a.country_code?.toLowerCase() === m) }))
    .filter((g) => g.list.length);
  if (!groups.length) return null;
  return (
    <Section title="في بقية الأسواق">
      <div className={cn("gap-5", groups.length > 1 && "md:columns-2", groups.length > 2 && "xl:columns-3")}>
        {groups.map((g) => (
          <Panel key={g.market} className="mb-5 break-inside-avoid">
            <h3 className="mb-1 text-title text-textPrimary">{MARKET_NAMES[g.market]}</h3>
            <ul>
              {g.list.map((a) => (
                <li key={a.id} className="border-t border-divider first:border-t-0">
                  <Link href={`/blog/${a.slug}`} className="flex min-h-13 items-center py-2 text-body text-textPrimary hover:text-primary">{shortTitle(a.title)}</Link>
                </li>
              ))}
            </ul>
          </Panel>
        ))}
      </div>
    </Section>
  );
}
