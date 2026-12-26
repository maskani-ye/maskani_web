"use client";

import { useCallback, useEffect, useState } from "react";
import { AreaMap } from "@/components/map/AreaMap";
import { Facts } from "@/components/layout/Facts";
import { Grid, PageShell, Panel, PanelTitle, Section, Split } from "@/components/layout/PageShell";
import { PageLoading, PageMissing } from "@/components/layout/PageState";
import { PropertyCard, type PropertyCardData } from "@/components/properties/PropertyCard";
import { Matches, useMatches } from "@/components/requests/Matches";
import { OfferForm } from "@/components/requests/OfferForm";
import { Offers } from "@/components/requests/Offers";
import { OwnerPanel } from "@/components/requests/OwnerPanel";
import { requestPlace, requestTitle } from "@/components/requests/RequestCard";
import { SceneActions } from "@/components/requests/SceneActions";
import { requestFacts } from "@/components/requests/requestFacts";
import { YouTubePlayer } from "@/components/ui/YouTubePlayer";
import { useAuth } from "@/context/AuthContext";
import { api } from "@/lib/api";
import type { ClientRequest, PaginatedResponse, Property } from "@/types";

/** ما زاد عن سطرين يُقرأ في لوحته لا تحت العنوان */
const LEAD = 110;

export default function RequestDetailClient({ id, initialRequest }: { id: string; initialRequest: ClientRequest | null }) {
  const { user } = useAuth();
  const path = `/requests/${id}`;
  const [request, setRequest] = useState<ClientRequest | null>(initialRequest);
  const [loading, setLoading] = useState(!initialRequest);
  const [nearby, setNearby] = useState<Property[]>([]);
  const { matches, matching, match } = useMatches<PropertyCardData>(path);

  const load = useCallback(() => {
    api.get<ClientRequest>(`${path}/`).then((r) => setRequest(r.data)).catch(() => {}).finally(() => setLoading(false));
  }, [path]);
  useEffect(() => { load(); }, [load]);

  const { city, property_type_id: type, offer_type: offer } = request ?? {};
  useEffect(() => {
    if (!city) return;
    const params = { city, limit: 4, offset: 0, ...(type ? { property_type: type } : {}), ...(offer && offer !== "any" ? { offer_type: offer } : {}) };
    // الأقرب لما طلبه، ثم أحدث ما في مدينته حين لا يوجد مثله.
    const get = (p: object) => api.get<PaginatedResponse<Property>>("/properties/", { params: p }).then((r) => r.data.results ?? []);
    get(params).then(async (rows) => setNearby(rows.length ? rows : await get({ city, limit: 4, offset: 0 }))).catch(() => {});
  }, [city, type, offer]);

  if (loading) return <PageLoading title="نفتح الطلب…" />;
  if (!request) return <PageMissing title="الطلب غير موجود" text="ربما أغلقه صاحبه." href="/requests" label="كل الطلبات" />;

  const title = requestTitle(request);
  const owner = user?.id === request.client;
  const open = request.is_active && !request.is_expired;
  const specs = request.additional_specs?.trim() ?? "";
  const brief = specs.length <= LEAD;
  const lead = [request.neighborhood || (brief && specs ? "" : requestPlace(request)), brief ? specs : ""].filter(Boolean).join("، ");

  return (
    <PageShell title={title} lead={lead} crumbs={[{ label: "الطلبات", href: "/requests" }, { label: title.split(/\s+لل(?:بيع|شراء|إيجار)/)[0] }]}>
      <Split
        aside={
          owner ? <OwnerPanel path={path} photo="apt" offers={request.offers_count} open={open} onClosed={load} matchLabel="رشّح لي عقارات" matching={matching} onMatch={match} />
            : open ? (
              <OfferForm
                title="عندك ما يناسبه؟" pricePlaceholder="مثال: 55,000" messagePlaceholder="صف العقار باختصار" back="/requests" withProperty
                currency={request.currency} owner={request.client}
                send={(d) => api.post(`${path}/offers/create/`, { message: d.message, contact_phone: d.phone, ...(d.price && { price: d.price, currency: request.currency }), ...(d.property && { property: Number(d.property) }) })}
              />
            ) : <Panel className="flex-1"><PanelTitle note="لا يستقبل عروضًا جديدة.">هذا الطلب مغلق</PanelTitle></Panel>
        }
      >
        <div className="relative flex min-h-65 flex-1">
          <AreaMap cityId={request.city} cityName={request.city_name} label="المنطقة المطلوبة" className="min-h-65 flex-1" />
          <SceneActions offers={request.offers_count} title={title} text={`طلب عقاري على مسكني: ${title}`} />
        </div>
        <Facts items={requestFacts(request, "أعلى سعر")} />
      </Split>

      {!brief && <Panel><PanelTitle>ما الذي يبحث عنه</PanelTitle><p className="mt-3 whitespace-pre-line text-body-lg text-textPrimary">{specs}</p></Panel>}
      {request.video_url && <Section title="كما يوضّحه"><YouTubePlayer url={request.video_url} title={title} /></Section>}
      {owner && <Offers path={path} open={open} onChange={load} />}
      {matches && matches.length > 0
        ? <Matches title="الأنسب لطلبك" cols={4} items={matches}>{(p) => <PropertyCard property={p} />}</Matches>
        : nearby.length > 0 && (
          <Section title="قريبة مما يطلبه" href="/properties" linkLabel="كل العقارات">
            <Grid cols={4}>{nearby.map((p) => <PropertyCard key={p.id} property={p} />)}</Grid>
          </Section>
        )}
    </PageShell>
  );
}
