"use client";

import Link from "next/link";
import { RequestRow } from "@/components/cards/shell";

/** بيانات بطاقة طلب الخدمة (job) — متوافق بنيوياً مع كائنات jobs. */
export interface JobCardData {
  id: number;
  title?: string;
  category?: { name_ar?: string; icon?: string } | null;
  city_name?: string | null;
  budget_min?: string | number | null;
  budget_max?: string | number | null;
  currency?: string | null;
  offers_count?: number;
  created_at?: string;
  expires_at?: string | null;
}

/** بطاقة طلب خدمة موحّدة — مصدر واحد لكل الصفحات. ❌ لا تُكرّرها. */
export function JobCard({ job: req }: { job: JobCardData }) {
  return (
    <Link href={`/jobs/${req.id}`} className="block">
      <RequestRow id={req.id} title={req.title || "طلب خدمة"} subtitle={[req.category?.name_ar, req.city_name].filter(Boolean).join("، ")} budget={req.budget_max} currency={req.currency} offers={req.offers_count ?? 0} expiresAt={req.expires_at} />
    </Link>
  );
}

export default JobCard;
