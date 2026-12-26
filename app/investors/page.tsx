import type { Metadata } from "next";
import { Grid, PageShell, Panel } from "@/components/layout/PageShell";
import Link from "@/components/nav/MarketLink";
import { buttonClass } from "@/components/ui/buttonClass";
import * as AppIcons from "@/lib/core/themes/app_icons";
import { MARKETS } from "@/lib/markets";
import { cn, cssVars, formatNumber } from "@/lib/utils";

/**
 * صفحة المستثمرين — تعريفٌ ودعوة تواصل، **لا عرض استثمار**.
 *
 * ⚠️ **الفرق بينهما ليس لغوياً.** صفحةٌ تَعِد بعائد أو تطلب مالاً بشروطٍ محدّدة
 * تدخل في نطاق عرض الأوراق المالية، وهو منظَّمٌ قانوناً في كل سوقٍ نعمل فيه.
 * فلا رقم عائدٍ هنا، ولا توقّعات، ولا «استثمر الآن» — تعريفٌ بما بُني، وأرقامٌ
 * يمكن التحقّق منها، وطريقة تواصل. التفاوض يقع خارج الموقع.
 *
 * ⚠️ **ولا رقم بلا مصدر.** ما قِيس مرّة (البحث والزوّار) يُذكر **بتاريخ قياسه**.
 * رقمٌ بلا تاريخ يتحوّل إلى ادّعاءٍ كاذب بمرور الوقت بلا أن يلمسه أحد.
 *
 * ⚠️ **وقسم «ما لم يتحقّق بعد» مقصود ولا يُحذف.** إخفاء ضعف الطلب مع إبراز
 * عدد العقارات تضليلٌ بالانتقاء: أغلب المعروض مستورَد، والتفاعل مبكّر.
 * والمستثمر الجادّ يكتشف ذلك في أوّل اجتماع — فالصدق هنا يحمي الطرفين.
 */
export const revalidate = 86400;

//: تاريخ قياس أرقام البحث والزوّار — يُحدَّث يدوياً مع تحديثها.
const MEASURED_ON = "25 سبتمبر 2026";

export const metadata: Metadata = {
  title: { absolute: "للمستثمرين | مسكني" },
  description: "مسكني منصّة عقارية اجتماعية تغطّي ستّة أسواق عربية. تعريف بالمنصّة وأرقامها الحالية وطريقة التواصل مع الفريق.",
  alternates: { canonical: "/investors" },
};

const GROWTH = [
  { title: "ظهور في نتائج البحث، آخر 30 يومًا", now: 50978, before: 10634 },
  { title: "نقرة من البحث، آخر 30 يومًا", now: 654, before: 113 },
];

const FIGURES = [
  { value: "3,265", label: "زائرًا متفرّدًا في 30 يومًا" },
  { value: "826", label: "صفحة محتوى" },
  { value: String(MARKETS.length), label: "أسواق عربية" },
  { value: "3", label: "تطبيقات ومنصّات" },
];

const BUILT = [
  "موقع ويب وتطبيقا أندرويد ولوحة تحكّم كاملة",
  "العقارات والخدمات والطلبات، ومحادثات فورية",
  "بيانات مدن وأحياء لستة أسواق",
  "حاسبات وأدلّة مدن ومؤشّرات أسعار",
];

const NOT_YET = [
  "أغلب المعروض من مصادر عامة، لا من ملّاك مسجّلين",
  "التفاعل في بدايته: المسجّلون والمحادثات قليلون",
  "لا إيرادات تُذكر، والنموذج المخطّط إعلاني بلا عمولات",
];

function Growth({ title, now, before }: (typeof GROWTH)[number]) {
  return (
    <Panel className="flex flex-col p-7.5 md:p-7.5">
      <h2 className="text-label text-textSecondary">{title}</h2>
      <b className="mt-1 block text-growth text-primary">{formatNumber(now)}</b>
      <dl className="mt-6.5 flex flex-1 flex-col justify-end gap-4 text-body text-textPrimary">
        {[["هذه الفترة", now, "bg-gold"], ["الفترة السابقة", before, "bg-primary"]].map(([label, value, bar]) => (
          <div key={label} className={cn(value === now && "font-semibold")}>
            <div className="mb-1.5 flex justify-between"><dt>{label}</dt><dd>{formatNumber(value as number)}</dd></div>
            <i aria-hidden style={cssVars({ w: `${((value as number) / now) * 100}%` })} className={cn("block h-5 w-[var(--w)] rounded-md", bar)} />
          </div>
        ))}
      </dl>
    </Panel>
  );
}

export default function InvestorsPage() {
  return (
    <PageShell title="المنتج مبني ويعمل، والنمو في بدايته" lead="منصّة عقارية للتواصل المباشر مع المعلن، في ستة أسواق عربية.">
      <Grid cols={2}>{GROWTH.map((g) => <Growth key={g.title} {...g} />)}</Grid>

      <div className="grid grid-cols-2 gap-3 md:gap-x-5 md:gap-y-8 xl:grid-cols-4">
        {FIGURES.map((f) => (
          <Panel key={f.label}>
            <b className="mb-1.5 block text-display leading-[1.3] text-primary">{f.value}</b>
            <span className="text-label text-textPrimary">{f.label}</span>
          </Panel>
        ))}
      </div>

      <Grid cols={2}>
        <section className="flex flex-col rounded-2xl bg-primary p-7.5 text-onPrimary md:rounded-3xl">
          <h2 className="mb-4 text-h2">ما بُني حتى الآن</h2>
          {BUILT.map((t) => (
            <p key={t} className="flex min-h-19 items-center gap-4 border-t border-onPrimary/[.18] text-label font-normal">
              <AppIcons.checkCircle weight="Bold" aria-hidden className="h-6.5 w-6.5 shrink-0 text-gold" />{t}
            </p>
          ))}
        </section>
        <Panel className="flex flex-col p-7.5 md:p-7.5">
          <h2 className="mb-4 text-h2 text-textPrimary">ما لم يتحقّق بعد</h2>
          {NOT_YET.map((t) => (
            <p key={t} className="flex min-h-19 flex-1 items-center gap-4 border-t border-divider text-label font-normal text-textPrimary">
              <AppIcons.hourglassLine weight="Bold" aria-hidden className="h-6.5 w-6.5 shrink-0 text-primary" />{t}
            </p>
          ))}
        </Panel>
      </Grid>

      <section className="grid overflow-hidden rounded-3xl border border-divider bg-surface sm:grid-cols-[1.25fr_1fr]">
        <div className="flex flex-col items-start justify-center gap-4.5 p-7.5">
          <div>
            <h2 className="text-h2 text-textPrimary">تحدّث مع الفريق</h2>
            <p className="mt-1.5 text-body-lg text-textSecondary">صفحة تعريفية، ولا تُعدّ دعوة للاكتتاب ولا عرضًا لبيع حصّة، ولا تتضمّن وعدًا بعائد.</p>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <Link href="/contact" className={buttonClass({ variant: "gold" })}>تواصل معنا</Link>
            <span className="text-caption text-textSecondary">أرقام البحث من Google Search Console حتى {MEASURED_ON}.</span>
          </div>
        </div>
        <div className="relative min-h-55"><img src="/photos/ibb.webp" alt="مدينة إب" loading="lazy" className="absolute inset-0 h-full w-full object-cover object-[50%_45%]" /></div>
      </section>
    </PageShell>
  );
}
