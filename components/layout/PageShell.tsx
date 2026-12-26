import type { ReactNode } from "react";
import Link from "@/components/nav/MarketLink";
import { PageMarket } from "@/components/layout/PageMarket";
import * as AppIcons from "@/lib/core/themes/app_icons";
import { cn } from "@/lib/utils";

/** عرض المحتوى الموحّد — الترويسة والورقة والتذييل تصطفّ على الحافة نفسها. */
export function Shell({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("mx-auto w-full max-w-shell px-5 md:px-8 xl:px-10 3xl:max-w-shell-wide", className)}>{children}</div>;
}

export interface Crumb {
  label: string;
  href?: string;
}

export function Breadcrumbs({ items }: { items: Crumb[] }) {
  return (
    <nav aria-label="مسار الصفحة" className="mb-2 flex flex-wrap items-center gap-x-2 text-caption font-semibold">
      {items.map((c, i) => (
        <span key={`${c.label}-${i}`} className="inline-flex items-center gap-x-2">
          {i > 0 && <AppIcons.altArrowLeft aria-hidden className="h-3.5 w-3.5" />}
          {c.href ? (
            <Link href={c.href} className="inline-flex min-h-8 items-center text-primary hover:underline">{c.label}</Link>
          ) : (
            <span aria-current="page">{c.label}</span>
          )}
        </span>
      ))}
    </nav>
  );
}

/**
 * الورقة — سطح المحتوى الذي يرتفع فوق البحر. كل صفحة عامّة محتواها داخلها،
 * فلا تكتب صفحةٌ خلفيةً ولا هامشاً بنفسها.
 */
export function Sheet({ children, className, bare = false }: { children: ReactNode; className?: string; bare?: boolean }) {
  return (
    <div className={cn("relative flex-1 rounded-t-3xl bg-background pb-12 pt-6 shadow-sheet md:pb-16 md:pt-9", className)}>
      {bare ? children : <Shell className="flex flex-col gap-5">{children}</Shell>}
    </div>
  );
}

/**
 * هيكل الصفحة العامّة: مسار، عنوان على البحر، ثم الورقة.
 *
 * <PageShell title="مزوّدو الخدمات" lead="…" crumbs={[…]} actions={<Button/>}>…</PageShell>
 */
export function PageShell({
  title,
  head,
  lead,
  crumbs,
  actions,
  extra,
  children,
  className,
  market,
  compact = false,
}: {
  title?: ReactNode;
  /** صاحب الصفحة بدل عنوانها: صورته واسمه وأفعاله */
  head?: ReactNode;
  lead?: ReactNode;
  crumbs?: Crumb[];
  actions?: ReactNode;
  /** صفٌّ تحت العنوان فوق البحر: بحث أو تبويبات. */
  extra?: ReactNode;
  children: ReactNode;
  className?: string;
  /** بلد الصفحة حين تكون عن بلد بعينه */
  market?: string;
  /** رأس أقصر لصفحة يُعمل فيها */
  compact?: boolean;
}) {
  return (
    <div className="flex flex-1 flex-col">
      {market && <PageMarket code={market} />}
      <Shell className={cn("relative flex flex-col justify-center pb-7 pt-3 md:pt-2", compact ? "min-h-37.5" : "md:min-h-title")}>
        {head ?? <div className="md:max-w-headline-md xl:max-w-headline">
          {crumbs && crumbs.length > 0 && <Breadcrumbs items={crumbs} />}
          <h1 className={cn("text-balance text-textPrimary", typeof title === "string" && title.length > 26 ? "text-headline" : "text-display")}>{title}</h1>
          {lead != null && <div className="mt-2 text-body-lg text-textPrimary">{lead}</div>}
          {actions && <div className="mt-5 flex flex-wrap items-center gap-3">{actions}</div>}
        </div>}
        {extra && <div className="mt-5 md:max-xl:max-w-headline-md">{extra}</div>}
      </Shell>
      <Sheet className={className}>{children}</Sheet>
    </div>
  );
}

/** عنوان قسم داخل الورقة مع رابط «الكل» اختياري. */
export function Section({
  title,
  href,
  linkLabel,
  children,
  className,
  id,
}: {
  title: ReactNode;
  /** مرساة يقفز إليها رابط من أعلى الصفحة */
  id?: string;
  href?: string;
  linkLabel?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section id={id} className={cn("min-w-0 pt-6 first:pt-0 md:pt-9", className)}>
      <div className="mb-5 flex items-center justify-between gap-4">
        <h2 className="text-h1 text-textPrimary">{title}</h2>
        {href && linkLabel && (
          <Link href={href} className="inline-flex min-h-tap shrink-0 items-center gap-1 text-body font-semibold text-primary hover:underline">
            {linkLabel}
            <AppIcons.altArrowLeft className="h-4.5 w-4.5" />
          </Link>
        )}
      </div>
      {children}
    </section>
  );
}

/** عنوان داخل لوحة. */
export function PanelTitle({ children, note, className }: { children: ReactNode; note?: ReactNode; className?: string }) {
  return (
    <div className={className}>
      <h2 className="text-h2 text-textPrimary">{children}</h2>
      {note && <p className="mt-0.5 text-body text-textSecondary">{note}</p>}
    </div>
  );
}

/** لوحة بيضاء بزوايا واسعة — السطح الأساسيّ داخل الورقة. */
export function Panel({ children, className, raised = false, as: Tag = "section" }: { children: ReactNode; className?: string; /** لوحة الفعل بجانب المحتوى: ظلّ بدل الحدّ */ raised?: boolean; as?: "section" | "div" | "aside" | "article" }) {
  return <Tag className={cn("rounded-2xl bg-surface p-4.5 md:rounded-3xl", raised ? "shadow-raised md:p-6" : "border border-divider md:p-6.5", className)}>{children}</Tag>;
}

/**
 * شبكات الصفحات. كل صفّ ممتلئ في كل عرض: الثلاثة تصير اثنين والأولى بعرضهما،
 * والستّة شريطاً يُسحب.
 */
const GRIDS = {
  1: "",
  2: "md:grid-cols-2",
  3: "md:grid-cols-2 xl:grid-cols-3 [&>:first-child:nth-last-child(3)]:md:max-xl:col-span-2",
  4: "gap-y-8 sm:grid-cols-2 xl:grid-cols-4",
  6: "snap-x grid-flow-col auto-cols-city-sm overflow-x-auto scrollbar-none max-md:gap-3.5 md:auto-cols-city-md xl:auto-cols-city [&>*]:snap-start",
} as const;

export function Grid({ cols, children, className }: { cols: keyof typeof GRIDS; children: ReactNode; className?: string }) {
  return <div className={cn("grid gap-5 [&>*]:min-w-0", GRIDS[cols], className)}>{children}</div>;
}

/** محتوى ولوحة جانبية، ويصيران عموداً واحداً تحت 1100 بكسل. */
export function Split({ children, aside, asideFirst = false, className }: { children: ReactNode; aside: ReactNode; /** على الشاشات الضيّقة تسبق اللوحةُ المحتوى */ asideFirst?: boolean; className?: string }) {
  return (
    <div className={cn("grid gap-5 xl:grid-cols-[minmax(0,1fr)_380px]", className)}>
      <div className="flex min-w-0 flex-col gap-5">{children}</div>
      <aside className={cn("flex min-w-0 flex-col gap-5", asideFirst && "max-xl:order-first")}>{aside}</aside>
    </div>
  );
}
