import type { Metadata } from "next";
import type { ReactNode } from "react";
import { PhotoHalf } from "@/components/cards/PhotoCta";
import { Grid, PageShell, Panel, Section } from "@/components/layout/PageShell";
import { PricePin } from "@/components/map/PricePin";
import Link from "@/components/nav/MarketLink";
import { STREET_NOTE } from "@/components/tools/Street";
import * as AppIcons from "@/lib/core/themes/app_icons";
import { MARKET_NAMES, MARKETS, type MarketCode } from "@/lib/markets";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "من نحن | مسكني",
  description:
    "مسكني منصّة عقارية عربية تربط صاحب العقار بالباحث عنه مباشرةً بلا عمولة، في السعودية والأردن ومصر والعراق وعُمان واليمن.",
  alternates: { canonical: "/about" },
};

export const revalidate = 86400;

/** عملة كل سوق ووحدات أرضه: ما يجعل السوق سوقًا لا نسخة من غيره. */
const MARKET_WORDS: Record<MarketCode, string> = {
  ye: "ريال، لبنة وقصبة",
  sa: "ريال، متر ودونم",
  jo: "دينار، دونم",
  eg: "جنيه، فدان وقيراط",
  iq: "دينار، دونم عراقي",
  om: "ريال، متر ودونم",
};

function Promise({ title, text, children }: { title: string; text: string; children: ReactNode }) {
  return (
    <Panel className="flex flex-col px-3 pb-6.5 pt-3 md:px-3 md:pb-6.5 md:pt-3">
      <div className="relative isolate flex h-62.5 overflow-hidden rounded-panel">{children}</div>
      <div className="px-3.5 pt-5">
        <h2 className="text-h2 text-textPrimary">{title}</h2>
        <p className="mt-1 text-body-lg text-textSecondary">{text}</p>
      </div>
    </Panel>
  );
}

const Bubble = ({ children, mine = false }: { children: string; mine?: boolean }) => (
  <p className={cn("rounded-panel px-4.5 py-2.5 text-body", mine ? "self-start bg-primary text-onPrimary" : "self-end bg-surface text-textPrimary")}>{children}</p>
);

const vote = "inline-flex items-center gap-2 rounded-pill px-4.5 py-2 text-body";

/**
 * صفحة «عن مسكني».
 *
 * مراجعة الناشرين وزوّار السوق العقاريّ كلاهما يسأل «من يقف خلف هذا الموقع؟»،
 * وغياب الجواب إشارةُ عدم شفافية في سوقٍ الاحتيال فيه همٌّ يوميّ. وكل وعد هنا
 * يُرى مرسومًا كما يعمل في المنصّة، لا مكتوبًا فقط.
 */
export default function AboutPage() {
  return (
    <PageShell
      title="ترى العقار على الخريطة، وتكلّم صاحبه"
      lead="منصّة عقارية عربية. تنشر عقارك أو خدمتك أو طلبك، فيراه من يبحث في مدينتك ويتواصل معك مباشرة."
    >
      <img src="/photos/sanaa.webp" alt="صنعاء القديمة" className="h-cover w-full rounded-3xl object-cover object-[50%_60%]" />

      <Grid cols={3}>
        <Promise title="كل عقار على الخريطة" text="ترى الحي والشارع قبل أن تقرأ الوصف.">
          <img src="/map/city.webp" alt="خريطة مدينة إب" loading="lazy" className="absolute left-1/2 top-1/2 h-140 w-250 max-w-none -translate-x-1/2 -translate-y-1/2" />
          <PricePin active y={10}>100 ألف</PricePin>
          <PricePin x={130} y={-40}>80 ألف</PricePin>
          <span className="absolute bottom-2 left-3 text-tiny text-textSecondary">{STREET_NOTE}</span>
        </Promise>
        <Promise title="حديث مباشر" text="تسأل وتتفق مع المعلن داخل مسكني.">
          <div className="flex flex-1 flex-col justify-center gap-2.5 bg-primary-200 p-5.5">
            <Bubble mine>هل ما زالت الشقة متاحة؟</Bubble>
            <Bubble>نعم، تعال اليوم بعد العصر.</Bubble>
            <Bubble mine>ممتاز، أراك هناك.</Bubble>
          </div>
        </Promise>
        <Promise title="مجتمع يحذّر بعضه" text="بلاغات يكتبها المستخدمون ويصوّتون عليها.">
          <div className="flex flex-1 flex-col justify-center gap-3.5 bg-primary p-6.5 text-onPrimary">
            <b className="text-h3">سرقة العربون</b>
            <span className="text-body text-onDark">طلب عربونًا قبل المعاينة ثم أغلق هاتفه</span>
            <span className="flex flex-wrap gap-2">
              <span className={cn(vote, "bg-gold font-bold text-onGold")}><AppIcons.like weight="Bold" aria-hidden className="h-5 w-5" />صحيح</span>
              <span className={cn(vote, "bg-onPrimary/[.14] font-semibold")}><AppIcons.dislike aria-hidden className="h-5 w-5" />غير صحيح</span>
            </span>
          </div>
        </Promise>
      </Grid>

      <Section title="ستة أسواق، ولكل سوق لغته">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 wrap:grid-cols-6">
          {MARKETS.map((m) => (
            <Link key={m} href={`/${m}`} className="group flex min-w-0 flex-col rounded-2xl border border-divider bg-surface px-3 pb-5 pt-3 md:rounded-3xl">
              <span className="block h-47.5 overflow-hidden rounded-panel bg-primary-200">
                <img src={`/map/shape-${m}.webp`} alt="" loading="lazy" className="h-full w-full object-contain p-2.5 transition-transform duration-500 group-hover:scale-[1.04]" />
              </span>
              <b className="px-2 pt-3.5 text-h3 text-textPrimary">{MARKET_NAMES[m]}</b>
              <span className="px-2 text-caption text-textSecondary">{MARKET_WORDS[m]}</span>
            </Link>
          ))}
        </div>
      </Section>

      <Grid cols={2} className="mt-4 md:mt-9">
        <PhotoHalf photo="cream" title="عندك سؤال أو ملاحظة؟" text="نقرأ كل رسالة تصلنا." cta="تواصل معنا" href="/contact" dark />
        <PhotoHalf photo="tower" title="تدير مكتبًا عقاريًا؟" text="ننشر قائمتك كاملة، مجانًا." cta="للمكاتب العقارية" href="/offices" />
      </Grid>
    </PageShell>
  );
}
