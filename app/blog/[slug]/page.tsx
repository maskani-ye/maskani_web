import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Fragment } from "react";
import { AdSenseScript } from "@/components/ads/AdSenseScript";
import { AdSlot } from "@/components/ads/AdSlot";
import ArticlePlaceLinks from "@/components/blog/ArticlePlaceLinks";
import { ArticleTool } from "@/components/blog/ArticleTool";
import { BlogCard } from "@/components/blog/BlogCard";
import { ShareBar } from "@/components/blog/ShareBar";
import { UnitBars, UnitStreet } from "@/components/blog/UnitBars";
import { CampaignSlot } from "@/components/campaigns/CampaignSlot";
import { PhotoHalf } from "@/components/cards/PhotoCta";
import { PhotoPanel } from "@/components/cards/PhotoPanel";
import { JsonLd } from "@/components/JsonLd";
import { Grid, PageShell, Panel, Section } from "@/components/layout/PageShell";
import Link from "@/components/nav/MarketLink";
import { AD_SLOTS } from "@/lib/ads";
import { articleParts } from "@/lib/articleBody";
import { byReads, categoryOf, getArticles, inMarket, labelOf, shortCategory, shortTitle, toolOf, withCityMaps, withPhotos, type ArticleCard } from "@/lib/blog";
import * as AppIcons from "@/lib/core/themes/app_icons";
import { fetchRetry } from "@/lib/fetchRetry";
import { isMarket, MARKET_NAMES, type MarketCode } from "@/lib/markets";
import { blogPosting, breadcrumbList, SITE_URL } from "@/lib/seo";

/**
 * ⚠️ درسٌ من عطل حيّ (2026-08-23): بُني الويب بينما كانت القاعدة ساقطة، فثُبِّتت
 * صفحاتٌ على **404 دائم** وزارها جوجل فسجّلها «غير موجودة». بلا `revalidate` لا
 * تُعيد الصفحة المحاولة أبداً مهما تعافى الخادم — فيتحوّل عطلٌ عابر إلى ضرر
 * دائم في نتائج البحث.
 */
export const revalidate = 3600;


const API = process.env.NEXT_PUBLIC_API_URL || "https://api.maskani.homes/api/v1";

interface Article extends ArticleCard {
  body: string;
  meta_title: string; meta_description: string; meta_keywords: string;
  updated_at: string; views_count: number; tags: string[];
  related?: ArticleCard[];
  /** روجع يدوياً — شرط ظهور الإعلانات (انظر `reviewed` أدناه). */
  is_reviewed?: boolean;
}

async function getArticle(slug: string): Promise<Article | null> {
  // ⚠️ **٤٠٤ وحده يعني «لا مقال» — أيّ فشلٍ آخر يُرفَع.**
  // بناء ٢٠٢٦-٠٩-١٤ خبز ٦٥ مقالاً من ١٠٠ كـ404 دائمة: خنقت الواجهةُ طلباتِ
  // البناء (٤٢٩)، فأعادت هذه الدالّة `null` فاستدعت الصفحة `notFound()`.
  // مقالاتٌ حقيقية كانت ستختفي من الموقع ومن فهرس جوجل — وأدسنس يراجع
  // المحتوى نفسه. الإعادة تمتصّ الخنق، والرفع يُسقط البناء إن لم تكفِ.
  const res = await fetchRetry(`${API}/blog/${encodeURIComponent(slug)}/`, { next: { revalidate: 3600 } });
  if (res?.status === 404) return null;
  if (!res || !res.ok) {
    throw new Error(`تعذّر جلب المقال «${slug}»: ${res?.status ?? "شبكة"} — لا نبني 404 على ردٍّ فاشل.`);
  }
  return await res.json();
}

export async function generateStaticParams() {
  return (await getArticles()).map((a) => ({ slug: a.slug }));
}

export async function generateMetadata(
  { params }: { params: Promise<{ slug: string }> },
): Promise<Metadata> {
  const { slug } = await params;
  const a = await getArticle(slug);
  if (!a) return {};
  const title = a.meta_title || a.title;
  const description = a.meta_description || a.excerpt;
  const image = a.cover_image || "/og.webp";
  return {
    title,
    description,
    keywords: a.meta_keywords ? a.meta_keywords.split(",").map((s) => s.trim()) : a.tags,
    alternates: { canonical: `/blog/${slug}` },
    openGraph: {
      title, description, url: `${SITE_URL}/blog/${slug}`, siteName: "مسكني",
      locale: "ar_AR", type: "article",
      publishedTime: a.published_at || undefined,
      modifiedTime: a.updated_at || undefined,
      authors: [a.author_name],
      images: [{ url: image, width: 1200, height: 630, alt: a.title }],
    },
    twitter: { card: "summary_large_image", title, description, images: [image] },
  };
}

const fmtDate = (s: string) => new Date(s).toLocaleDateString("ar-u-nu-latn", { year: "numeric", month: "long", day: "numeric" });
const minutes = (n: number) => (n === 1 ? "دقيقة" : n === 2 ? "دقيقتين" : n < 11 ? `${n} دقائق` : `${n} دقيقة`);

/** مقال وحدات الأرض في اليمن: وحده تدخله رسوم اللبن. */
const aboutLibnah = (a: ArticleCard) => /لبنة/.test(a.title);
const MORE = 4;

/** «اقرأ أيضًا»: ما ربطه الخادم، ثم من الموضوع نفسه في سوق المقال. */
async function readNext(a: Article): Promise<ArticleCard[]> {
  const market = (a.country_code || "").toLowerCase();
  const label = labelOf(a);
  const pool = (await getArticles()).filter((x) => inMarket(x, market));
  const list = [...pool.filter((x) => labelOf(x) === label).sort(byReads), ...(a.related ?? []), ...[...pool].sort(byReads)];
  return list.filter((x, i) => x.slug !== a.slug && list.findIndex((y) => y.slug === x.slug) === i).slice(0, MORE);
}

export default async function ArticlePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const a = await getArticle(slug);
  if (!a) notFound();
  // ⚠️ **الإعلان على المقال المراجَع يدوياً وحده.** سياسات ناشري جوجل: «لا تضع
  // إعلانات على محتوى مُنشأ تلقائياً دون مراجعة يدوية أو تنظيم»، ومقالاتنا
  // مولَّدة بمساعدة الذكاء الاصطناعي. يضبط المالك المراجعة من لوحة المدوّنة،
  // وتسقط تلقائياً إن عُدّل النصّ بعدها (رفض أدسنس الثاني، ٢٠٢٦‑١٠‑٠٦).
  const reviewed = a.is_reviewed === true;

  // سوق المقال: يُبنى منه رابطٌ دقيق بدل مسارٍ مجرّد يُحوَّل إلى الافتراضيّ.
  const market = isMarket(a.country_code) ? (a.country_code.toLowerCase() as MarketCode) : null;
  const marketName = market ? MARKET_NAMES[market] : "";
  const category = categoryOf(a);
  const { intro, parts } = articleParts(a.body);
  const middle = Math.floor(parts.length / 2);
  const units = aboutLibnah(a);
  const barsAfter = parts.find((p) => p.title.startsWith("اللبنة"))?.id;
  const [cover] = await withCityMaps(withPhotos([a]));
  const more = await withCityMaps(withPhotos(await readNext(a), [cover.photo]));

  return (
    <PageShell
      market={market ?? undefined}
      title={shortTitle(a.title)}
      lead={`${a.author_name}، قراءة ${minutes(a.reading_minutes)}`}
      crumbs={[{ label: "المدونة", href: "/blog" }, { label: shortCategory(category, a.category_display), href: `/blog/category/${category}` }, { label: "المقال" }]}
    >
      <JsonLd data={blogPosting({
        title: a.title, slug: a.slug, excerpt: a.excerpt, image: a.cover_image,
        published: a.published_at, updated: a.updated_at, author: a.author_name,
      })} />
      <JsonLd data={breadcrumbList([
        { name: "الرئيسية", path: "/" },
        { name: "المدونة", path: "/blog" },
        { name: a.title, path: `/blog/${slug}` },
      ])} />
      {/* المدونة هي موضع الكثافة الإعلانية: القارئ جاء للقراءة لا للتصفّح. */}
      {reviewed && <AdSenseScript force />}

      <div className="grid gap-5 xl:grid-cols-read">
        <Panel as="article" className="min-w-0 px-5.5 py-5.5 text-textPrimary md:p-[clamp(22px,3vw,44px)]">
          {intro && <div className="article-body article-intro" dangerouslySetInnerHTML={{ __html: intro }} />}
          <AdSlot slot={AD_SLOTS.articleTop} hasContent={reviewed} />
          {parts.map((p, i) => (
            <Fragment key={p.id}>
              <section id={p.id} className="article-body" dangerouslySetInnerHTML={{ __html: p.html }} />
              {units && p.id === barsAfter && <UnitBars />}
              {i === middle && i < parts.length - 1 && <AdSlot slot={AD_SLOTS.articleMid} layout="in-article" format="fluid" hasContent={reviewed} />}
            </Fragment>
          ))}
          <AdSlot slot={AD_SLOTS.articleBottom} hasContent={reviewed} />
          <ArticleTool tool={toolOf(a)} market={market} marketName={marketName} />
        </Panel>

        {/* تنزل مع القراءة حتى يظهر آخرها، ثم تبقى بجانب النصّ. */}
        <aside className="flex min-w-0 flex-col gap-5 xl:sticky xl:bottom-5 xl:self-end xl:tall:bottom-auto xl:tall:top-5 xl:tall:self-start">
          {parts.length > 1 && (
            <Panel>
              <h2 className="mb-1.5 text-title text-textPrimary">في هذا المقال</h2>
              {parts.map((p) => (
                <a key={p.id} href={`#${p.id}`} className="flex min-h-12 items-center justify-between gap-3 border-t border-divider py-1 text-body font-semibold text-textPrimary first-of-type:border-t-0 hover:text-primary">
                  {p.title}<AppIcons.altArrowDown aria-hidden className="h-4.5 w-4.5 shrink-0 text-textHint" />
                </a>
              ))}
            </Panel>
          )}
          {units ? <UnitStreet /> : (
            <PhotoPanel src={cover.photo} className="min-h-side">
              <h2 className="text-h2">باختصار</h2>
              <p className="mt-1.5 text-body text-textSecondary">{a.excerpt}</p>
            </PhotoPanel>
          )}
        </aside>
      </div>

      <Panel className="grid items-center gap-x-10 gap-y-5 xl:grid-cols-2">
        <ShareBar url={`${SITE_URL}/blog/${slug}`} title={a.title} />
        {/* إفصاحٌ عن طريقة الإعداد، توصي به إرشادات جوجل للمحتوى المُعان بالذكاء
            الاصطناعي. ⚠️ لا ندّعي مراجعةً بشرية لم تقع: النصّ يصف ما جرى فعلاً. */}
        <p className="text-caption text-textSecondary">
          أُعدّ هذا الدليل بمساعدة أدوات الذكاء الاصطناعي اعتمادًا على أنظمة السوق العقاري المحلي ومصطلحاته، وآخر تحديث له {fmtDate(a.updated_at)}. وهو معلومات عامة لا استشارة قانونية، فارجع إلى الجهة الرسمية المختصة قبل أي إجراء أو تعاقد. لاحظت خطأ؟{" "}
          <Link href="/contact" className="font-semibold text-primary hover:underline">أخبرنا</Link>.
        </p>
      </Panel>
      <CampaignSlot placement="blog_article" country={a.country_code} topic={[a.title, ...(a.tags ?? [])]} />

      {more.length === MORE && (
        <Section title="اقرأ أيضًا" href="/blog" linkLabel="المدونة">
          <Grid cols={4}>{more.map((x) => <BlogCard key={x.id} a={x} />)}</Grid>
        </Section>
      )}
      {market && <ArticlePlaceLinks market={market} />}
      <Grid cols={2} className="mt-4 md:mt-9">
        <PhotoHalf photo="villa" title="عندك عقار للبيع أو الإيجار؟" text="انشره مجانًا، ويصل إليك الباحث على رقمك مباشرة." cta="أضف عقارك" href="/properties/create" dark />
        <PhotoHalf photo="apt" title={market ? `عقارات ${marketName}` : "العقارات"} text="على الخريطة، بأسعارها وأماكنها." cta="تصفّح العقارات" href={market ? `/${market}/properties` : "/properties"} />
      </Grid>
    </PageShell>
  );
}
