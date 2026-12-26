"use client";

import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { Grid, Section } from "@/components/layout/PageShell";
import { OfferCard, type OfferCardData } from "@/components/requests/OfferCard";
import { useStartConversation } from "@/hooks/useStartConversation";
import { api, getErrorMessage } from "@/lib/api";
import { offersText } from "@/components/cards/shell";
import type { Property } from "@/types";

/** العرض كما يردّ به الخادم في السوقين: الأسماء تختلف والمعنى واحد. */
interface ApiOffer {
  id: number; message: string; price?: string | null; currency?: string | null; is_accepted: boolean;
  offered_by?: number; offered_by_name?: string; offered_by_avatar?: string | null; offered_by_verified?: boolean; contact_phone?: string; property_details?: Property | null;
  provider?: number; provider_name?: string; provider_avatar?: string | null; provider_verified?: boolean; offerer_phone?: string | null;
}
type Row = OfferCardData & { user?: number };
const row = (o: ApiOffer): Row => ({
  id: o.id, message: o.message, price: o.price, currency: o.currency, accepted: o.is_accepted,
  user: o.offered_by ?? o.provider, name: o.offered_by_name ?? o.provider_name ?? "", avatar: o.offered_by_avatar ?? o.provider_avatar ?? null,
  verified: o.offered_by_verified ?? o.provider_verified, phone: o.contact_phone || o.offerer_phone,
  property: o.property_details ? { id: o.property_details.id, title: o.property_details.title } : null,
});

/** العروض التي وصلت على الطلب، لصاحبه وحده. */
export function Offers({ path, open, onChange }: { path: string; open: boolean; onChange: () => void }) {
  const { start, starting } = useStartConversation();
  const [rows, setRows] = useState<Row[]>([]);
  const [busy, setBusy] = useState(false);
  const load = useCallback(() => api.get(`${path}/offers/`).then((r) => setRows((r.data.results ?? r.data ?? []).map(row))).catch(() => {}), [path]);
  useEffect(() => { load(); }, [load]);

  const accept = async (id: number) => {
    setBusy(true);
    try {
      await api.post(`${path}/offers/${id}/accept/`);
      await load();
      onChange();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };
  if (!rows.length) return null;
  const chosen = rows.some((o) => o.accepted);
  return (
    <Section title={`${offersText(rows.length)} حتى الآن`}>
      <Grid cols={2}>
        {rows.map((o) => <OfferCard key={o.id} offer={o} busy={busy || starting} onChat={() => start(o.user)} onAccept={open && !chosen ? () => accept(o.id) : undefined} />)}
      </Grid>
    </Section>
  );
}
