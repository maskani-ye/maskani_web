"use client";

import { useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { ConversationList } from "@/components/chat/ConversationList";
import { ListingAside } from "@/components/chat/ListingAside";
import { Thread } from "@/components/chat/Thread";
import { PageShell } from "@/components/layout/PageShell";
import { PageLoading } from "@/components/layout/PageState";
import { useConversations } from "@/lib/hooks/useConversations";
import { useRequireUser } from "@/lib/hooks/useRequireUser";
import { titleAndPlace } from "@/lib/propertyTitle";

export default function ChatPage() {
  const id = Number(useParams<{ id: string }>().id);
  const user = useRequireUser();
  const router = useRouter();
  const { items, hasMore, more } = useConversations(!!user);
  const found = items?.find((c) => c.id === id);

  // محادثة قديمة ليست في أوّل القائمة: تُجلب الصفحات حتى تظهر.
  useEffect(() => { if (items && !found && hasMore) void more(); }, [items, found, hasMore, more]);

  if (!user) return <PageLoading title="المحادثة" />;
  const name = found?.other_participant.full_name;
  const home = found?.property_details;
  return (
    <PageShell
      compact
      crumbs={[{ label: "المحادثات", href: "/chat" }, { label: name || "محادثة" }]}
      title={home ? `محادثة عن ${titleAndPlace(home).title}` : name ? `محادثة مع ${name}` : "محادثة"}
    >
      <div className="grid gap-5 mid:h-chat mid:grid-cols-chat wide:grid-cols-chat-wide">
        <ConversationList small items={items} active={id} hasMore={hasMore} onMore={more} className="max-wide:hidden" />
        <Thread key={id} id={id} conversation={items ? found ?? null : undefined} onMissing={() => router.replace("/chat")} className="h-thread mid:h-auto" />
        <ListingAside conversation={found} />
      </div>
    </PageShell>
  );
}
