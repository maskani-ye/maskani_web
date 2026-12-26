"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useAuth } from "@/context/AuthContext";
import * as AppIcons from "@/lib/core/themes/app_icons";

const DISMISS_KEY = "maskani_profile_banner_dismissed";

/** تذكير لمن لم يكمل رقمه أو مدينته: يطفو أسفل الشاشة ولا يدفع محتواها، ومرّة في الجلسة. */
export function ProfileNudge() {
  const { user } = useAuth();
  const [show, setShow] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      try { setShow(sessionStorage.getItem(DISMISS_KEY) !== "1"); } catch { setShow(true); }
    }, 1500);
    return () => clearTimeout(timer);
  }, []);

  if (!user?.profile_incomplete || !show) return null;
  const close = () => {
    try { sessionStorage.setItem(DISMISS_KEY, "1"); } catch { /* تُغلق في هذه الصفحة وحدها */ }
    setShow(false);
  };
  return (
    <aside className="fixed inset-x-4 bottom-4 z-40 flex items-center gap-3 rounded-panel bg-surface p-3 ps-4 shadow-e3 sm:end-auto sm:max-w-105">
      <AppIcons.userRounded aria-hidden className="h-6 w-6 shrink-0 text-primary" />
      <p className="min-w-0 flex-1 text-caption text-textSecondary">
        أكمل رقمك ومدينتك ليصل إليك أصحاب العقارات. <Link href="/profile" onClick={close} className="font-bold text-primary hover:underline">إكمال الحساب</Link>
      </p>
      <button type="button" onClick={close} aria-label="إغلاق" className="inline-flex h-tap w-tap shrink-0 items-center justify-center rounded-full text-textSecondary hover:bg-background"><AppIcons.closeCircle aria-hidden className="h-5 w-5" /></button>
    </aside>
  );
}
