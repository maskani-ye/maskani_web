"use client";

import { useCallback, useEffect, useState } from "react";
import { Facts } from "@/components/layout/Facts";
import { PageShell, Panel, PanelTitle, Section, Split } from "@/components/layout/PageShell";
import { PageLoading, PageMissing } from "@/components/layout/PageState";
import { Matches, useMatches } from "@/components/requests/Matches";
import { OfferForm } from "@/components/requests/OfferForm";
import { Offers } from "@/components/requests/Offers";
import { OwnerPanel } from "@/components/requests/OwnerPanel";
import { SceneActions } from "@/components/requests/SceneActions";
import { requestFacts } from "@/components/requests/requestFacts";
import { ServiceCard, type ServiceCardData } from "@/components/services/ServiceCard";
import { YouTubePlayer } from "@/components/ui/YouTubePlayer";
import { useAuth } from "@/context/AuthContext";
import { api } from "@/lib/api";
import { servicePhoto } from "@/lib/serviceIcons";

export interface ServiceRequest {
  id: number;
  title: string;
  description: string;
  /** صورة المشكلة كما رفعها صاحبها */
  image?: string | null;
  category: { id: number; name_ar: string } | null;
  city_name: string;
  client: number;
  client_name: string;
  budget_min: string | null;
  budget_max: string | null;
  currency: string;
  contact_phone: string;
  is_active: boolean;
  is_expired?: boolean;
  expires_at?: string | null;
  status: string;
  offers_count: number;
  /** رابط فيديو يوتيوب اختياري */
  video_url?: string | null;
  created_at: string;
}

/** ما زاد عن سطرين يُقرأ في لوحته لا تحت العنوان */
const LEAD = 110;

export default function JobDetailClient({ id, initialRequest }: { id: string; initialRequest: ServiceRequest | null }) {
  const { user } = useAuth();
  const path = `/jobs/${id}`;
  const [job, setJob] = useState<ServiceRequest | null>(initialRequest);
  const [loading, setLoading] = useState(!initialRequest);
  const { matches, matching, match } = useMatches<ServiceCardData>(path);

  const load = useCallback(() => {
    api.get<ServiceRequest>(`${path}/`).then((r) => setJob(r.data)).catch(() => {}).finally(() => setLoading(false));
  }, [path]);
  useEffect(() => { load(); }, [load]);

  if (loading) return <PageLoading title="نفتح الطلب…" />;
  if (!job) return <PageMissing title="الطلب غير موجود" text="ربما أغلقه صاحبه." href="/jobs" label="كل طلبات الخدمات" />;

  const owner = user?.id === job.client;
  const open = job.is_active && !job.is_expired;
  const about = job.description?.trim() ?? "";
  const brief = about.length <= LEAD;

  return (
    <PageShell
      title={job.title}
      lead={brief && about ? about : [job.category?.name_ar, job.city_name].filter(Boolean).join("، ")}
      crumbs={[{ label: "الطلبات", href: "/requests" }, { label: "الخدمات", href: "/jobs" }, { label: job.title.split(/\s+/).slice(0, 2).join(" ") }]}
    >
      <Split
        aside={
          owner ? <OwnerPanel path={path} photo="worker" offers={job.offers_count} open={open} onClosed={load} matchLabel="رشّح لي من ينفّذ" matching={matching} onMatch={match} />
            : open ? (
              <OfferForm
                title="قدّم عرضك" pricePlaceholder="مثال: 20,000" messagePlaceholder="متى تحضر؟ وماذا يشمل السعر؟" back="/jobs"
                currency={job.currency} owner={job.client}
                send={(d) => api.post(`${path}/offers/`, { message: d.message, currency: job.currency, ...(d.price && { price: d.price }) })}
              />
            ) : <Panel className="flex-1"><PanelTitle note="لا يستقبل عروضًا جديدة.">هذا الطلب مغلق</PanelTitle></Panel>
        }
      >
        <div className="relative min-h-75 flex-1 overflow-hidden rounded-3xl bg-divider">
          <img src={job.image || servicePhoto(job.category)} alt={job.image ? job.title : `صورة توضيحية: ${job.category?.name_ar ?? "خدمة"}`} className="absolute inset-0 h-full w-full object-cover" />
          <SceneActions offers={job.offers_count} title={job.title} text={`طلب خدمة على مسكني: ${job.title}`} />
        </div>
        <Facts items={requestFacts(job, "أعلى ميزانية")} />
      </Split>

      {!brief && <Panel><PanelTitle>تفاصيل العمل</PanelTitle><p className="mt-3 whitespace-pre-line text-body-lg text-textPrimary">{about}</p></Panel>}
      {job.video_url && <Section title="كما يوضّحه"><YouTubePlayer url={job.video_url} title={job.title} /></Section>}
      {owner && <Offers path={path} open={open} onChange={load} />}
      {matches && matches.length > 0 && <Matches title="الأنسب لعملك" cols={3} items={matches}>{(p) => <ServiceCard provider={p} />}</Matches>}
    </PageShell>
  );
}
