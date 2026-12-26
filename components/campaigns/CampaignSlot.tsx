"use client";

import { useEffect, useState } from "react";
import { detectPlatform, fetchCampaigns, type Campaign, type CampaignPlacement } from "@/lib/campaigns";
import { Shell } from "@/components/layout/PageShell";
import { CampaignDeck } from "./CampaignDeck";
import { useOnScreen } from "./onScreen";

/**
 * موضع إعلان داخل الصفحة: يجلب في المتصفّح ما يستحقّه الموضع وسوقه وجهاز الزائر،
 * ولا يرسم شيئاً إن لم يوجد.
 */
export function CampaignSlot({
  placement,
  country,
  city,
  topic,
  shell = false,
}: {
  placement: CampaignPlacement;
  country?: string | null;
  city?: number | null;
  /** نصّ الصفحة (عنوان، وسوم) — يطابق «كلمات الموضوع» في الإعلان */
  topic?: (string | null | undefined)[];
  /** يلفّ البطاقة بعرض المحتوى الموحّد — حين يقع الموضع خارج أيّ حاوية */
  shell?: boolean;
}) {
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const topicKey = (topic ?? []).filter(Boolean).join(" ");
  const { ref, seen } = useOnScreen<HTMLDivElement>(campaigns.length > 0);

  useEffect(() => {
    let alive = true;
    setCampaigns([]);
    fetchCampaigns(placement, { country, city, topic: [topicKey], platform: detectPlatform() })
      .then((c) => alive && setCampaigns(c));
    return () => {
      alive = false;
    };
  }, [placement, country, city, topicKey]);

  if (!campaigns.length) return null;
  const deck = <div ref={ref}><CampaignDeck campaigns={campaigns} variant="page" live={seen} /></div>;
  return shell ? <Shell className="pb-10">{deck}</Shell> : deck;
}
