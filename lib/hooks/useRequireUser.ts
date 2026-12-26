"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";

/** صفحة خاصّة: الزائر يُحوَّل إلى الدخول ثم يعود إليها. يعيد المستخدم أو null ريثما يُعرف. */
export function useRequireUser() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const path = usePathname();
  useEffect(() => {
    if (!loading && !user) router.replace(`/login?next=${encodeURIComponent(path + window.location.search)}`);
  }, [loading, user, path, router]);
  return user;
}
