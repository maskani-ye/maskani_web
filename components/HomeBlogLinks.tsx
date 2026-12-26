import { BlogCard, type BlogCardData } from "@/components/blog/BlogCard";
import { Grid, Section } from "@/components/layout/PageShell";
import { withPhotos } from "@/lib/blogPhotos";

const API = process.env.NEXT_PUBLIC_API_URL || "https://api.maskani.homes/api/v1";
const TAKE = 3;
/** أبواب ما قبل القرار بترتيبها، ثم أي باب آخر */
const DOORS = ["شراء العقارات", "استئجار العقارات", "السوق والأسعار"];

/** مقال واحد من كل باب، فلا يتكرّر باب في الصفّ. */
function onePerDoor(list: BlogCardData[]): BlogCardData[] {
  const rank = (a: BlogCardData) => DOORS.indexOf(a.category_display) + 1 || DOORS.length + 1;
  const sorted = [...list].sort((a, b) => rank(a) - rank(b));
  const first = sorted.filter((a, i) => sorted.findIndex((b) => b.category_display === a.category_display) === i);
  return [...first, ...sorted.filter((a) => !first.includes(a))].slice(0, TAKE);
}

/** `?country=` يحصرها في مقالات السوق والمقالات العامّة: الصكّ ليس سند الملكية. */
async function getArticles(market: string): Promise<BlogCardData[]> {
  try {
    const res = await fetch(`${API}/blog/?limit=100&offset=0&country=${market.toUpperCase()}`, { next: { revalidate: 3600 } });
    return res.ok ? (await res.json()).results ?? [] : [];
  } catch {
    return [];
  }
}

/** ثلاث مقالات في رئيسية السوق، ببطاقة المدوّنة نفسها. */
export default async function HomeBlogLinks({ market }: { market: string }) {
  const articles = withPhotos(onePerDoor(await getArticles(market)), ["site", "house", "apt", "store"]);
  if (articles.length < TAKE) return null;
  return (
    <Section title="قبل أن تقرّر" href="/blog" linkLabel="المدونة">
      <Grid cols={3}>
        {articles.map((a) => <BlogCard key={a.id} a={a} />)}
      </Grid>
    </Section>
  );
}
