import { BlogCard } from "@/components/blog/BlogCard";
import { Grid, Section } from "@/components/layout/PageShell";
import { categoryOf, getArticles, withPhotos, type ArticleCard } from "@/lib/blog";

const TAKE = 3;
/** أبواب ما قبل القرار بترتيبها، ثم أي باب آخر */
const DOORS = ["buying", "renting", "market"];

/** مقال واحد من كل باب، فلا يتكرّر باب في الصفّ. */
function onePerDoor(list: ArticleCard[]): ArticleCard[] {
  const rank = (a: ArticleCard) => DOORS.indexOf(categoryOf(a)) + 1 || DOORS.length + 1;
  const sorted = [...list].sort((a, b) => rank(a) - rank(b));
  const first = sorted.filter((a, i) => sorted.findIndex((b) => categoryOf(b) === categoryOf(a)) === i);
  return [...first, ...sorted.filter((a) => !first.includes(a))].slice(0, TAKE);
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
