"use client";

// زر مشاركة موحّد — يستخدم واجهة المشاركة الأصلية (Web Share API) على الجوّال
// (ورقة المشاركة الأصلية)، ويعود لنسخ الرابط + إشعار على أجهزة لا تدعمها.
import * as AppIcons from "@/lib/core/themes/app_icons";
import { toast } from "sonner";

interface ShareButtonProps {
  title: string;
  text?: string;
  className?: string;
  /** نصّ بجانب الأيقونة حين يكون زرًّا بعرض اللوحة */
  label?: string;
}

export function ShareButton({ title, text, className, label }: ShareButtonProps) {
  const onShare = async () => {
    if (typeof window === "undefined") return;
    const url = window.location.href;
    try {
      if (navigator.share) {
        await navigator.share({ title, text: text ?? title, url });
      } else {
        await navigator.clipboard.writeText(url);
        toast.success("تم نسخ الرابط");
      }
    } catch {
      // ألغى المستخدم المشاركة — نتجاهل بصمت.
    }
  };

  return (
    <button
      type="button"
      onClick={onShare}
      aria-label="مشاركة"
      className={
        className ??
        "inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-background text-textPrimary transition-colors hover:bg-primary-100"
      }
    >
      <AppIcons.share className="h-5 w-5" /> {label}
    </button>
  );
}
