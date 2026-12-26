import type { Metadata } from "next";
import { PhotoRail } from "@/components/cards/PhotoCta";
import { JsonLd } from "@/components/JsonLd";
import { Grid, PageShell, Panel, PanelTitle } from "@/components/layout/PageShell";
import Link from "@/components/nav/MarketLink";
import { buttonClass } from "@/components/ui/buttonClass";
import { Tag } from "@/components/ui/Tag";
import * as AppIcons from "@/lib/core/themes/app_icons";
import { breadcrumbList } from "@/lib/seo";
import { getSupportPhone, whatsappLink } from "@/lib/supportPhone";

/**
 * صفحة عرض للمكاتب العقارية والدلّالين — أقصر طريق إلى المخزون.
 *
 * ⚠️ **الأرقام هنا حقيقية ومُقاسة، لا تسويقية.** الدلّال يعرف سوقه ويكشف
 * المبالغة في أوّل سؤال؛ ورقمٌ صغير صادق («11 عقارًا نالت 2,617 مشاهدة»)
 * أقنعُ من رقمٍ كبير غامض («56 ألف زيارة»، وأغلبها زواحف لا بشر).
 */
export const revalidate = 3600;

export const metadata: Metadata = {
  title: "للمكاتب العقارية والدلّالين: انشر مخزونك مجّانًا | مسكني",
  description:
    "مكتبك العقاري يعرض عشرات العقارات؟ انشرها كلّها على مسكني مجّانًا، ويصلك الباحث على رقمك مباشرةً بلا عمولة. نستورد قائمتك من واتساب أو جدول ونتولّى النشر.",
  keywords: ["مكاتب عقارية اليمن", "دلال عقاري", "مكتب عقاري إب", "نشر عقارات مجاناً", "تسويق عقاري اليمن", "مسكني للمكاتب"],
  alternates: { canonical: "/offices" },
};

/** القائمة كما تُكتب في رسالة، وما تصير إليه في مسكني. */
const LISTINGS = [
  { message: "شقة 3 غرف الظهار 85 الف", photo: "bright", price: "85,000 ر.ي شهريًا", title: "شقة 3 غرف للإيجار", place: "الظهار، إب" },
  { message: "ارض السحول 6 لبن 9.5 مليون", photo: "plot", price: "9,500,000 ر.ي", title: "أرض 6 لبن للبيع", place: "السحول، إب" },
  { message: "محل شارع تعز 120 الف", photo: "tower", price: "120,000 ر.ي شهريًا", title: "محل للإيجار", place: "شارع تعز، إب" },
];

/** أرقامٌ مُقاسة من تحليلات المنصّة، تُحدَّث يدويًا عند كل مراجعة. */
const PROOF = [
  { value: "2,617", label: "مشاهدة لصفحات العقارات", note: "نحو 238 مشاهدة للعقار الواحد" },
  { value: "22", label: "محاولة تواصل مع الملّاك", note: "اتصال أو واتساب أو محادثة" },
  { value: "11", label: "عقارًا معروضًا فقط", note: "إعلانك بين أحد عشر، لا بين ألف" },
];

const GAINS = [
  { Icon: AppIcons.phone, title: "رقمك أنت على كل إعلان" },
  { Icon: AppIcons.eye, title: "تعرف كم شاهد إعلانك وكم حاول الاتصال" },
  { Icon: AppIcons.verifiedCheck, title: "توثيق يميّز مكتبك في كل إعلان" },
  { Icon: AppIcons.pen2, title: "تعدّل أي إعلان أو توقفه متى شئت" },
];

export default async function OfficesPage() {
  const phone = await getSupportPhone();
  const send = { className: buttonClass({ variant: "gold", fullWidth: true }), children: "أرسل قائمتك" };

  return (
    <PageShell title="مخزونك كلّه على مسكني، مجانًا" lead="أرسل قائمة عقاراتك مرة واحدة، وننشرها باسم مكتبك وبرقمك.">
      <JsonLd data={breadcrumbList([{ name: "الرئيسية", path: "/" }, { name: "للمكاتب العقارية", path: "/offices" }])} />

      <Grid cols={2}>
        <section className="flex flex-col gap-5 rounded-2xl bg-primary p-7.5 text-onPrimary md:rounded-3xl">
          <div>
            <h2 className="text-h2">ترسل قائمتك كما تكتبها</h2>
            <p className="text-body text-onDark">رسالة واحدة، بلا نماذج ولا خانات.</p>
          </div>
          <div className="flex flex-1 flex-col gap-3">
            {LISTINGS.map((l) => (
              <div key={l.message} className="flex flex-1 items-center justify-between gap-3.5">
                <p className="rounded-fact rounded-ee-md bg-surface px-5 py-3.5 text-title text-textPrimary">{l.message}</p>
                <AppIcons.arrowLeft aria-hidden className="h-7 w-7 shrink-0 text-gold max-lg:hidden" />
              </div>
            ))}
          </div>
          {phone
            ? <a href={whatsappLink(phone, "السلام عليكم، أنا صاحب مكتب عقاري وأرغب بنشر مخزوني على مسكني.")} target="_blank" rel="noopener noreferrer" {...send} />
            : <Link href="/contact" {...send} />}
        </section>

        <Panel className="flex flex-col gap-3 p-7.5 md:p-7.5">
          <PanelTitle className="mb-2" note="نصوغها ونراجعها وننشرها، وتصلك روابطها.">فتصير إعلانات</PanelTitle>
          {LISTINGS.map((l) => (
            <div key={l.title} className="flex min-h-28 flex-1 items-center gap-4 rounded-fact bg-background p-3 max-mini:gap-3">
              <img src={`/photos/${l.photo}.webp`} alt="" loading="lazy" className="min-h-22 w-32 shrink-0 max-mini:w-20 self-stretch rounded-card object-cover" />
              <span className="min-w-0 flex-1 text-textPrimary">
                <b className="block text-h3 max-mini:text-title">{l.price}</b>
                <b className="block text-body font-semibold">{l.title}</b>
                <span className="text-caption text-textSecondary">{l.place}</span>
              </span>
              <Tag className="h-8 bg-surface max-lg:hidden">باسم مكتبك</Tag>
            </div>
          ))}
        </Panel>
      </Grid>

      <Panel className="px-7.5 py-8.5 md:px-7.5 md:py-8.5">
        <h2 className="text-h2 text-textPrimary">ما جرى على مسكني في ثلاثين يومًا</h2>
        <div className="mt-6 grid gap-6 lg:grid-cols-3">
          {PROOF.map((p) => (
            <div key={p.label} className="border-divider [&+&]:max-lg:border-t [&+&]:max-lg:pt-5.5 [&+&]:lg:border-s [&+&]:lg:ps-7">
              <b className="block text-proof text-primary">{p.value}</b>
              <b className="mt-3 block text-title text-textPrimary">{p.label}</b>
              <span className="text-body text-textSecondary">{p.note}</span>
            </div>
          ))}
        </div>
      </Panel>

      <div className="grid gap-5 xl:grid-cols-read">
        <Panel className="flex flex-col">
          <h2 className="text-h2 text-textPrimary">ماذا يكسب مكتبك؟</h2>
          <div className="mt-4.5 grid flex-1 auto-rows-fr gap-3 md:grid-cols-2">
            {GAINS.map(({ Icon, title }) => (
              <div key={title} className="flex min-h-30 flex-col justify-between gap-3.5 rounded-panel bg-background p-5">
                <Icon aria-hidden className="h-7.5 w-7.5 text-primary" />
                <b className="text-label text-textPrimary">{title}</b>
              </div>
            ))}
          </div>
        </Panel>
        <PhotoRail photo="tower" title="عندك عقار واحد الآن؟" text="انشره بنفسك في أربع خطوات." cta="أضف عقارك" href="/properties/create" />
      </div>
    </PageShell>
  );
}
