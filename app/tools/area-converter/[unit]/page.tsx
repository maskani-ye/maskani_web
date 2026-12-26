import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { JsonLd } from "@/components/JsonLd";
import Link from "@/components/nav/MarketLink";
import { PhotoHalf } from "@/components/cards/PhotoCta";
import { Grid, PageShell, Panel, PanelTitle, Section } from "@/components/layout/PageShell";
import { Answers } from "@/components/tools/Answers";
import { OtherUnits, UnitGrid, unitCell } from "@/components/tools/UnitGrid";
import { UnitScale } from "@/components/tools/UnitScale";
import { buttonClass } from "@/components/ui/buttonClass";
import {
  ALL_UNITS, BASIS_LABEL, countryByCode, countUnit, GLOBAL_UNITS, isFeminine, smart, unitBySlug, unitLabel, unitPlace, unitsOfCountry, type AreaUnit,
} from "@/lib/areaUnits";
import { isMarket } from "@/lib/markets";
import { breadcrumbList, SITE_URL } from "@/lib/seo";

/**
 * ⚠️ درسٌ من عطل حيّ (2026-08-23): بُني الويب بينما كانت القاعدة ساقطة، فثُبِّتت
 * صفحاتٌ على **404 دائم** وزارها جوجل فسجّلها «غير موجودة». بلا `revalidate` لا
 * تُعيد الصفحة المحاولة أبداً مهما تعافى الخادم — فيتحوّل عطلٌ عابر إلى ضرر
 * دائم في نتائج البحث.
 */
export const revalidate = 3600;

// صفحة لكل وحدة. سببها بحثيّ محض: من يبحث «القصبة الإبي كم متر» لا يبحث عن
// «محوّل مساحات» — يريد رقماً الآن. صفحةٌ عنوانها سؤاله وجوابها في أوّل سطر
// تكسب النتيجة، بينما صفحة الأداة العامة تُهزَم لأنها لا تذكر وحدته باسمها.
// وكل وحدة موسومة بدولتها، فيظهر الجواب في نتائج بلد الباحث لا في بلدٍ واحد.

const fmt = (n: number) =>
  n.toLocaleString("en-US", { maximumFractionDigits: n >= 100 ? 2 : 4 });
/** في الجدول خانتان دائمًا، فتصطفّ الأرقام. */
const fmtRow = (n: number) => (n < 1 ? fmt(n) : n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }));

export function generateStaticParams() {
  return ALL_UNITS.map((u) => ({ unit: u.slug }));
}

export async function generateMetadata(
  { params }: { params: Promise<{ unit: string }> },
): Promise<Metadata> {
  const { unit: slug } = await params;
  const u = unitBySlug(slug);
  if (!u) return {};
  const c = countryByCode(u.country);
  const where = c ? ` في ${c.name}` : "";
  // ⚠️ **الرقم في الوصف لا في العنوان.** كان العنوان «… كم متر مربّع؟ = ٤٤٫٤٤ م²»
  // فيقرأ الباحث جوابه في صفحة النتائج ولا ينقر: صفحات هذه الأداة جلبت ٤١٪ من
  // ظهور الموقع كلّه (١٨ ألفاً في ٢٨ يوماً) بنسبة نقر ٠٫٢٧٪ فقط. العنوان يعِد
  // الآن بما لا يسعه سطر النتائج — الحاسبة وجدول التحويل — والرقم أوّل الوصف
  // كي تبقى الصفحة جواباً صريحاً لسؤاله.
  const title = `${u.name} كم متر مربّع${where}؟ حاسبة تحويل وجدول بالمساحات`;
  const description = `${u.name}${where} = ${fmt(u.m2)} متر مربّع (${BASIS_LABEL[u.basis]})${u.region ? `، ${u.region}` : ""}. احسب أرضك بالضبط: حوّل أي مساحة بين ${u.short} والمتر والهكتار والدونم والفدان، مع جدول جاهز، مجّاناً من مسكني.`;
  return {
    title,
    description,
    keywords: [
      `${u.name} كم متر`, `${u.name} كم متر مربع`, `تحويل ${u.short} إلى متر مربع`,
      `${u.short} كم متر`, "وحدات قياس الأراضي", ...(u.aliases ?? []),
    ],
    alternates: { canonical: `/tools/area-converter/${u.slug}` },
    openGraph: {
      title, description, type: "article",
      url: `${SITE_URL}/tools/area-converter/${u.slug}`,
      images: [{ url: "/og.webp", width: 1200, height: 630, alt: "مسكني" }],
    },
  };
}

/** المقال الذي يشرح أسماء الوحدات في اليمن، وما سواه إلى التحقّق من المساحة. */
const articleOf = (u: AreaUnit) => (u.country === "YE" ? "/blog/yemen-land-units-explained" : "/blog/measure-land-before-buying");

export default async function UnitPage({ params }: { params: Promise<{ unit: string }> }) {
  const { unit: slug } = await params;
  const u = unitBySlug(slug);
  if (!u) notFound();

  const name = unitLabel(u);
  const country = countryByCode(u.country);
  // الوحدات المعياريّة وبلادٌ لا سوق لها لا تُنتج رابط سوق: وعدٌ بما لا نملكه.
  const market = isMarket(u.country.toLowerCase()) ? u.country.toLowerCase() : null;
  const siblings = (u.country === "*" ? GLOBAL_UNITS : unitsOfCountry(u.country)).filter((x) => x.key !== u.key);
  const standard = GLOBAL_UNITS.filter((x) => ["hectare", "are", "sqft", "sqyd"].includes(x.key) && x.key !== u.key);
  const side = Math.sqrt(u.m2);
  const used = isFeminine(u) ? "تُستعمل" : "يُستعمل";
  const lead = `مربع ضلعه ${smart(side)} متر، ${u.country === "*" ? "وقيمته ثابتة في كل البلاد" : `و${used} في ${u.region ?? country?.name}`}.`;

  const faq = [
    { q: `${name} كم متر مربّع؟`, a: `${name} = ${fmt(u.m2)} متراً مربّعاً${u.note ? ` (${u.note})` : ""}.` },
    { q: `كم ${u.short} في الهكتار؟`, a: `الهكتار 10,000 متر مربّع، أي ${fmt(10000 / u.m2)} ${u.short}.` },
    ...(siblings.length
      ? [{
          q: `هل تختلف قيمة ${u.short} بين المناطق؟`,
          a: u.basis === "official"
            ? `لا، قيمتها ثابتة: ${fmt(u.m2)} متر مربّع في كل منطقة.`
            : `نعم، ولهذا لكل اسم صفحته: ${siblings.slice(0, 4).map((s) => `${unitLabel(s)} ${fmt(s.m2)} م²`).join("، ")}.`,
        }]
      : []),
  ];

  return (
    <PageShell title={`${name} ${isFeminine(u) ? "تساوي" : "يساوي"} ${fmt(u.m2)} م²`} lead={lead} market={market ?? undefined}
      crumbs={[{ label: "الأدوات", href: "/tools" }, { label: "محوّل المساحات", href: "/tools/area-converter" }, { label: name }]}>
      <JsonLd data={{ "@context": "https://schema.org", "@type": "FAQPage", mainEntity: faq.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })) }} />
      <JsonLd data={breadcrumbList([
        { name: "الرئيسية", path: "/" }, { name: "الأدوات", path: "/tools" },
        { name: "محوّل المساحات", path: "/tools/area-converter" }, { name: u.name, path: `/tools/area-converter/${u.slug}` },
      ])} />

      <div className="grid gap-5 lg:grid-cols-plot [&>*]:min-w-0">
        <Panel className="flex flex-col">
          <PanelTitle>جدول تحويل جاهز</PanelTitle>
          <table className="mt-2.5 w-full flex-1">
            <tbody>
              {[1, 2, 3, 5, 10, 20, 50, 100].map((n) => (
                <tr key={n} className="border-t border-divider first:border-t-0">
                  <th scope="row" className="px-1 py-3 text-start text-label font-medium text-textPrimary">{countUnit(n, u)}</th>
                  <td className="px-1 py-3 text-end text-h3 text-textPrimary">{fmtRow(n * u.m2)} <span className="text-caption font-medium text-textSecondary">م²</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </Panel>
        <UnitScale unit={u} />
      </div>

      <Grid cols={2}>
        <PhotoHalf dark photo="street-20" title="عندك مساحة أخرى؟" text="حوّل أي رقم بوحدات ستة أسواق." cta="محوّل المساحات" href={`/tools/area-converter?unit=${u.slug}`} />
        <PhotoHalf photo="plot" title="أيّها في وثيقتك؟" text="اكتب المتر أولًا، ثم الوحدة واسم إقليمها." cta="اقرأ المقال" href={articleOf(u)} />
      </Grid>

      <Section title={`${name} بوحدات أخرى`}>
        <UnitGrid cells={standard.map((x) => ({ key: x.key, name: unitLabel(x), note: unitPlace(x), value: smart(u.m2 / x.m2) }))} />
      </Section>
      {siblings.length > 0 && (
        <Section title={u.country === "*" ? "وحدات ثابتة أخرى" : `وحدات ${country?.name} الأخرى`}>
          <UnitGrid cells={siblings.map(unitCell)} />
        </Section>
      )}
      <Section title={`أسئلة عن ${name}`}>
        <Answers cols={faq.length === 3 ? 3 : 2} items={faq} />
        {/* الزائر يقيس أرضًا في بلد معلوم: هذا بابه إلى العقارات المعروضة فيه. */}
        {market && country && (
          <Panel className="mt-5 flex flex-wrap items-center justify-between gap-x-6 gap-y-4">
            <PanelTitle note="شاهد المساحات والأسعار المعروضة اليوم.">تبحث عن أرض أو عقار في {country.name}؟</PanelTitle>
            <span className="flex flex-wrap gap-3">
              <Link href={`/${market}/properties`} className={buttonClass()}>عقارات {country.name}</Link>
              <Link href={`/${market}/requests`} className={buttonClass({ variant: "soft" })}>من يبحث الآن</Link>
            </span>
          </Panel>
        )}
      </Section>
      <OtherUnits except={u.country} />
      <p className="text-caption text-textSecondary">
        هذه القيم هي المتعامل بها بين المسّاحين والسوق في كل إقليم، وقد يختلف العرف بين مديرية وأخرى. وعند إبرام الصفقة يبقى المرجع محضر المسّاح والوثيقة.
      </p>
    </PageShell>
  );
}
