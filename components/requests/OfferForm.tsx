"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import Link from "@/components/nav/MarketLink";
import { Textarea } from "@/components/forms/fields";
import { Panel, PanelTitle } from "@/components/layout/PageShell";
import { Button } from "@/components/ui/Button";
import { buttonClass } from "@/components/ui/buttonClass";
import { Done } from "@/components/ui/Done";
import { MoneyInput } from "@/components/ui/MoneyInput";
import { PhoneField } from "@/components/ui/PhoneField";
import { Select } from "@/components/ui/Select";
import { useAuth } from "@/context/AuthContext";
import { useAuthGate } from "@/context/AuthGate";
import { useStartConversation } from "@/hooks/useStartConversation";
import { api, getErrorMessage } from "@/lib/api";
import * as AppIcons from "@/lib/core/themes/app_icons";
import { CURRENCY_SYMBOLS } from "@/lib/utils";
import type { PaginatedResponse, Property } from "@/types";

export interface OfferDraft { price: string; message: string; phone: string; property: string }

/**
 * نموذج تقديم العرض، لطلب العقار وطلب الخدمة. يُكتب بلا دخول، والدخول عند
 * الإرسال وحده فلا يضيع ما كُتب.
 */
export function OfferForm({ title, pricePlaceholder, messagePlaceholder, currency, owner, back, withProperty = false, send }: {
  title: string; pricePlaceholder: string; messagePlaceholder: string; currency: string; owner: number; back: string;
  /** عرض العقار يحتاج رقم تواصل، ويقبل ربط عقار منشور */
  withProperty?: boolean;
  send: (draft: OfferDraft) => Promise<unknown>;
}) {
  const { user } = useAuth();
  const { requireAuth } = useAuthGate();
  const { start, starting } = useStartConversation();
  const [draft, setDraft] = useState<OfferDraft>({ price: "", message: "", phone: "", property: "" });
  const [mine, setMine] = useState<Property[]>([]);
  const [state, setState] = useState<"idle" | "busy" | "sent">("idle");
  const set = (patch: Partial<OfferDraft>) => setDraft((d) => ({ ...d, ...patch }));

  useEffect(() => {
    if (!user || !withProperty) return;
    api.get<PaginatedResponse<Property>>("/properties/my/", { params: { offset: 0, limit: 100 } }).then((r) => setMine(r.data.results ?? [])).catch(() => {});
  }, [user, withProperty]);

  const phone = user?.phone || draft.phone;
  const submit = async () => {
    if (!draft.message.trim()) return void toast.error("اكتب رسالتك أولًا");
    if (!requireAuth()) return;
    if (withProperty && !phone.trim()) return void toast.error("أدخل رقم التواصل");
    setState("busy");
    try {
      await send({ ...draft, phone });
      setState("sent");
    } catch (err) {
      toast.error(getErrorMessage(err));
      setState("idle");
    }
  };

  return (
    <Panel className="relative flex-1">
      <PanelTitle className="pe-12">{title}</PanelTitle>
      <button type="button" onClick={() => start(owner)} disabled={starting} aria-label="راسل صاحب الطلب" title="راسل صاحب الطلب" className="absolute end-4.5 top-4 inline-flex h-11 w-11 items-center justify-center rounded-full bg-background text-textPrimary transition-colors hover:bg-primary-100"><AppIcons.chatRoundDots className="h-5 w-5" /></button>
      {state === "sent" ? (
        <Done title="وصل عرضك" text="سنخبرك حين يردّ صاحب الطلب."><Link href={back} className={buttonClass({ fullWidth: true })}>عودة إلى الطلبات</Link></Done>
      ) : (
        <form className="mt-4 flex flex-col gap-4" onSubmit={(e) => { e.preventDefault(); submit(); }}>
          <MoneyInput label="السعر المقترح" placeholder={pricePlaceholder} symbol={CURRENCY_SYMBOLS[currency] ?? currency} value={draft.price} onChange={(price) => set({ price })} hint={false} />
          <Textarea label="رسالتك" placeholder={messagePlaceholder} rows={5} value={draft.message} onChange={(e) => set({ message: e.target.value })} />
          {mine.length > 0 && <Select label="اربطه بعقار من عقاراتك (اختياري)" placeholder="بلا عقار" options={mine.map((p) => ({ value: p.id, label: p.title }))} value={draft.property} onChange={(e) => set({ property: e.target.value })} />}
          {withProperty && user && !user.phone && <PhoneField label="رقم التواصل" value={draft.phone} onChange={(v) => set({ phone: v })} />}
          <Button type="submit" variant="gold" fullWidth loading={state === "busy"}>إرسال العرض</Button>
        </form>
      )}
    </Panel>
  );
}
