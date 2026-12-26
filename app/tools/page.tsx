import type { Metadata } from "next";
import { JsonLd } from "@/components/JsonLd";
import { Grid, PageShell } from "@/components/layout/PageShell";
import { ContractorTile } from "@/components/tools/ContractorTile";
import { ToolCard } from "@/components/tools/ToolCard";
import { breadcrumbList, itemList, SITE_URL } from "@/lib/seo";
import { TOOLS } from "@/lib/toolsMeta";

export const metadata: Metadata = {
  title: "أدوات وحاسبات عقارية | حاسبة البناء والعائد والأقساط",
  description:
    "حاسبات عقارية مجّانية من مسكني: تكلفة البناء، العائد الإيجاريّ، أقساط الشراء، القدرة على الإيجار، ومحوّل مساحة الأراضي، بعملة كل سوق ووحداته.",
  keywords: ["أدوات عقارية", "حاسبات عقارية", "حاسبة البناء", "حاسبة العائد الإيجاري", "حاسبة الأقساط", "محوّل مساحة"],
  alternates: { canonical: "/tools" },
  openGraph: {
    title: "أدوات وحاسبات عقارية | مسكني",
    description: "حاسبة تكلفة البناء، العائد الإيجاريّ، الأقساط، القدرة على الإيجار، ومحوّل المساحة.",
    url: `${SITE_URL}/tools`,
    type: "website",
    images: [{ url: "/og.webp", width: 1200, height: 630, alt: "مسكني" }],
  },
};

/** ترتيبها من الأثقل قرارًا: البناء، فالأرض، فالشراء، فالاستثمار، فالإيجار. */
const ORDER = ["construction-cost", "area-converter", "installment", "rental-yield", "rent-affordability"];

export default function ToolsHub() {
  return (
    <PageShell title="احسبها قبل أن تقرّر" lead="خمس أدوات مجانية، بعملة سوقك ووحداته.">
      <JsonLd data={breadcrumbList([{ name: "الرئيسية", path: "/" }, { name: "الأدوات", path: "/tools" }])} />
      <JsonLd data={itemList("أدوات وحاسبات عقارية", TOOLS.map((t) => `/tools/${t.slug}`))} />
      <Grid cols={3}>
        {ORDER.map((slug) => <ToolCard key={slug} slug={slug} />)}
        <ContractorTile />
      </Grid>
    </PageShell>
  );
}
