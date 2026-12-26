import type { Metadata } from "next";
import { BlogCard } from "@/components/blog/BlogCard";
import { HelpCenter } from "@/components/help/HelpCenter";
import { JsonLd } from "@/components/JsonLd";
import { Grid, Section } from "@/components/layout/PageShell";
import { getArticles, withPhotos } from "@/lib/blog";
import { HELP_QUESTIONS } from "@/lib/helpQuestions";

export const revalidate = 3600;

export const metadata: Metadata = {
  title: "مركز المساعدة | مسكني",
  description: "إجابات فورية عن استخدام مسكني: نشر العقارات، الطلبات، الخدمات، التواصل مع الملّاك، والإبلاغ عن الاحتيال العقاري.",
  alternates: { canonical: "/help" },
};

/** ما يُقرأ قبل توقيع عقد: الإيجار والملكية والإعلان المزيّف والمقاول. */
const BEFORE_SIGNING = ["yemen-renting-guide", "verify-property-ownership-yemen", "fake-listing-red-flags", "choose-trusted-contractor-yemen"];

export default async function HelpPage() {
  const all = await getArticles();
  const articles = withPhotos(BEFORE_SIGNING.flatMap((slug) => all.filter((a) => a.slug === slug)));
  return (
    <HelpCenter>
      <JsonLd data={{
        "@context": "https://schema.org",
        "@type": "FAQPage",
        mainEntity: HELP_QUESTIONS.map((x) => ({ "@type": "Question", name: x.q, acceptedAnswer: { "@type": "Answer", text: x.a } })),
      }} />
      {articles.length === BEFORE_SIGNING.length && (
        <Section title="اقرأ قبل أن توقّع" href="/blog" linkLabel="المدونة">
          <Grid cols={4}>{articles.map((a) => <BlogCard key={a.id} a={a} />)}</Grid>
        </Section>
      )}
    </HelpCenter>
  );
}
