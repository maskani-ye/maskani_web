import type { ReactNode } from "react";
import { JsonLd } from "@/components/JsonLd";
import Link from "@/components/nav/MarketLink";
import { CampaignSlot } from "@/components/campaigns/CampaignSlot";
import { Grid, PageShell, Panel, PanelTitle, Section } from "@/components/layout/PageShell";
import { Answer, Answers } from "@/components/tools/Answers";
import { ToolCard } from "@/components/tools/ToolCard";
import { articlesOfTool, shortTitle } from "@/lib/blog";
import * as AppIcons from "@/lib/core/themes/app_icons";
import { breadcrumbList, SITE_URL } from "@/lib/seo";
import type { ToolMeta } from "@/lib/toolsMeta";

/** صفحة أداة: الحاسبة، ثم ثلاث إجابات قصيرة، ثم أدوات أخرى، ثم الشرح الكامل. */
export function ToolPage({ tool, children }: { tool: ToolMeta; children: ReactNode }) {
  const url = `${SITE_URL}/tools/${tool.slug}`;
  return (
    <PageShell title={tool.title} lead={tool.lead} crumbs={[{ label: "الأدوات", href: "/tools" }, { label: tool.cardTitle }]}>
      <JsonLd data={{
        "@context": "https://schema.org",
        "@type": "WebApplication",
        name: tool.h1,
        description: tool.metaDescription,
        url,
        applicationCategory: tool.category,
        operatingSystem: "Web",
        // لا `offers` هنا: وجوده يجعل جوجل يفحص الصفحة منتجًا ويطالبها بتقييمات لا نملكها.
        isAccessibleForFree: true,
        provider: { "@type": "Organization", name: "مسكني", url: SITE_URL },
      }} />
      <JsonLd data={{
        "@context": "https://schema.org",
        "@type": "FAQPage",
        mainEntity: [...tool.quick, ...tool.faq].map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
      }} />
      <JsonLd data={{
        "@context": "https://schema.org",
        "@type": "HowTo",
        name: tool.h1,
        description: tool.metaDescription,
        step: tool.how.map((text, i) => ({ "@type": "HowToStep", position: i + 1, name: `الخطوة ${i + 1}`, text, url: `${url}#how` })),
      }} />
      <JsonLd data={breadcrumbList([{ name: "الرئيسية", path: "/" }, { name: "الأدوات", path: "/tools" }, { name: tool.cardTitle, path: `/tools/${tool.slug}` }])} />

      {children}

      {tool.quick.length > 0 && <Answers cols={3} items={tool.quick} />}
      <CampaignSlot placement="tool_page" topic={[tool.h1, tool.intro]} />
      {tool.others.length > 0 && (
        <Section title="أدوات أخرى" href="/tools" linkLabel="كل الأدوات">
          <Grid cols={3}>{tool.others.map((slug) => <ToolCard key={slug} slug={slug} />)}</Grid>
        </Section>
      )}
      <Guide tool={tool} />
    </PageShell>
  );
}

/** الشرح: ما يحتاجه من يريد أن يفهم الحساب، لا أن يجريه فقط. */
async function Guide({ tool }: { tool: ToolMeta }) {
  const articles = await articlesOfTool(tool.slug);
  const lone = tool.faq.length === 1 ? tool.faq[0] : null;
  const texts = [(tool.sections ?? []).map((s) => ({ q: s.h, a: s.p })), lone ? [] : tool.faq].filter((l) => l.length);
  return (
    <Section title={tool.h1}>
      <p className="mb-5 gap-10 text-body-lg text-textSecondary xl:columns-2">{tool.intro}</p>
      <div className="flex flex-col gap-5">
        <Grid cols={lone ? 3 : 2}>
          <Panel>
            <PanelTitle>خطوات الاستعمال</PanelTitle>
            <ol id="how" className="mt-2">
              {tool.how.map((step, i) => (
                <li key={step} className="flex items-start gap-3.5 border-t border-divider py-3 text-body text-textSecondary first:border-t-0">
                  <b className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary-100 text-caption font-bold text-primary">{i + 1}</b>
                  <span className="pt-0.5">{step}</span>
                </li>
              ))}
            </ol>
          </Panel>
          {articles.length > 0 && (
            <Panel className="flex flex-col">
              <PanelTitle>اقرأ أيضًا</PanelTitle>
              <ul className="mt-2 flex flex-1 flex-col">
                {articles.map((a) => (
                  <li key={a.slug} className="flex flex-1 border-t border-divider first:border-t-0">
                    <Link href={`/blog/${a.slug}`} className="flex min-h-16.5 flex-1 items-center justify-between gap-4 text-label text-textPrimary hover:text-primary">
                      {shortTitle(a.title)}<AppIcons.altArrowLeft aria-hidden className="h-4.5 w-4.5 shrink-0 text-textHint" />
                    </Link>
                  </li>
                ))}
              </ul>
            </Panel>
          )}
          {lone && <Answer {...lone} />}
        </Grid>
        {texts.map((list) => <Answers key={list[0].q} cols={list.length % 3 ? 2 : 3} items={list} />)}
      </div>
    </Section>
  );
}
