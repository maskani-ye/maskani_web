import type { Metadata } from "next";
import Link from "next/link";
import { JsonLd } from "@/components/JsonLd";
import { BlogCard, BlogLead, BlogRow } from "@/components/blog/BlogCard";
import { BlogPagination } from "@/components/blog/BlogPagination";
import { Grid, PageShell, Section } from "@/components/layout/PageShell";
import { byPick, byReads, categoryOf, CATEGORY_ORDER, getArticles, inMarket, isBuilding, shortCategory, visitorMarket, withCityMaps, withPhotos, type ArticleCard } from "@/lib/blog";
import { getBlogCategories } from "@/lib/blogCategories";
import { breadcrumbList, itemList, SITE_URL, SITE_NAME } from "@/lib/seo";

const PER_PAGE = 12;

export const metadata: Metadata = {
  // ⚠️ **٥٠١ مقالاً لستّة أسواق تحت عنوانٍ يقول «اليمن»** — ومنها ١١٥
  // سعودياً و١١١ عراقياً. عنوانٌ يناقض محتواه يخسر الاستعلامين معاً.
  title: "مدونة مسكني: أدلّة ونصائح العقارات في ستّة أسواق عربية",
  description:
    "مقالات وأدلّة عقارية في السعودية والأردن ومصر والعراق وعُمان واليمن: شراء وبيع وإيجار، أدلّة المدن، اتجاهات الأسعار، ونصائح تجنّب الاحتيال العقاري، من فريق مسكني.",
  keywords: [
    "مدونة عقارية", "نصائح عقارية", "دليل شراء عقار", "أسعار العقارات",
    "عقارات السعودية", "عقارات مصر", "عقارات العراق",
    "الاحتيال العقاري", "عقارات صنعاء", "عقارات عدن",
  ],
  alternates: { canonical: "/blog" },
  openGraph: {
    title: "مدونة مسكني: أدلّة ونصائح العقارات في ستّة أسواق عربية",
    description: "أدلّة ونصائح عقارية موثوقة من فريق مسكني.",
    url: `${SITE_URL}/blog`,
    siteName: SITE_NAME,
    locale: "ar_AR",
    type: "website",
    images: [{ url: "/og.webp", width: 1200, height: 630, alt: SITE_NAME }],
  },
};

/** بابٌ من كل أربعة أبواب بجانب المقال الأوّل. */
const DOORS = ["buying", "renting", "tips", "safety"];

const chip = "inline-flex min-h-12 items-center rounded-full bg-surface px-5 text-body font-semibold text-textPrimary shadow-e2 transition-colors hover:bg-primary hover:text-onPrimary";

export default async function BlogPage(
  { searchParams }: { searchParams: Promise<{ page?: string }> },
) {
  const page = Math.max(1, parseInt((await searchParams).page || "1", 10) || 1);
  const [market, all, categories] = await Promise.all([visitorMarket(), getArticles(), getBlogCategories()]);

  const mine = all.filter((a) => inMarket(a, market));
  const shown = new Set<number>();
  /** يأخذ أوّل ما لم يُعرض بعد، فلا يتكرّر مقال بين الأقسام. */
  const take = (list: ArticleCard[], n: number) => {
    const next = list.filter((a) => !shown.has(a.id)).slice(0, n);
    next.forEach((a) => shown.add(a.id));
    return next;
  };

  // الصدارة محسوبة في كل صفحة، فما ظهر فيها لا يعود في الصفحات التالية.
  const first = page === 1;
  const picked = [...mine].sort(byPick);
  const lead = take([...mine].sort(byReads), 1);
  const doors = DOORS.flatMap((d) => take(picked.filter((a) => categoryOf(a) === d), 1));
  const side = [...doors, ...take(picked, DOORS.length - doors.length)];
  const builds = picked.filter(isBuilding).filter((a) => !shown.has(a.id));
  const building = builds.length < 4 ? [] : take(builds, 4);
  const guides = (await withCityMaps(withPhotos(picked.filter((a) => categoryOf(a) === "city_guide")))).filter((a, i, l) => a.city && l.findIndex((b) => b.city === a.city) === i);
  const cities = guides.length < 3 ? [] : take(guides, 3) as typeof guides;
  // مقالات سوق الزائر أوّلاً، ثم بقية الأسواق.
  const more = [...mine, ...all.filter((a) => !inMarket(a, market))].filter((a) => !shown.has(a.id));
  const pages = Math.ceil(more.length / PER_PAGE);
  const latest = more.slice((page - 1) * PER_PAGE, page * PER_PAGE);

  const [top, ...beside] = withPhotos([...lead, ...side]);
  const build = withPhotos(building, top ? [top.photo] : []);
  const rest = await withCityMaps(withPhotos(latest));
  const hasBuild = build.length > 0;

  return (
    <PageShell
      title={first ? "قبل أن تشتري أو تبني أو توقّع" : "كل المقالات"}
      crumbs={first ? undefined : [{ label: "المدونة", href: "/blog" }, { label: `صفحة ${page}` }]}
      extra={
        <nav aria-label="تصنيفات المدونة" className="flex flex-wrap gap-2">
          {CATEGORY_ORDER.map((slug) => {
            const category = categories.find((c) => c.slug === slug);
            if (slug === "tips" && first && hasBuild) return <a key={slug} href="#building" className={chip}>البناء</a>;
            return category && <Link key={slug} href={`/blog/category/${slug}`} className={chip}>{shortCategory(slug, category.label)}</Link>;
          })}
        </nav>
      }
    >
      <JsonLd data={breadcrumbList([{ name: "الرئيسية", path: "/" }, { name: "المدونة", path: "/blog" }])} />
      {latest.length > 0 && <JsonLd data={itemList("مدونة مسكني", latest.map((a) => `/blog/${a.slug}`))} />}

      {first && top && (
        <div className="grid gap-5 xl:grid-cols-lead">
          <BlogLead a={top} label={/لبنة|قصبة/.test(top.title) ? "أدوات وقياس" : shortCategory(categoryOf(top), top.category_display)} className="min-h-call md:min-h-lead" />
          <div className="flex min-w-0 flex-col gap-4">{beside.map((a) => <BlogRow key={a.id} a={a} />)}</div>
        </div>
      )}
      {first && hasBuild && (
        <Section id="building" title="البناء والتشطيب" href="/blog/category/tips" linkLabel="الكل">
          <Grid cols={4}>{build.map((a) => <BlogCard key={a.id} a={a} />)}</Grid>
        </Section>
      )}
      {first && cities.length > 0 && (
        <Section title="أين تسكن؟" href="/blog/category/city_guide" linkLabel="كل المدن">
          <Grid cols={3}>{cities.map((a) => <BlogCard key={a.id} a={a} size="tall" />)}</Grid>
        </Section>
      )}

      {rest.length > 0 ? (
        <Section title={first ? "مقالات أخرى" : `صفحة ${page} من ${pages}`}>
          <Grid cols={4}>{rest.map((a) => <BlogCard key={a.id} a={a} />)}</Grid>
          <BlogPagination page={page} totalPages={pages} hrefFor={(p) => (p === 1 ? "/blog" : `/blog?page=${p}`)} />
        </Section>
      ) : (
        <p className="py-16 text-center text-body-lg text-textSecondary">لا مقالات هنا. ارجع إلى أوّل المدونة.</p>
      )}
    </PageShell>
  );
}
