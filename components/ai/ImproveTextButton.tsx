"use client";

// زر «تحسين النصّ» بالذكاء الاصطناعي — يُلمّع الوصف الذي كتبه المستخدم دون اختراع.
// يظهر بجانب حقول الوصف في نماذج الإنشاء. آمن: يحتاج نصّاً موجوداً (≥10 أحرف).
import { useState } from "react";
import { api, getErrorMessage } from "@/lib/api";
import { endpoints as ep } from "@/lib/endpoints";
import { toast } from "sonner";
import * as AppIcons from "@/lib/core/themes/app_icons";

type Kind = "property" | "service" | "request" | "job";

export function ImproveTextButton({
  kind,
  text,
  onImprove,
  className,
}: {
  kind: Kind;
  text: string;
  onImprove: (improved: string) => void;
  className?: string;
}) {
  const [loading, setLoading] = useState(false);

  const improve = async () => {
    if (!text || text.trim().length < 10) {
      toast.error("اكتب وصفاً أطول أولاً لنحسّنه");
      return;
    }
    setLoading(true);
    try {
      const res = await api.post<{ text: string }>(ep.aiImproveText, { kind, text: text.trim() });
      if (res.data.text) {
        onImprove(res.data.text);
        toast.success("تم تحسين النصّ، ويمكنك تعديله");
      }
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <button
      type="button"
      onClick={improve}
      disabled={loading}
      className={
        className ??
        "inline-flex shrink-0 items-center gap-1 whitespace-nowrap text-caption font-semibold text-primary hover:underline disabled:opacity-60"
      }
    >
      {loading ? <AppIcons.refresh className="h-4 w-4 animate-spin" /> : <AppIcons.stars className="h-4 w-4" />}
      {loading ? "جارٍ التحسين…" : "حسّن النصّ"}
    </button>
  );
}
