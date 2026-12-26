"use client";

import { useEffect, useRef, useState } from "react";
import { campaignClickUrl, campaignImpressionUrl, type Campaign } from "@/lib/campaigns";
import * as AppIcons from "@/lib/core/themes/app_icons";
import { cn } from "@/lib/utils";

// بطاقة إعلان مسكني: تعرض أي إعلان يكتبه المشرف، وإن تعدّدت الإعلانات تناوبت شرائح.
// ليست وحدة AdSense ولا تقلّدها.
// ⚠️ الوسم ظاهرٌ دائماً («إعلان» أو ما يكتبه المشرف): إعلانٌ بلا تسمية يخدع القارئ.
// الظهور يُعدّ لكل إعلان مرّةً واحدة، حين يأتي دوره والبطاقة على الشاشة.

/** نسبة إطار الصورة (رسم متجر 1024×500). ما خالفها يظهر كاملاً فوق نسخة مموّهة منه. */
const FRAME = 1024 / 500;
const SWIPE = 40;

function Picture({ src }: { src: string }) {
  const [odd, setOdd] = useState(false);
  return (
    <span className="deck-pic relative block overflow-hidden rounded-panel bg-primaryDark">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {odd && <img src={src} alt="" className="absolute inset-0 h-full w-full scale-125 object-cover blur-xl" />}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt="" className="absolute inset-0 h-full w-full object-contain"
        onLoad={(e) => setOdd(Math.abs(e.currentTarget.naturalWidth / e.currentTarget.naturalHeight - FRAME) > 0.05)} />
    </span>
  );
}

export function CampaignDeck({
  campaigns, variant, live, onClose, preview = false, className,
}: {
  campaigns: Campaign[];
  /** عائمة فوق الصفحة، أو عريضة داخلها */
  variant: "float" | "page";
  /** على الشاشة الآن: خارجها تقف الشرائح ولا يُعدّ ظهور */
  live: boolean;
  onClose?: () => void;
  /** معاينة اللوحة: لا تعدّ ظهوراً ولا تفتح الرابط عبر العدّاد */
  preview?: boolean;
  className?: string;
}) {
  const [at, setAt] = useState(0);
  // من اختار شريحة بيده لا تُسحب من أمامه.
  const [picked, setPicked] = useState(false);
  const counted = useRef(new Set<number>());
  const touch = useRef<number | null>(null);
  const many = campaigns.length > 1;
  const id = campaigns[at]?.id;

  useEffect(() => {
    if (preview || !live || id === undefined || counted.current.has(id)) return;
    counted.current.add(id);
    fetch(campaignImpressionUrl(id), { method: "POST", keepalive: true }).catch(() => {});
  }, [id, live, preview]);

  const go = (step: number) => setAt((i) => (i + step + campaigns.length) % campaigns.length);
  const pick = (i: number) => { setAt(i); setPicked(true); };

  return (
    <section
      aria-label="إعلانات"
      className={cn("deck relative overflow-hidden rounded-3xl text-onPrimary", variant === "float" ? "deck-float shadow-panel" : "deck-page", className)}
      data-held={!live || undefined}
      onTouchStart={(e) => { touch.current = e.touches[0].clientX; }}
      onTouchEnd={(e) => {
        const from = touch.current;
        touch.current = null;
        if (!many || from === null) return;
        const moved = e.changedTouches[0].clientX - from;
        if (Math.abs(moved) < SWIPE) return;
        // الصفحة من اليمين: التالية عن يسار الحاضرة، فتُسحب يميناً.
        go(moved > 0 ? 1 : -1);
        setPicked(true);
      }}
    >
      {(many || onClose) && (
        <div className="deck-bar flex min-h-12 items-center gap-1">
          {many && (
            <span className="ms-auto flex">
              {campaigns.map((c, i) => (
                <button key={c.id} type="button" onClick={() => pick(i)} aria-pressed={i === at} aria-label={`الإعلان ${i + 1} من ${campaigns.length}: ${c.advertiser || c.headline}`} className="group flex h-tap items-center px-0.75">
                  <span className="relative block h-2 w-2 overflow-hidden rounded-full bg-onPrimary/30 transition-[width] duration-300 group-aria-pressed:w-8.5">
                    {/* تمتلئ بمدّة الشريحة، وامتلاؤها ينقل إلى التالية: وقوفها وقوف التناوب */}
                    {i === at && <span onAnimationEnd={() => go(1)} className={cn("absolute inset-0 rounded-full bg-gold", !picked && "deck-fill")} />}
                  </span>
                </button>
              ))}
            </span>
          )}
          {onClose && (
            <button type="button" onClick={onClose} aria-label="إغلاق الإعلان" className={cn("-me-1.5 inline-flex h-tap w-tap items-center justify-center rounded-full transition-colors hover:bg-onPrimary/10", !many && "ms-auto")}>
              <AppIcons.closeCircle aria-hidden className="h-6 w-6" />
            </button>
          )}
        </div>
      )}
      <div className={cn("deck-slides grid", (many || onClose) && "deck-under")}>
        {campaigns.map((c, i) => (
          <a
            key={c.id}
            href={preview ? c.target_url || undefined : campaignClickUrl(c.id)}
            target="_blank"
            rel="sponsored noopener"
            className={cn("deck-slide group", !c.image && "deck-bare")}
            data-at={i === at ? "now" : i < at ? "gone" : "next"}
          >
            <span className="deck-by truncate text-micro text-onDark">
              {c.label || "إعلان"}
              {c.advertiser && <> · <b className="font-semibold text-onPrimary">{c.advertiser}</b></>}
            </span>
            {c.image && <Picture src={c.image} />}
            <span className="deck-text">
              <span className="deck-title block text-balance">{c.headline}</span>
              {c.body && <span className="deck-body mt-1 text-body text-onDark">{c.body}</span>}
            </span>
            <span className="deck-cta flex min-h-14 items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-gold px-5 text-body font-bold text-onGold transition-colors group-hover:bg-goldLight">
              {c.cta_label || "اعرف أكثر"} ↗
            </span>
          </a>
        ))}
      </div>
    </section>
  );
}
