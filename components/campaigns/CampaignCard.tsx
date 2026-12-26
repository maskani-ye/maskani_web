"use client";

import { useEffect, useRef } from "react";
import { campaignClickUrl, campaignImpressionUrl, type Campaign } from "@/lib/campaigns";

// بطاقة إعلان مسكني — ليست وحدة AdSense ولا تقلّدها.
// ⚠️ الوسم ظاهرٌ دائماً («إعلان» أو ما يكتبه المشرف): إعلانٌ بلا تسمية يخدع القارئ.
// الظهور يُعدّ مرّةً واحدة حين يُرى نصف البطاقة — لا عند جلبها في الخادم.
export function CampaignCard({
  campaign: c,
  className = "",
  preview = false,
}: {
  campaign: Campaign;
  className?: string;
  /** معاينة اللوحة: لا تعدّ ظهوراً ولا تفتح الرابط عبر العدّاد */
  preview?: boolean;
}) {
  const ref = useRef<HTMLAnchorElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (preview || !el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          io.disconnect();
          fetch(campaignImpressionUrl(c.id), { method: "POST", keepalive: true }).catch(() => {});
        }
      },
      { threshold: 0.5 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [c.id, preview]);

  return (
    <a
      ref={ref}
      href={preview ? c.target_url || undefined : campaignClickUrl(c.id)}
      target="_blank"
      rel="sponsored noopener"
      className={`group block rounded-3xl bg-primary p-5 text-onPrimary hover:shadow-float sm:p-6 transition-shadow ${className}`}
    >
      <span className="block text-micro font-semibold text-onDark mb-2">{c.label || "إعلان"}</span>
      <div className="flex flex-col sm:flex-row sm:items-center gap-4 sm:justify-between">
        <div className="flex items-center gap-4 min-w-0">
          {c.image && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={c.image} alt="" width={80} height={80} loading="lazy"
              className="w-16 h-16 sm:w-20 sm:h-20 rounded-xl object-cover shrink-0 bg-white/10" />
          )}
          <div className="min-w-0">
            <p className="text-h3">{c.headline}</p>
            {c.body && <p className="text-onDark text-body mt-1 leading-relaxed">{c.body}</p>}
          </div>
        </div>
        <span className="shrink-0 inline-flex items-center justify-center min-h-13 rounded-xl bg-gold px-5 text-body font-bold text-onGold group-hover:bg-goldLight transition-colors">
          {c.cta_label || "اعرف أكثر"} ↗
        </span>
      </div>
    </a>
  );
}
