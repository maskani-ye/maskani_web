"use client";

import Link from "next/link";
import { Avatar } from "@/components/ui/Avatar";
import { Button } from "@/components/ui/Button";
import * as AppIcons from "@/lib/core/themes/app_icons";
import { formatPrice, PRICE_ON_REQUEST } from "@/lib/utils";

export interface OfferCardData {
  id: number;
  name: string; avatar: string | null; verified?: boolean;
  message: string;
  price?: string | null; currency?: string | null;
  phone?: string | null;
  accepted: boolean;
  property?: { id: number; title: string } | null;
}

/** عرض وصل على طلب: من قدّمه، وبكم، وما يفعله صاحب الطلب به. */
export function OfferCard({ offer: o, onAccept, onChat, busy }: { offer: OfferCardData; /** غائب حين اختير عرض آخر */ onAccept?: () => void; onChat: () => void; busy?: boolean }) {
  return (
    <article className="rounded-panel border border-divider bg-surface p-3.5">
      <div className="flex items-center gap-3">
        <Avatar src={o.avatar} name={o.name} className="h-12 w-12 text-title font-semibold" />
        <div className="min-w-0 flex-1">
          <h3 className="flex items-center gap-1 text-body font-semibold text-textPrimary">{o.name}{o.verified && <AppIcons.checkCircle weight="Bold" aria-label="موثّق" className="h-4 w-4 text-success" />}</h3>
          <p className="whitespace-pre-line text-caption text-textSecondary">{o.message}</p>
          {o.property && <Link href={`/properties/${o.property.id}`} className="inline-flex min-h-8 items-center text-caption font-semibold text-primary underline">{o.property.title}</Link>}
        </div>
        <span className="shrink-0 text-title text-textPrimary">{Number(o.price) > 0 ? formatPrice(o.price, o.currency) : <span className="text-caption font-semibold text-textSecondary">{PRICE_ON_REQUEST}</span>}</span>
      </div>
      <div className="mt-3 flex gap-2">
        {o.accepted
          ? <span className="inline-flex min-h-tap flex-1 items-center justify-center gap-1.5 rounded-xl bg-primary-100 text-body font-bold text-primary"><AppIcons.checkCircle weight="Bold" className="h-4.5 w-4.5" /> اخترته</span>
          : onAccept && <Button variant="soft" onClick={onAccept} disabled={busy} className="min-h-tap flex-1">اختيار العرض</Button>}
        <Button onClick={onChat} className="min-h-tap flex-1">مراسلة</Button>
        {o.phone && <a href={`tel:${o.phone}`} aria-label={`اتصل بـ${o.name}`} className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary-100 text-primary"><AppIcons.phone className="h-5 w-5" /></a>}
      </div>
    </article>
  );
}
