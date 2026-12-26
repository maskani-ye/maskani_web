import type { Metadata } from "next";
import { ContactReasons } from "@/components/help/ContactReasons";
import { PageShell } from "@/components/layout/PageShell";
import Link from "@/components/nav/MarketLink";
import { Note } from "@/components/ui/Note";
import { getSupportPhone } from "@/lib/supportPhone";

export const metadata: Metadata = {
  title: "تواصل معنا | مسكني",
  description: "قنوات التواصل مع فريق مسكني: مركز المساعدة، والإبلاغ عن محتوى مخالف، وطلبات إزالة الإعلانات، والاستفسارات العامة.",
  alternates: { canonical: "/contact" },
};

export const revalidate = 3600;

export default async function ContactPage() {
  return (
    <PageShell title="نقرأ كل رسالة" lead="اختر سبب تواصلك، ونوصلك إلى الجهة الصحيحة.">
      <ContactReasons phone={await getSupportPhone()} />
      <Note>لا نبيع ولا نشتري ولا نتلقّى أي مدفوعات، والاتفاق يقع بينكم مباشرة. <Link href="/terms">شروط الاستخدام</Link></Note>
    </PageShell>
  );
}
