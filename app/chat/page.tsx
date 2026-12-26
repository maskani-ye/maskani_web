"use client";

import { useMemo } from "react";
import { useRouter } from "next/navigation";
import { ConversationList } from "@/components/chat/ConversationList";
import { PageShell } from "@/components/layout/PageShell";
import { LiveMap, useCityCenter, usePlaces } from "@/components/map";
import { STREET_ZOOM } from "@/components/map/constants";
import * as AppIcons from "@/lib/core/themes/app_icons";
import { useConversations } from "@/lib/hooks/useConversations";
import { useRequireUser } from "@/lib/hooks/useRequireUser";

export default function ChatsPage() {
  const user = useRequireUser();
  const router = useRouter();
  const { items, hasMore, more } = useConversations(!!user);
  const city = useCityCenter();

  // عقار سُئل عنه أكثر من مرّة دبّوس واحد يفتح أحدث محادثاته، وعدده مجموعها.
  const homes = useMemo(() => {
    const byHome = new Map<number, NonNullable<NonNullable<typeof items>[number]["property_details"]> & { unread: number }>();
    (items ?? []).forEach(({ property_details: p, unread_count }) => { if (p) byHome.set(p.id, { ...p, unread: (byHome.get(p.id)?.unread ?? 0) + unread_count }); });
    return [...byHome.values()].map((p) => ({ ...p, on: p.unread > 0 }));
  }, [items]);
  const { points, center, fit } = usePlaces(homes, city);
  const open = (id: number) => { const c = items?.find((x) => x.property_details?.id === id); if (c) router.push(`/chat/${c.id}`); };

  return (
    <PageShell title="المحادثات" lead="كل محادثة مربوطة بعقارها على الخريطة.">
      <div className="grid gap-5 mid:h-chat mid:grid-cols-chats">
        <ConversationList items={items} hasMore={hasMore} onMore={more} />
        <div className="map-with-card relative h-95 overflow-hidden rounded-3xl bg-mapLand mid:h-auto">
          <LiveMap center={center} fit={fit} fitZoom={STREET_ZOOM} zoom={STREET_ZOOM} points={points} onSelect={open} gentle controls={false} padding={{ bottom: 110 }} />
          <div className="absolute inset-x-4 bottom-4 flex items-center gap-3.5 rounded-fact bg-surface px-5 py-3.5 shadow-e3">
            <AppIcons.chatRoundDots aria-hidden className="h-7 w-7 shrink-0 text-primary" />
            <span className="min-w-0 flex-1">
              <b className="block text-label text-textPrimary">{items?.length === 0 ? "كل محادثة تظهر هنا بعقارها" : "اختر محادثة لتكملها"}</b>
              <span className="block text-caption text-textSecondary">{items?.length === 0 ? "تفتحها من القائمة، أو من دبوسها." : "من القائمة، أو من دبوسها على الخريطة."}</span>
            </span>
          </div>
        </div>
      </div>
    </PageShell>
  );
}
