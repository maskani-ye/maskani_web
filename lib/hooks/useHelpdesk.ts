"use client";

import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import type { Envelope, HdBtn, HdMessage } from "@/components/helpdesk/HelpdeskChat";
import { useHelpdeskSocket } from "@/hooks/useHelpdeskSocket";
import { api, getErrorMessage } from "@/lib/api";
import { endpoints as ep } from "@/lib/endpoints";

interface Session { id: string; status: string }

/**
 * محادثة الزائر مع مركز المساعدة: جلسة واحدة تُستأنف، بأزرار المساعد الآليّ أو
 * برسالة تصل الفريق مباشرة. الإرسال عبر REST دائمًا، والمقبس لردود الفريق الحيّة.
 */
export function useHelpdesk(enabled: boolean) {
  const [session, setSession] = useState<Session | null>(null);
  const [messages, setMessages] = useState<HdMessage[]>([]);
  const [busy, setBusy] = useState(false);

  const open = useCallback(async (): Promise<Session | null> => {
    try {
      const { data } = await api.post<{ session: Session; messages: HdMessage[] }>(ep.helpdeskStart, {});
      setSession(data.session);
      setMessages(data.messages ?? []);
      return data.session;
    } catch (err) {
      toast.error(getErrorMessage(err));
      return null;
    }
  }, []);

  // جلسة واحدة عند فتح الصفحة، ولا تُنشأ أخرى تلقائيًا بعد إنهائها.
  useEffect(() => { if (enabled) void open(); }, [enabled, open]);

  useHelpdeskSocket({
    sessionId: session?.id ?? null,
    enabled: !!session,
    onMessage: (m) => {
      const message = m as unknown as HdMessage;
      setMessages((prev) => (prev.some((x) => x.id === message.id && x.id > 0) ? prev : [...prev, message]));
      setBusy(false);
    },
  });

  /** يرسل حدثًا ويعيد هل وصل. */
  const send = async (event: Record<string, unknown>, said?: string): Promise<boolean> => {
    if (busy) return false;
    setBusy(true);
    try {
      const at = session ?? (await open());
      if (!at) return false;
      const { data } = await api.post<{ messages: Envelope[] }>(ep.helpdeskEvent(at.id), event);
      const replies = data.messages ?? [];
      const failed = replies.find((e) => e.type === "error");
      if (failed) { toast.error(failed.body || "تعذّر الإرسال، أعد المحاولة."); return false; }
      setMessages((prev) => [
        ...prev,
        ...(said ? [{ id: -Date.now(), sender: "user", payload: { type: "user_text", body: said } }] : []),
        ...replies.map((e) => ({ id: e.seq ?? -Date.now(), sender: "bot", payload: e })),
      ]);
      return true;
    } catch (err) {
      toast.error(getErrorMessage(err));
      return false;
    } finally {
      setBusy(false);
    }
  };

  return {
    messages,
    busy,
    /** كتب الزائر من قبل أو ردّ عليه الفريق */
    talking: messages.some((m) => m.sender !== "bot"),
    write: (body: string) => send({ type: "contact", body }, body),
    say: (body: string) => send({ type: "message", body }, body),
    press: (b: HdBtn, itemId?: string) => send({ type: "button_click", button_id: b.id, item_id: itemId }, b.label),
    confirm: (yes: boolean) => send({ type: yes ? "confirm" : "cancel" }, yes ? "نعم، تابع" : "لا"),
    restart: () => send({ type: "restart" }),
  };
}
