"use client";
// رسائل محادثة واحدة: المقبس اللحظيّ أوّلًا، وREST حين ينقطع، والإدراج المتفائل
// قبل ردّ الخادم. الشاشة تعرض ما يعيده هذا الملفّ ولا تعرف طريق وصوله.
import { useCallback, useEffect, useRef, useState } from "react";
import axios from "axios";
import { toast } from "sonner";
import { useAuth } from "@/context/AuthContext";
import { useChatSocket, type ChatAction } from "@/hooks/useChatSocket";
import { api, getErrorMessage } from "@/lib/api";
import { detectAttachmentType, normalizeAttachment, readImageDimensions, uploadAttachment, uploadToSocketAttachment } from "@/lib/chatAttachments";
import type { Attachment, AttachmentType, Message, PaginatedResponse } from "@/types";

const PAGE = 50;
// الاستطلاع سقوط آمن فقط حين لا يكون المقبس متّصلًا.
const FALLBACK_POLL_MS = 8000;
const TYPING_IDLE_MS = 3000;

/** رسالة من المقبس: `sender_id` و`reply_to` قد يصلان بأشكال مختلفة. */
function normalizeSocketMessage(
  data: Record<string, unknown>,
  conversationId: number,
): Message {
  const rawSender = data.sender_id ?? data.sender;
  const senderId =
    typeof rawSender === "object" && rawSender !== null
      ? Number((rawSender as { id?: number }).id ?? 0)
      : Number(rawSender ?? 0);

  const rawReply = data.reply_to ?? data.reply;
  const replyTo =
    typeof rawReply === "object" && rawReply !== null
      ? Number((rawReply as { id?: number }).id ?? 0)
      : rawReply != null
        ? Number(rawReply)
        : null;

  const rawAttachments = Array.isArray(data.attachments) ? (data.attachments as unknown[]) : [];
  const attachments: Attachment[] = rawAttachments
    .filter((a): a is Record<string, unknown> => typeof a === "object" && a !== null)
    .map(normalizeAttachment);

  return {
    id: Number(data.id),
    conversation: Number(data.conversation ?? conversationId),
    sender: senderId,
    body: String(data.body ?? ""),
    is_read: Boolean(data.is_read ?? false),
    created_at: String(data.created_at ?? new Date().toISOString()),
    reply_to: replyTo,
    is_edited: Boolean(data.is_edited ?? false),
    is_deleted: Boolean(data.is_deleted ?? false),
    attachments,
  };
}

export function useThread(conversationId: number, onMissing: () => void) {
  const { user } = useAuth();
  const [messages, setMessages] = useState<Message[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [otherTyping, setOtherTyping] = useState(false);
  // معاينات الصور المحليّة: تُحرَّر عند مغادرة الصفحة.
  const objectUrlsRef = useRef<string[]>([]);
  const typingTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const typingSentRef = useRef(false);
  const otherTypingTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const sendRef = useRef<((action: ChatAction, data?: Record<string, unknown>) => boolean) | null>(null);
  const missing = useRef(onMissing);
  missing.current = onMissing;
  const first = useRef(true);

  /** `offset` صفر يجلب الأحدث، وما فوقه يجلب ما قبلها. */
  const load = useCallback(async (offset = 0) => {
    try {
      const { data } = await api.get<PaginatedResponse<Message>>(`/chat/conversations/${conversationId}/messages/`, { params: { offset, limit: PAGE } });
      // الخادم يعيد الأحدث أوّلًا، والشاشة تقرأ من الأقدم.
      const page = [...data.results].reverse();
      setTotal(data.count);
      setMessages((prev) => {
        if (offset) return [...page.filter((m) => !prev.some((p) => p.id === m.id)), ...prev];
        const from = page[0]?.id ?? 0;
        const waiting = prev.filter((m) => m.id < 0 && !page.some((p) => p.body === m.body && p.sender === m.sender));
        return [...prev.filter((m) => m.id > 0 && m.id < from), ...page, ...waiting];
      });
    } catch (err) {
      if (axios.isAxiosError(err) && err.response?.status === 404) return missing.current();
      if (first.current || offset) toast.error(getErrorMessage(err));
    } finally {
      first.current = false;
      setLoading(false);
    }
  }, [conversationId]);

  const showOtherTyping = useCallback((type: string | undefined) => {
    setOtherTyping(true);
    if (otherTypingTimerRef.current) clearTimeout(otherTypingTimerRef.current);
    otherTypingTimerRef.current = setTimeout(() => setOtherTyping(false), type === "voice" ? 120_000 : 30_000);
  }, []);
  const hideOtherTyping = useCallback(() => {
    if (otherTypingTimerRef.current) clearTimeout(otherTypingTimerRef.current);
    setOtherTyping(false);
  }, []);

  const socket = useChatSocket({
    conversationId,
    userId: user?.id,
    enabled: !!user,
    onOpen: () => {
      // أعلِم الطرف الآخر أنّني قرأت كل رسائله (REST يعلّمها مقروءة خادمياً فقط).
      sendRef.current?.("read_all", {});
    },
    onReconnected: () => {
      sendRef.current?.("read_all", {});
      load();
    },
    onNewMessage: (data, isMe) => {
      const msg = normalizeSocketMessage(data, conversationId);
      setMessages((prev) => {
        // توفيق الرسالة المتفائلة (صدى رسالتي): استبدلها في مكانها.
        if (isMe) {
          const msgHasAtt = (msg.attachments?.length ?? 0) > 0;
          // نفصل رسائل المرفقات عن الرسائل النصية حتى لا يتصادم توفيق أحدهما بالآخر.
          const optIdx = prev.findIndex(
            (m) =>
              m.id < 0 &&
              m.sender === msg.sender &&
              m.body === msg.body &&
              ((m.attachments?.length ?? 0) > 0) === msgHasAtt,
          );
          if (optIdx >= 0) {
            const copy = [...prev];
            copy[optIdx] = msg;
            return copy;
          }
        }
        const idx = prev.findIndex((m) => m.id === msg.id);
        if (idx >= 0) {
          const copy = [...prev];
          copy[idx] = msg;
          return copy;
        }
        return [...prev, msg];
      });
      if (!isMe) {
        hideOtherTyping();
        // رسالة واردة: أعلِم المُرسِل بأنّها قُرئت.
        sendRef.current?.("read_message", { message_id: msg.id });
      }
    },
    onEdited: (data) => {
      const msg = normalizeSocketMessage(data, conversationId);
      setMessages((prev) => {
        const idx = prev.findIndex((m) => m.id === msg.id);
        if (idx < 0) return prev;
        const copy = [...prev];
        copy[idx] = msg;
        return copy;
      });
    },
    onDeleted: (messageId) => {
      setMessages((prev) =>
        prev.map((m) => (m.id === messageId ? { ...m, is_deleted: true, body: "" } : m)),
      );
    },
    onReadMessage: (messageId) => {
      setMessages((prev) => prev.map((m) => (m.id === messageId ? { ...m, is_read: true } : m)));
    },
    onReadAll: () => {
      setMessages((prev) =>
        prev.map((m) => (m.sender === user?.id && !m.is_read && !m.is_deleted ? { ...m, is_read: true } : m)),
      );
    },
    onTyping: (isTyping, type, isMe) => {
      if (isMe) return;
      if (isTyping) showOtherTyping(type);
      else hideOtherTyping();
    },
  });
  sendRef.current = socket.send;

  useEffect(() => { if (user) void load(); }, [user, load]);
  useEffect(() => {
    if (!user || socket.isConnected) return;
    const again = () => void load();
    const timer = setInterval(again, FALLBACK_POLL_MS);
    window.addEventListener("focus", again);
    return () => { clearInterval(timer); window.removeEventListener("focus", again); };
  }, [user, load, socket.isConnected]);

  useEffect(() => {
    const urls = objectUrlsRef.current;
    return () => {
      if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
      if (otherTypingTimerRef.current) clearTimeout(otherTypingTimerRef.current);
      urls.forEach((u) => URL.revokeObjectURL(u));
    };
  }, []);

  const stopTyping = useCallback(() => {
    if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
    if (!typingSentRef.current) return;
    typingSentRef.current = false;
    socket.send("typing", { is_typing: false });
  }, [socket]);

  /** يخبر الطرف الآخر أنّي أكتب، ويسكت بعد ثلاث ثوان من التوقّف. */
  const typing = useCallback(() => {
    if (!socket.isConnected) return;
    if (!typingSentRef.current) {
      typingSentRef.current = true;
      socket.send("typing", { is_typing: true, type: "text" });
    }
    if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
    typingTimerRef.current = setTimeout(stopTyping, TYPING_IDLE_MS);
  }, [socket, stopTyping]);

  /** يعيد true حين خرجت الرسالة، فيُفرَّغ الحقل. */
  const send = async (raw: string): Promise<boolean> => {
    const text = raw.trim();
    if (!text || sending) return false;
    stopTyping();
    if (socket.isConnected) {
      const waiting: Message = { id: -Date.now(), conversation: conversationId, sender: user?.id ?? 0, body: text, is_read: false, created_at: new Date().toISOString(), reply_to: null };
      setMessages((prev) => [...prev, waiting]);
      if (socket.send("send_message", { body: text })) return true;
      setMessages((prev) => prev.filter((m) => m.id !== waiting.id));
    }
    setSending(true);
    try {
      const { data } = await api.post<Message>(`/chat/conversations/${conversationId}/messages/`, { body: text });
      setMessages((prev) => (prev.some((m) => m.id === data.id) ? prev : [...prev, data]));
      return true;
    } catch (err) {
      toast.error(getErrorMessage(err));
      return false;
    } finally {
      setSending(false);
    }
  };

  const markAttachmentFailed = useCallback((optimisticId: number) => {
    setMessages((prev) =>
      prev.map((m) =>
        m.id === optimisticId && m.attachments?.length
          ? { ...m, attachments: m.attachments.map((a) => ({ ...a, status: "failed" as const })) }
          : m,
      ),
    );
  }, []);

  const sendAttachment = useCallback(
    async (file: File, type: AttachmentType, meta: { durationMs?: number; width?: number; height?: number } = {}) => {
      if (!socket.isConnected) {
        toast.error("الاتصال منقطع الآن، أعد المحاولة بعد لحظات");
        return;
      }
      const optimisticId = -Date.now();
      const localUrl = URL.createObjectURL(file);
      objectUrlsRef.current.push(localUrl);

      const optimistic: Message = {
        id: optimisticId,
        conversation: conversationId,
        sender: user?.id ?? 0,
        body: "",
        is_read: false,
        created_at: new Date().toISOString(),
        reply_to: null,
        is_edited: false,
        is_deleted: false,
        attachments: [
          {
            id: optimisticId,
            type,
            url: "",
            status: "uploading",
            local_url: localUrl,
            mime_type: file.type || null,
            size_bytes: file.size,
            duration_ms: meta.durationMs ?? null,
            width: meta.width ?? null,
            height: meta.height ?? null,
          },
        ],
      };
      setMessages((prev) => [...prev, optimistic]);

      try {
        const upload = await uploadAttachment(conversationId, file, type, meta);
        // حدّث المرفقة المتفائلة برابط الخادم (مع إبقاء المعاينة المحلية).
        setMessages((prev) =>
          prev.map((m) =>
            m.id === optimisticId && m.attachments?.length
              ? { ...m, attachments: [{ ...m.attachments[0], status: "ready" as const, url: upload.url }] }
              : m,
          ),
        );
        const ok = socket.send("send_message", { attachments: [uploadToSocketAttachment(upload)] });
        if (!ok) {
          markAttachmentFailed(optimisticId);
          toast.error("لم يُرسل المرفق، أعد المحاولة");
        }
      } catch (err) {
        markAttachmentFailed(optimisticId);
        toast.error(getErrorMessage(err));
      }
    },
    [socket, conversationId, user?.id, markAttachmentFailed],
  );

  const sendFile = async (file: File) => {
    const type = detectAttachmentType(file);
    const size = type === "image" ? await readImageDimensions(file) : null;
    await sendAttachment(file, type, size ?? {});
  };
  const sendVoice = useCallback((file: File, durationMs: number) => void sendAttachment(file, "audio", { durationMs }), [sendAttachment]);

  const seen = messages.filter((m) => m.id > 0).length;
  return { messages, loading, sending, otherTyping, hasOlder: seen < total, older: () => load(seen), send, sendFile, sendVoice, typing, stopTyping };
}
