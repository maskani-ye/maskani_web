"use client";

import { useEffect, useState } from "react";
import { detectPlatform, fetchCampaigns, type Campaign } from "@/lib/campaigns";
import { cn } from "@/lib/utils";
import { CampaignDeck } from "./CampaignDeck";
import { useFloatBlocked } from "./onScreen";

// البطاقة العائمة — موضع «site_wide»: أمام الزائر في كل صفحة، وتبقى معه بين الصفحات.
//
// ⚠️ على الجوّال أقلّ من ربع الشاشة: جوجل يخفض ترتيب الصفحة التي يغطّي محتواها
// إعلانٌ فور الوصول من البحث (intrusive interstitials).
// ⚠️ من أغلقها لا تعود إليه قبل `spotlight_every_hours` (يحدّدها المشرف).
// التخزين المحلّي هنا راحةٌ لا عقد: إن تعذّر، بقيت مغلقة حتى تُحمَّل الصفحة من جديد.

const KEY = "mk_float_until";
const DELAY_MS = 2000;

function closedStill(): boolean {
  try {
    return Date.now() < Number(localStorage.getItem(KEY) || 0);
  } catch {
    return false;
  }
}

export function CampaignFloat({ country }: { country?: string | null }) {
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [closed, setClosed] = useState(false);
  const blocked = useFloatBlocked();

  useEffect(() => {
    if (closed || closedStill()) return;
    let alive = true;
    const t = window.setTimeout(async () => {
      const c = await fetchCampaigns("site_wide", { country, platform: detectPlatform() });
      if (alive) setCampaigns(c);
    }, DELAY_MS);
    return () => {
      alive = false;
      window.clearTimeout(t);
    };
  }, [country, closed]);

  if (closed || !campaigns.length) return null;

  const close = () => {
    const hours = Math.min(...campaigns.map((c) => c.spotlight_every_hours ?? 24));
    try { localStorage.setItem(KEY, String(Date.now() + hours * 3600_000)); } catch { /* مغلقة في هذه الزيارة وحدها */ }
    setClosed(true);
  };

  return (
    <div className={cn("w-panel max-w-full self-end transition-[transform,opacity,visibility] duration-300 xl:ms-auto", blocked ? "invisible translate-y-6 opacity-0" : "pointer-events-auto animate-sheet-up")}>
      <CampaignDeck key={campaigns.map((c) => c.id).join()} campaigns={campaigns} variant="float" live={!blocked} onClose={close} />
    </div>
  );
}
