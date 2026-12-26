"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import * as AppIcons from "@/lib/core/themes/app_icons";

/** زرّ عائم لمركز المساعدة — موضعه تملكه `FloatingActions` (فوق زرّ المساعد). */
export function FloatingHelp() {
  const pathname = usePathname();
  // نُخفيه في /help نفسه، والإدارة/الدخول، والمحادثة المفتوحة
  if (pathname === "/help" || pathname === "/assistant" || pathname.startsWith("/admin") || pathname.startsWith("/auth")) return null;
  if (pathname.startsWith("/chat/") && pathname !== "/chat") return null;

  return (
    <Link
      href="/help"
      aria-label="مركز المساعدة"
      title="مركز المساعدة"
      className="pointer-events-auto inline-flex h-12 w-12 items-center justify-center rounded-full bg-surface text-primary shadow-float transition-shadow hover:shadow-panel"
    >
      <AppIcons.headphonesRound className="h-6 w-6" />
    </Link>
  );
}
