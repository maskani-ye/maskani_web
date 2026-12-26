"use client";

import { useEffect, useRef, useState } from "react";
import {
  campaignClickUrl, campaignImpressionUrl, detectPlatform, fetchCampaigns, type Campaign,
} from "@/lib/campaigns";
import { buttonClass } from "@/components/ui/buttonClass";
import * as AppIcons from "@/lib/core/themes/app_icons";

// النافذة المنبثقة — موضع «spotlight» يختاره المشرف من /admin/campaigns.
//
// ⚠️ **لا تظهر في أوّل صفحةٍ يفتحها الزائر.** جوجل يخفض ترتيب صفحات الجوّال التي
// تغطّي محتواها نافذةٌ فور الوصول من نتائج البحث (intrusive interstitials)، والزائر
// القادم من البحث يرى أوّل صفحة. فتنتظر الصفحة الثانية من الجلسة، ثم ثوانيَ بعدها.
// ⚠️ **ولا تتكرّر على الزائر نفسه** قبل مرور `spotlight_every_hours` (يحدّدها المشرف).
// التخزين المحلّي هنا راحةٌ لا عقد: إن تعذّر، تظهر مرّة في الجلسة على الأكثر.

const VIEWS_KEY = "mk_spot_views";
const seenKey = (id: number) => `mk_spot_${id}`;
const DELAY_MS = 4000;

function bumpViews(): number {
  try {
    const n = Number(sessionStorage.getItem(VIEWS_KEY) || 0) + 1;
    sessionStorage.setItem(VIEWS_KEY, String(n));
    return n;
  } catch {
    return 1;
  }
}

function seenRecently(id: number, hours: number): boolean {
  try {
    const at = Number(localStorage.getItem(seenKey(id)) || 0);
    return Date.now() - at < hours * 3600_000;
  } catch {
    return false;
  }
}

function markSeen(id: number) {
  try {
    localStorage.setItem(seenKey(id), String(Date.now()));
  } catch {
    /* تخزينٌ محجوب — يكفي أنّ الجلسة لن تُعيدها (shownThisSession) */
  }
}

let shownThisSession = false;

export function CampaignSpotlight({ pathname, country }: { pathname: string; country?: string | null }) {
  const [campaign, setCampaign] = useState<Campaign | null>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const views = bumpViews();
    if (views < 2 || shownThisSession) return;
    let alive = true;
    const t = window.setTimeout(async () => {
      const [c] = await fetchCampaigns("spotlight", { country, platform: detectPlatform() });
      if (!alive || !c || shownThisSession) return;
      if (seenRecently(c.id, c.spotlight_every_hours ?? 24)) return;
      shownThisSession = true;
      markSeen(c.id);
      setCampaign(c);
      // النافذة تغطّي الصفحة، فظهورها رؤيةٌ مؤكّدة — يُعدّ فوراً.
      fetch(campaignImpressionUrl(c.id), { method: "POST", keepalive: true }).catch(() => {});
    }, DELAY_MS);
    return () => {
      alive = false;
      window.clearTimeout(t);
    };
  }, [pathname, country]);

  useEffect(() => {
    if (!campaign) return;
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setCampaign(null);
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [campaign]);

  if (!campaign) return null;
  const c = campaign;

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-primaryDark/45 p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) setCampaign(null);
      }}
    >
      <div role="dialog" aria-modal="true" aria-label={c.headline} className="relative w-full max-w-sm animate-sheet-up overflow-hidden rounded-3xl bg-primary p-6 text-onPrimary shadow-float">
        <div className="flex min-h-tap items-center justify-between gap-3">
          <span className="text-micro text-onDark">{c.label || "إعلان"}</span>
          <button ref={closeRef} type="button" onClick={() => setCampaign(null)} aria-label="إغلاق" className="-me-2 inline-flex h-tap w-tap items-center justify-center rounded-full bg-onPrimary/10 transition-colors hover:bg-onPrimary/20">
            <AppIcons.closeCircle aria-hidden className="h-6 w-6" />
          </button>
        </div>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {c.image && <img src={c.image} alt="" width={192} height={96} className="mt-4 h-24 w-auto max-w-full rounded-xl object-contain" />}
        <p className="mt-4 text-balance text-h2">{c.headline}</p>
        {c.body && <p className="mt-2 text-body text-onDark">{c.body}</p>}
        <a href={campaignClickUrl(c.id)} target="_blank" rel="sponsored noopener" onClick={() => setCampaign(null)} className={buttonClass({ variant: "gold", size: "lg", fullWidth: true, className: "mt-6" })}>
          {c.cta_label || "اعرف أكثر"} ↗
        </a>
      </div>
    </div>
  );
}
