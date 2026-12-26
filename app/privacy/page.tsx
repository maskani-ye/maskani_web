import type { Metadata } from "next";
import { PhotoHalf } from "@/components/cards/PhotoCta";
import { LegalPage, Points } from "@/components/legal/LegalPage";
import * as AppIcons from "@/lib/core/themes/app_icons";

export const metadata: Metadata = {
  // قانونيّةٌ صريحة: الغلاف الجذر لم يعد يفرض واحدة على الجميع.
  alternates: { canonical: "/privacy" },
  title: "سياسة الخصوصية | مسكني",
  description: "سياسة خصوصية تطبيق ومنصّة مسكني: البيانات التي نجمعها، وكيف نستخدمها، وحقوقك.",
};

// يُعاد التوليد كل ساعة حتى تنعكس تعديلات لوحة الإدارة على المحتوى.
export const revalidate = 3600;

export default function PrivacyPolicyPage() {
  return (
    <LegalPage
      slug="privacy"
      title="سياسة الخصوصية"
      lead="ما الذي نجمعه، ولماذا، وكيف تحذفه."
      points={<Points items={[
        { Icon: AppIcons.userCircle, title: "ما تعطينا", text: "الاسم والهاتف والمدينة، وما تنشره.", tone: "soft" },
        { Icon: AppIcons.eye, title: "ما يراه غيرك", text: "إعلانك ورقم التواصل الذي اخترته.", tone: "gold" },
        { Icon: AppIcons.lock, title: "ما يبقى خاصًا", text: "مستند التوثيق، تراه الإدارة فقط.", tone: "dark" },
        { Icon: AppIcons.trashBinTrash, title: "ما تستطيع حذفه", text: "إعلاناتك وحسابك، في أي وقت.", tone: "plain" },
      ]} />}
    >
      <PhotoHalf photo="bright" title="بياناتك في يدك" text="عدّلها أو احذفها من حسابك." cta="افتح حسابي" href="/profile" dark />
      <PhotoHalf photo="green" title="سؤال عن خصوصيتك؟" text="اكتب لنا، ونردّ عليك." cta="تواصل معنا" href="/contact" />
    </LegalPage>
  );
}
