import type { Metadata } from "next";
import { PhotoHalf } from "@/components/cards/PhotoCta";
import { LegalPage, Points } from "@/components/legal/LegalPage";
import * as AppIcons from "@/lib/core/themes/app_icons";

export const metadata: Metadata = {
  // قانونيّةٌ صريحة: الغلاف الجذر لم يعد يفرض واحدة على الجميع.
  alternates: { canonical: "/terms" },
  title: "شروط الاستخدام | مسكني",
  description: "شروط استخدام تطبيق ومنصّة مسكني: ما تتوقعه منّا، وما نتوقعه منك.",
};

export const revalidate = 3600;

export default function TermsPage() {
  return (
    <LegalPage
      slug="terms"
      title="شروط الاستخدام"
      lead="ما تتوقعه منّا، وما نتوقعه منك."
      points={<Points items={[
        { Icon: AppIcons.map, title: "ما تقدّمه مسكني", text: "مساحة للنشر والتواصل المباشر، بلا عمولة وبلا بوابة دفع.", tone: "dark" },
        { Icon: AppIcons.shieldCheck, title: "ما هو مسؤوليتك", text: "صحة إعلانك، ومعاينة العقار، والتحقّق قبل أي دفع.", tone: "gold" },
      ]} />}
    >
      <PhotoHalf photo="tower" title="رأيت إعلانًا مخالفًا؟" text="بلاغك يراجعه الفريق ويراه الناس." cta="ارفع بلاغًا" href="/reports/create" dark />
      <PhotoHalf photo="living" title="بند غير واضح؟" text="اسألنا قبل أن تنشر." cta="مركز المساعدة" href="/help" />
    </LegalPage>
  );
}
