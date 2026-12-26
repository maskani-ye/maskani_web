import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { JsonLd } from "@/components/JsonLd";
import { BlogLead } from "@/components/blog/BlogCard";
import { BlogGrid, OtherMarkets } from "@/components/blog/BlogGrid";
import { BlogPromo } from "@/components/blog/BlogPromo";
import { PageShell } from "@/components/layout/PageShell";
import { byPick, categoryOf, getArticles, inMarket, shortCategory, visitorMarket, withCityMaps, withPhotos } from "@/lib/blog";
import { getBlogCategories, BLOG_CATEGORIES } from "@/lib/blogCategories";
import { breadcrumbList, itemList, SITE_URL, SITE_NAME } from "@/lib/seo";

/**
 * ⚠️ درسٌ من عطل حيّ (2026-08-23): بُني الويب بينما كانت القاعدة ساقطة، فثُبِّتت
 * صفحاتٌ على **404 دائم** وزارها جوجل فسجّلها «غير موجودة». بلا `revalidate` لا
 * تُعيد الصفحة المحاولة أبداً مهما تعافى الخادم — فيتحوّل عطلٌ عابر إلى ضرر
 * دائم في نتائج البحث.
 */
export const revalidate = 3600;

/** سطر التصنيف تحت عنوانه. الوصف المسجّل في اللوحة يبقى لنتائج البحث. */
const LEADS: Record<string, string> = {
  buying: "الملكية، والدفعة، ونقل العقار: ما تحتاجه قبل أن تدفع.",
  renting: "العقد، والحقوق، والتكاليف: ما تحتاجه قبل أن توقّع.",
  market: "ما يحدّد السعر، ومتى تشتري، وماذا يعود عليك.",
  city_guide: "الأحياء وطبيعة السوق، مدينة بعد مدينة.",
  safety: "علامات الاحتيال، وكيف تتحقّق قبل أن تدفع.",
  tips: "وحدات القياس، والمقاول، والبناء: خطوات تطبّقها بنفسك.",
};

/** صورة صدر التصنيف. أدلّة المدن بشكل مدينتها. */
const PHOTOS: Record<string, string> = { buying: "/photos/villa.webp", renting: "/photos/kitchen.webp", market: "/photos/tower.webp", safety: "/photos/tower.webp", tips: "/photos/field.webp" };

export async function generateStaticParams() {
  const cats = await getBlogCategories();
  return (cats.length ? cats : BLOG_CATEGORIES).map((c) => ({ slug: c.slug }));
}

export async function generateMetadata(
  { params }: { params: Promise<{ slug: string }> },
): Promise<Metadata> {
  const { slug } = await params;
  const cats = await getBlogCategories();
  const cat = cats.find((c) => c.slug === slug);
  if (!cat) return {};
  const title = `${cat.label} | مدونة مسكني`;
  return {
    title,
    description: cat.description,
    alternates: { canonical: `/blog/category/${slug}` },
    openGraph: {
      title, description: cat.description, url: `${SITE_URL}/blog/category/${slug}`,
      siteName: SITE_NAME, locale: "ar_AR", type: "website",
      images: [{ url: "/og.webp", width: 1200, height: 630, alt: SITE_NAME }],
    },
  };
}

export default async function BlogCategoryPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const cat = (await getBlogCategories()).find((c) => c.slug === slug);
  if (!cat) notFound();
  const [market, everything] = await Promise.all([visitorMarket(), getArticles()]);
  const all = everything.filter((a) => categoryOf(a) === slug);
  const mine = all.filter((a) => inMarket(a, market)).sort(byPick);
  // سوقٌ بلا مقالات في هذا التصنيف يعرض مقالات بقية الأسواق كاملة.
  const [first, ...rest] = await withCityMaps(withPhotos(mine.length ? mine : all));
  const name = shortCategory(slug, cat.label);

  return (
    <PageShell title={name} lead={LEADS[slug] ?? cat.description} crumbs={[{ label: "المدونة", href: "/blog" }, { label: name }]}>
      <JsonLd data={breadcrumbList([
        { name: "الرئيسية", path: "/" },
        { name: "المدونة", path: "/blog" },
        { name: cat.label, path: `/blog/category/${slug}` },
      ])} />
      {all.length > 0 && <JsonLd data={itemList(`${cat.label} | مدونة مسكني`, all.map((a) => `/blog/${a.slug}`))} />}

      {first ? (
        <>
          <div className="grid gap-5 xl:grid-cols-lead">
            <BlogLead a={{ ...first, photo: first.city ? first.photo : PHOTOS[slug] ?? first.photo }} label="ابدأ من هنا" className="min-h-call md:min-h-lead-sm" />
            <BlogPromo category={slug} />
          </div>
          {rest.length > 0 && <BlogGrid articles={rest} />}
          {mine.length > 0 && <OtherMarkets articles={all} except={market} />}
        </>
      ) : (
        <p className="py-16 text-center text-body-lg text-textSecondary">لا مقالات في هذا التصنيف بعد.</p>
      )}
    </PageShell>
  );
}
