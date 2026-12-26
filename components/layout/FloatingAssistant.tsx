"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import * as AppIcons from "@/lib/core/themes/app_icons";

/**
 * زرّ «مساعد مسكني» العائم — المدخل الأقصر إلى البحث بالكلام من أيّ صفحة.
 *
 * مكدّسٌ تحت زرّ المساعدة في `FloatingActions` (يسار الشاشة)، ويختفي حيث يزاحم ما هو أهمّ:
 * صفحة المساعد نفسها (مؤلِّفها في الموضع ذاته)، والمحادثة المفتوحة، والإدارة.
 */
export function FloatingAssistant() {
  const pathname = usePathname() || "/";
  if (pathname === "/assistant" || pathname.startsWith("/admin") || pathname.startsWith("/auth")) return null;
  if (pathname.startsWith("/chat/") && pathname !== "/chat") return null;

  return (
    <Link
      href="/assistant"
      aria-label="مساعد مسكني — ابحث بكلامك"
      title="مساعد مسكني"
      className="pointer-events-auto inline-flex h-12 items-center gap-2 rounded-full bg-primary px-4 text-onPrimary shadow-float transition-colors hover:bg-primaryLight"
    >
      <AppIcons.stars className="h-5 w-5 text-gold" />
      <span className="text-body font-semibold">اسأل المساعد</span>
    </Link>
  );
}
