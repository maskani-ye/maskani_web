import Link from "next/link";
import { BLOG_CATEGORIES, type BlogCategory } from "@/lib/blogCategories";

export interface BlogCardData {
  id: number;
  title: string;
  slug: string;
  excerpt: string;
  cover_image: string | null;
  category_display: string;
  author_name: string;
  reading_minutes: number;
  /** من `withPhotos` */
  photo?: string;
}

/** بطاقة مقال واحدة لكل المواضع: صورة الموضوع، ثم تصنيفه، ثم عنوانه. */
export function BlogCard({ a }: { a: BlogCardData }) {
  return (
    <Link href={`/blog/${a.slug}`} className="group block">
      <span className="block h-photo overflow-hidden rounded-2xl bg-mapLand">
        <img src={a.photo ?? a.cover_image ?? "/photos/house.webp"} alt="" loading="lazy" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
      </span>
      <span className="block px-1.5 pt-3 text-caption font-semibold text-primary">{a.category_display}</span>
      <h3 className="line-clamp-2 px-1.5 text-h3 text-textPrimary">{a.title}</h3>
    </Link>
  );
}

/** شرائح تنقّل التصنيفات — تظهر أعلى صفحات المدونة (ديناميكية عبر prop، مع fallback ثابت). */
export function CategoryChips({ active, categories }: { active?: string; categories?: BlogCategory[] }) {
  const base = categories && categories.length ? categories : BLOG_CATEGORIES;
  const chips = [{ slug: "", label: "الكل" }, ...base];
  return (
    <div className="flex gap-2 flex-wrap mb-6">
      {chips.map((c) => {
        const href = c.slug ? `/blog/category/${c.slug}` : "/blog";
        const on = (active ?? "") === c.slug;
        return (
          <Link key={c.slug || "all"} href={href}
            className={`px-4 py-2 rounded-full text-body font-medium transition-colors ${on ? "bg-primary text-white" : "bg-white text-muted-600 border border-muted-200 hover:border-primary"}`}>
            {c.label}
          </Link>
        );
      })}
    </div>
  );
}
