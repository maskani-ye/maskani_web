import Link from "@/components/nav/MarketLink";
import { PageShell } from "@/components/layout/PageShell";
import { buttonClass } from "@/components/ui/buttonClass";

/** هيكل صفحة تفاصيل ريثما تصل بياناتها. */
export function PageLoading({ title }: { title: string }) {
  return (
    <PageShell title={title}>
      <div aria-hidden className="grid animate-pulse gap-5 xl:grid-cols-[minmax(0,1fr)_380px]">
        <div className="h-95 rounded-3xl bg-divider" />
        <div className="h-95 rounded-3xl bg-divider" />
      </div>
    </PageShell>
  );
}

/** عنصر حُذف أو لم يُعثر عليه: سببٌ وطريق. */
export function PageMissing({ title, text, href, label }: { title: string; text: string; href: string; label: string }) {
  return (
    <PageShell title={title} lead={text}>
      <div><Link href={href} className={buttonClass()}>{label}</Link></div>
    </PageShell>
  );
}
