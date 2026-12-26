import Link from "next/link";
import { labelOf, shortTitle, type ArticleCard } from "@/lib/blog";
import { cn } from "@/lib/utils";

export type BlogCardData = ArticleCard & { /** من `withPhotos` */ photo: string };

const PHOTO = { row: "h-photo", grid: "h-60", tall: "h-75" };

/** بطاقة مقال: صورة موضوعه، ثم تصنيفه، ثم عنوانه. */
export function BlogCard({ a, size = "row", label = labelOf(a), className }: { a: BlogCardData; size?: keyof typeof PHOTO; label?: string; className?: string }) {
  return (
    <Link href={`/blog/${a.slug}`} className={cn("group block min-w-0", className)}>
      <span className={cn("block overflow-hidden rounded-2xl bg-mapLand", PHOTO[size])}>
        <img src={a.photo} alt="" loading="lazy" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
      </span>
      <span className="block px-1.5 pt-3 text-caption font-semibold text-primary">{label}</span>
      <h3 className="line-clamp-2 px-1.5 text-title text-textPrimary">{shortTitle(a.title)}</h3>
    </Link>
  );
}

/** مقال في صفّ: صورته بجانب عنوانه. */
export function BlogRow({ a }: { a: BlogCardData }) {
  return (
    <Link href={`/blog/${a.slug}`} className="flex min-h-32 flex-1 items-center gap-3.5 rounded-2xl border border-divider bg-surface p-3 transition-shadow hover:shadow-float xs:gap-4.5">
      <img src={a.photo} alt="" loading="lazy" className="min-h-26 w-26 shrink-0 self-stretch rounded-card object-cover sm:w-37.5" />
      <span className="min-w-0 flex-1">
        <span className="block text-caption font-semibold text-primary">{labelOf(a)}</span>
        <b className="line-clamp-3 text-title text-textPrimary">{shortTitle(a.title)}</b>
      </span>
    </Link>
  );
}

/** المقال الأوّل: صورة كبيرة وفوقها السؤال وجوابه المختصر. */
export function BlogLead({ a, label, className }: { a: BlogCardData; label: string; className?: string }) {
  return (
    <Link href={`/blog/${a.slug}`} className={cn("group relative block min-w-0 flex-1 overflow-hidden rounded-3xl", className)}>
      <img src={a.photo} alt="" className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
      <span className="absolute inset-x-0 bottom-0 bg-scrim px-7.5 pb-7 pt-37.5 text-onPrimary">
        <span className="block text-body font-semibold text-goldLight">{label}</span>
        <h2 className="mb-1.5 mt-1 max-w-[19em] text-balance text-h1">{shortTitle(a.title)}</h2>
        <span className="line-clamp-2 max-w-[36em] text-body-lg text-onDarkHigh">{a.excerpt}</span>
      </span>
    </Link>
  );
}
