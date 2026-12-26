import Link from "next/link";
import { buttonClass } from "@/components/ui/buttonClass";
import { cn, formatNumber } from "@/lib/utils";

/** ترقيم المدونة بروابط حقيقية: يعمل بلا جافاسكربت وتتبعه محرّكات البحث. */
export function BlogPagination({ page, totalPages, hrefFor }: { page: number; totalPages: number; hrefFor: (p: number) => string }) {
  if (totalPages <= 1) return null;
  const pages = [...new Set([1, page - 1, page, page + 1, totalPages])].filter((n) => n >= 1 && n <= totalPages).sort((a, b) => a - b);
  const cell = "inline-flex min-h-tap min-w-tap items-center justify-center rounded-xl px-3 text-label transition-colors";
  const step = (n: number, label: string, rel: "prev" | "next") => n >= 1 && n <= totalPages && <Link href={hrefFor(n)} rel={rel} className={buttonClass({ variant: "outline", size: "sm" })}>{label}</Link>;
  return (
    <nav aria-label="ترقيم الصفحات" className="flex flex-wrap items-center justify-center gap-2">
      {step(page - 1, "السابق", "prev")}
      {pages.map((n, i) => (
        <span key={n} className="contents">
          {i > 0 && n - pages[i - 1] > 1 && <span aria-hidden className="text-textHint">…</span>}
          {n === page
            ? <span aria-current="page" className={cn(cell, "bg-primary text-onPrimary")}>{formatNumber(n)}</span>
            : <Link href={hrefFor(n)} className={cn(cell, "text-textPrimary hover:bg-primary-100")}>{formatNumber(n)}</Link>}
        </span>
      ))}
      {step(page + 1, "التالي", "next")}
    </nav>
  );
}
