"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { api, getErrorMessage } from "@/lib/api";
import type { Conversation, PaginatedResponse } from "@/types";

const PAGE = 30;
const POLL_MS = 15_000;

/** محادثاتي، الأحدث أوّلًا، وتتجدّد كل ربع دقيقة. null ريثما تصل. */
export function useConversations(enabled: boolean) {
  const [items, setItems] = useState<Conversation[] | null>(null);
  const [total, setTotal] = useState(0);
  const first = useRef(true);

  const load = useCallback(async (offset = 0) => {
    try {
      const { data } = await api.get<PaginatedResponse<Conversation>>("/chat/conversations/", { params: { offset, limit: PAGE } });
      setTotal(data.count);
      setItems((old) => [...data.results, ...(old ?? []).filter((c) => !data.results.some((n) => n.id === c.id))]
        .sort((a, b) => b.updated_at.localeCompare(a.updated_at)));
    } catch (err) {
      setItems((old) => old ?? []);
      if (first.current || offset) toast.error(getErrorMessage(err));
    } finally {
      first.current = false;
    }
  }, []);

  useEffect(() => {
    if (!enabled) return;
    void load();
    const timer = setInterval(() => void load(), POLL_MS);
    return () => clearInterval(timer);
  }, [enabled, load]);

  const seen = items?.length ?? 0;
  return { items, hasMore: seen < total, more: () => load(seen) };
}
