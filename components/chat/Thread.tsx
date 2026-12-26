"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Bubble, TypingDots } from "@/components/chat/Bubble";
import { aboutOf } from "@/components/chat/ConversationList";
import { MessageAttachments } from "@/components/chat/MessageAttachments";
import { QuickReplies } from "@/components/chat/QuickReplies";
import { VoiceRecorder } from "@/components/chat/VoiceRecorder";
import Link from "@/components/nav/MarketLink";
import { Avatar } from "@/components/ui/Avatar";
import { buttonClass } from "@/components/ui/buttonClass";
import { useAuth } from "@/context/AuthContext";
import { api, getErrorMessage } from "@/lib/api";
import { trackVisitEvent } from "@/lib/track";
import * as AppIcons from "@/lib/core/themes/app_icons";
import { useThread } from "@/lib/hooks/useThread";
import { clockTime, cn, dayName } from "@/lib/utils";
import type { Conversation, Message, Property } from "@/types";

const ROUND = "inline-flex shrink-0 items-center justify-center rounded-full bg-background text-primary transition-colors hover:bg-primary-200";
const GAP_MS = 3 * 3_600_000;

/** ما يُكتب فوق الرسالة: يومها، أو ساعتها بعد انقطاع طويل. */
function stamp(m: Message, before?: Message): string | null {
  if (!before || dayName(before.created_at) !== dayName(m.created_at)) return dayName(m.created_at);
  return new Date(m.created_at).getTime() - new Date(before.created_at).getTime() > GAP_MS ? clockTime(m.created_at) : null;
}

/** محادثة مفتوحة: صاحبها وعقارها فوق، والرسائل، وما يُكتب فيها. */
export function Thread({ id, conversation: c, onMissing, className }: { id: number; conversation?: Conversation | null; onMissing: () => void; className?: string }) {
  const { user } = useAuth();
  const t = useThread(id, onMissing);
  const [text, setText] = useState("");
  const [recording, setRecording] = useState(false);
  const [phone, setPhone] = useState("");
  const box = useRef<HTMLDivElement>(null);
  const file = useRef<HTMLInputElement>(null);
  const card = useRef<HTMLElement>(null);
  const other = c?.other_participant;
  const home = c?.property_details;
  const owner = !!home && home.user === user?.id;

  // جديد الرسائل ينزل بالقائمة إلى آخرها، وتحميل الأقدم يُبقي ما كان أمام العين.
  const last = t.messages[t.messages.length - 1]?.id;
  const oldest = t.messages[0]?.id;
  const height = useRef(0);
  const inner = useRef<HTMLDivElement>(null);
  const atEnd = useRef(true);
  useLayoutEffect(() => { if (box.current) box.current.scrollTop = box.current.scrollHeight; }, [last, t.otherTyping]);
  // صورة تصل متأخّرة أو خطّ يتبدّل لا يدفعان آخر رسالة خارج النظر.
  useEffect(() => {
    if (!box.current || !inner.current) return;
    const watch = new ResizeObserver(() => { if (atEnd.current && box.current) box.current.scrollTop = box.current.scrollHeight; });
    watch.observe(inner.current);
    watch.observe(box.current);
    return () => watch.disconnect();
  }, []);
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    if (height.current && el.scrollTop < 200) el.scrollTop += el.scrollHeight - height.current;
    height.current = el.scrollHeight;
  }, [oldest]);
  // على الجوّال تُفتح المحادثة على الرسائل لا على عنوان الصفحة.
  useEffect(() => { if (!t.loading && window.innerWidth < 861) card.current?.scrollIntoView({ block: "center" }); }, [t.loading]);

  const send = async () => { const was = text; setText(""); if (!(await t.send(was)) && was.trim()) setText(was); };
  const call = async () => {
    if (!home) return;
    try {
      const { data } = await api.get<Property>(`/properties/${home.id}/`);
      if (data.contact_phone) setPhone(data.contact_phone);
      else toast.info("لم يضع المعلن رقمًا، راسله من هنا.");
    } catch (err) { toast.error(getErrorMessage(err)); }
  };
  const lastMine = [...t.messages].reverse().find((m) => m.id > 0);

  return (
    <section ref={card} aria-label="المحادثة" className={cn("flex min-w-0 flex-col overflow-hidden rounded-2xl border border-divider bg-surface md:rounded-3xl", className)}>
      <header className="flex items-center gap-3.5 border-b border-divider px-5 py-4">
        <Link href={other ? `/users/${other.id}` : "#"} className="flex min-w-0 flex-1 items-center gap-3.5">
          <Avatar src={other?.avatar} name={other?.full_name} className="h-12 w-12" />
          <span className="min-w-0">
            <b className="block truncate text-title text-textPrimary">{other?.full_name ?? (c === null ? "محادثة" : " ")}</b>
            <span className="block truncate text-caption text-textSecondary">{t.otherTyping ? "يكتب الآن…" : c ? aboutOf(c) : " "}</span>
          </span>
        </Link>
        {home && !owner && <button type="button" onClick={call} aria-label="اتصال" className={cn(ROUND, "h-11 w-11")}><AppIcons.phone className="h-5.5 w-5.5" /></button>}
        {other && <Link href={home ? `/reports/create?property=${home.id}` : `/users/${other.id}`} aria-label="إبلاغ" className={cn(ROUND, "h-11 w-11")}><AppIcons.flag2 className="h-5.5 w-5.5" /></Link>}
      </header>
      {phone && home && (
        <div className="flex items-center justify-between gap-3 bg-primary-100 px-5 py-2.5 text-body text-primary">
          <span>رقم المعلن <b dir="ltr">{phone}</b></span>
          <a href={`tel:${phone}`} onClick={() => trackVisitEvent("call_click", { targetType: "property", targetId: home.id })} className={buttonClass({ size: "sm", className: "min-h-tap" })}>اتصل</a>
        </div>
      )}

      <div ref={box} onScroll={(e) => { const b = e.currentTarget; atEnd.current = b.scrollHeight - b.scrollTop - b.clientHeight < 80; }} className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
        <div ref={inner} aria-live="polite" className="flex min-h-full flex-col gap-2.5 p-5">
        {t.hasOlder && <button type="button" onClick={t.older} className={buttonClass({ variant: "ghost", size: "sm", className: "min-h-tap self-center" })}>رسائل أقدم</button>}
        {t.loading && [0, 1, 2].map((i) => <span key={i} aria-hidden className={cn("h-12 w-3/5 shrink-0 animate-pulse rounded-panel bg-background", i % 2 ? "self-end" : "self-start")} />)}
        {!t.loading && !t.messages.length && <p className="m-auto max-w-xs text-center text-body text-textSecondary">{home ? "اسأل عمّا تريد معرفته، ثم اتفقا على موعد المعاينة." : "اكتب أول رسالة."}</p>}
        {t.messages.map((m, i) => {
          const mine = m.sender === user?.id;
          const over = stamp(m, t.messages[i - 1]);
          return (
            <div key={m.id} title={clockTime(m.created_at)} className="flex shrink-0 flex-col gap-2.5">
              {over && <p className="text-center text-caption text-textSecondary">{over}</p>}
              {m.is_deleted ? <Bubble mine={mine} className="opacity-60">حُذفت هذه الرسالة</Bubble> : (
                <>
                  {!!m.attachments?.length && <MessageAttachments attachments={m.attachments} mine={mine} />}
                  {m.body && <Bubble mine={mine} className="whitespace-pre-wrap break-words">{m.body}</Bubble>}
                </>
              )}
              {mine && m === lastMine && <p className="-mt-1 self-start text-caption text-textSecondary">{m.is_read ? "قُرئت" : "وصلت"}</p>}
            </div>
          );
        })}
        {t.otherTyping && <TypingDots />}
        </div>
      </div>

      <div className="border-t border-divider px-4 pb-4 pt-3">
        {!recording && !t.loading && <QuickReplies role={home ? (owner ? "owner" : "seeker") : null} messages={t.messages} userId={user?.id} onSend={(x) => void t.send(x)} onDraft={setText} />}
        <form onSubmit={(e) => { e.preventDefault(); void send(); }} className="flex items-end gap-2">
          <input ref={file} type="file" accept="image/*,video/*,application/pdf" hidden onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) void t.sendFile(f); }} />
          {!recording && <button type="button" onClick={() => file.current?.click()} aria-label="أرفق صورة أو ملفًّا" className={cn(ROUND, "h-13 w-13")}><AppIcons.galleryAdd className="h-6 w-6" /></button>}
          <div className={cn("flex min-w-0 flex-1 items-center", !recording && "min-h-13 rounded-tab border border-divider bg-surface px-4 focus-within:border-primary")}>
            {!recording && (
              <textarea
                rows={1} value={text} maxLength={2000} placeholder="اكتب رسالة" aria-label="رسالتك"
                onChange={(e) => { setText(e.target.value); t.typing(); }} onBlur={t.stopTyping}
                onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); void send(); } }}
                className="max-h-33 min-w-0 flex-1 resize-none border-0 bg-transparent px-0 py-2.5 text-body text-textPrimary outline-none [field-sizing:content] placeholder:text-textHint focus:ring-0"
              />
            )}
            <VoiceRecorder onSend={t.sendVoice} onRecordingChange={setRecording} />
          </div>
          {!recording && <button type="submit" disabled={t.sending} aria-label="إرسال" className="inline-flex h-13 w-13 shrink-0 items-center justify-center rounded-full bg-gold text-onGold transition-colors hover:bg-goldLight disabled:opacity-60"><AppIcons.plain2 weight="Bold" className="h-6 w-6" /></button>}
        </form>
      </div>
    </section>
  );
}
