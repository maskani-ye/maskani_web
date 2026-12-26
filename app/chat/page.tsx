"use client";

import { useState, useEffect, useRef, type ComponentType } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { api, getErrorMessage } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { useAuthGate } from "@/context/AuthGate";
import { formatRelativeTime } from "@/lib/utils";
import type { Conversation, PaginatedResponse } from "@/types";
import { Skeleton } from "@/components/ui/Skeleton";
import { PageHeader } from "@/components/ui/PageHeader";
import { EmptyState } from "@/components/ui/EmptyState";
import { Badge } from "@/components/ui/Badge";
import { toast } from "sonner";
import * as AppIcons from "@/lib/core/themes/app_icons";

const LIMIT = 20;
const POLL_MS = 15000;
const asIcon = (I: ComponentType<{ className?: string }>) => I;

export default function ChatListPage() {
  const { user, loading: authLoading } = useAuth();
  const { requireAuth } = useAuthGate();
  const router = useRouter();
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [loading, setLoading] = useState(true);
  const firstLoad = useRef(true);

  useEffect(() => {
    if (!authLoading && !user) requireAuth(undefined, () => router.push("/"));
  }, [user, authLoading, router]);

  useEffect(() => {
    if (authLoading || !user) return;

    const fetchConversations = async () => {
      try {
        const res = await api.get<PaginatedResponse<Conversation>>("/chat/conversations/", {
          params: { offset: 0, limit: LIMIT },
        });
        setConversations(res.data.results);
      } catch (err) {
        if (firstLoad.current) toast.error(getErrorMessage(err));
      } finally {
        firstLoad.current = false;
        setLoading(false);
      }
    };

    fetchConversations();
    const interval = setInterval(fetchConversations, POLL_MS);
    return () => clearInterval(interval);
  }, [authLoading, user]);

  return (
    <div className="max-w-2xl mx-auto px-4 py-8">
      <div className="mb-6">
        <PageHeader icon={<AppIcons.chatRoundDots />} title="المحادثات" subtitle="رسائلك المباشرة" />
      </div>

      <div className="bg-white rounded-2xl card-shadow overflow-hidden">
        {loading ? (
          <div className="space-y-px p-4">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="flex items-center gap-3 py-3">
                <Skeleton className="h-12 w-12 rounded-full" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-3.5 w-1/3" />
                  <Skeleton className="h-3 w-2/3" />
                </div>
              </div>
            ))}
          </div>
        ) : conversations.length === 0 ? (
          <EmptyState
            icon={asIcon(AppIcons.chatRoundDots)}
            title="لا توجد محادثات"
            message="ابدأ محادثة من صفحة عقار أو ملف مستخدم"
          />
        ) : (
          <div className="divide-y divide-muted-50">
            {conversations.map((c) => {
              const other = c.other_participant;
              return (
                <Link
                  key={c.id}
                  href={`/chat/${c.id}`}
                  className="flex items-center gap-3 p-4 hover:bg-muted-50 transition-colors"
                >
                  <div className="relative shrink-0">
                    <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center overflow-hidden">
                      {other?.avatar ? (
                        <img src={other.avatar} alt="" className="w-full h-full object-cover" />
                      ) : (
                        <AppIcons.user className="h-6 w-6 text-primary" />
                      )}
                    </div>
                    {other?.is_online && (
                      <span className="absolute bottom-0 left-0 w-3 h-3 rounded-full bg-success-500 border-2 border-white" title="متصل الآن" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <p className={`text-body text-ink truncate ${c.unread_count > 0 ? "font-bold" : "font-semibold"}`}>
                        {other?.full_name ?? "مستخدم"}
                      </p>
                      {c.last_message?.created_at && (
                        <span className="text-caption text-muted shrink-0">{formatRelativeTime(c.last_message.created_at)}</span>
                      )}
                    </div>
                    <div className="flex items-center justify-between gap-2 mt-0.5">
                      <p className={`text-body truncate ${c.unread_count > 0 ? "text-ink font-medium" : "text-muted-500"}`}>
                        {c.last_message?.body ?? "لا توجد رسائل بعد"}
                      </p>
                      {c.unread_count > 0 && (
                        <Badge variant="success" className="shrink-0">{c.unread_count}</Badge>
                      )}
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
