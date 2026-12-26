"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { PhotoPanel } from "@/components/cards/PhotoPanel";
import { HelpdeskMessageRow, TypingDots } from "@/components/helpdesk/HelpdeskChat";
import { PageShell, Panel, Section } from "@/components/layout/PageShell";
import { buttonClass } from "@/components/ui/buttonClass";
import { FIELD } from "@/components/ui/field";
import { useAuth } from "@/context/AuthContext";
import { useAuthGate } from "@/context/AuthGate";
import { api, getErrorMessage } from "@/lib/api";
import * as AppIcons from "@/lib/core/themes/app_icons";
import { endpoints as ep } from "@/lib/endpoints";
import { HELP_QUESTIONS } from "@/lib/helpQuestions";
import { useHelpdesk } from "@/lib/hooks/useHelpdesk";
import { cn } from "@/lib/utils";

const plain = (s: string) => s.replace(/[ً-ْـ]/g, "").replace(/[أإآ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي");

export function HelpCenter({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const { requireAuth } = useAuthGate();
  const desk = useHelpdesk(!!user);
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(0);
  const [text, setText] = useState("");
  const [sent, setSent] = useState(false);
  const [chat, setChat] = useState(false);
  const waiting = useRef<(() => void) | null>(null);

  const wanted = plain(query.trim());
  const found = HELP_QUESTIONS.map((x, i) => ({ ...x, i })).filter((x) => plain(x.q + x.a).includes(wanted));

  // من سجّل دخوله ليرسل يُرسَل ما كتبه، ولا يُطلب منه الضغط ثانية.
  useEffect(() => { if (user && waiting.current) { waiting.current(); waiting.current = null; } }, [user]);
  const signedIn = (then: () => void) => { if (user) then(); else { waiting.current = then; requireAuth(undefined, () => { waiting.current = null; }); } };

  const write = async () => {
    const body = text.trim();
    if (!body || !(await desk.write(body))) return;
    setText("");
    setSent(true);
  };

  return (
    <PageShell
      title="كيف نساعدك؟"
      actions={
        <label className="flex min-h-16 w-full max-w-help items-center gap-3 rounded-pill bg-surface px-6 shadow-e3">
          <AppIcons.magnifer aria-hidden className="h-6 w-6 shrink-0 text-primary" />
          <input type="search" aria-label="ابحث في الأسئلة" placeholder="ابحث في الأسئلة" value={query} onChange={(e) => { setQuery(e.target.value); setOpen(-1); }}
            className="min-h-15 w-full border-0 bg-transparent p-0 focus:ring-0 text-title font-normal text-textPrimary outline-none placeholder:text-textHint" />
        </label>
      }
    >
      <div className="grid gap-5 xl:grid-cols-read">
        <Panel className="flex min-h-help min-w-0 flex-col gap-1 p-3 md:p-3">
          {found.map((x) => {
            const on = open === x.i;
            return (
              <div key={x.i} className={cn("flex flex-1 flex-col justify-center rounded-panel transition-colors duration-200", on && "bg-background")}>
                <h2>
                  <button type="button" aria-expanded={on} aria-controls={`q${x.i}`} onClick={() => setOpen(on ? -1 : x.i)} className="flex min-h-17 w-full items-center gap-3 px-4.5 py-3.5 text-start text-textPrimary">
                    <span className="flex-1 text-title">{x.q}</span>
                    <AppIcons.altArrowDown aria-hidden className={cn("h-5.5 w-5.5 shrink-0 text-primary transition-transform duration-200", on && "rotate-180")} />
                  </button>
                </h2>
                {on && <p id={`q${x.i}`} className="max-w-[42em] px-4.5 pb-4.5 text-body-lg text-textSecondary">{x.a}</p>}
              </div>
            );
          })}
          {!found.length && <NoMatch question={query.trim()} onAsk={signedIn} />}
        </Panel>

        <div id="write" className="flex min-w-0 scroll-mt-5 flex-col">
          <PhotoPanel photo="living" dark>
            <h2 className="text-h2">لم تجد جوابك؟</h2>
            {sent ? (
              <p role="status" className="mt-4 flex items-center gap-3 rounded-tile bg-onPrimary/10 p-5 text-label">
                <AppIcons.checkCircle weight="Bold" aria-hidden className="h-7 w-7 shrink-0 text-gold" />وصلت رسالتك، والرد في الإشعارات.
              </p>
            ) : (
              <form onSubmit={(e) => { e.preventDefault(); if (text.trim()) signedIn(() => { void write(); }); }}>
                <p className="mb-3.5 mt-1 text-body text-onDark">اكتب لنا، ويردّ عليك أحد من الفريق.</p>
                <textarea rows={4} aria-label="رسالتك" placeholder="اكتب رسالتك" value={text} onChange={(e) => setText(e.target.value)} className={cn(FIELD, "block resize-none py-3.5")} />
                <button type="submit" disabled={desk.busy} className={buttonClass({ variant: "gold", fullWidth: true, className: "mt-3" })}>إرسال</button>
              </form>
            )}
          </PhotoPanel>
        </div>
      </div>

      {(desk.talking || chat) && <Conversation desk={desk} />}
      {children}
      {!desk.talking && !chat && (
        <button type="button" onClick={() => signedIn(() => setChat(true))} className="inline-flex min-h-tap items-center gap-2 self-center text-body font-semibold text-primary hover:underline">
          <AppIcons.chatRoundDots aria-hidden className="h-5 w-5" />تابع عقاراتك وطلباتك مع المساعد الآلي
        </button>
      )}
    </PageShell>
  );
}

/** لا سؤال مطابق: يجيب المساعد فورًا، أو يُكتب للفريق. */
function NoMatch({ question, onAsk }: { question: string; onAsk: (then: () => void) => void }) {
  const [answer, setAnswer] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => { setAnswer(null); }, [question]);

  const ask = async () => {
    setBusy(true);
    try {
      const { data } = await api.post<{ answer: string }>(ep.aiHelpdeskAnswer, { question });
      setAnswer(data.answer || "لا جواب عندي لهذا. راسل الفريق وسنجيبك.");
    } catch (err) { setAnswer(getErrorMessage(err)); }
    finally { setBusy(false); }
  };

  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-1.5 px-3 py-10 text-center">
      <AppIcons.questionCircle aria-hidden className="h-11 w-11 text-primary" />
      <b className="text-h3 text-textPrimary">لا سؤال مطابق</b>
      {answer ? <p role="status" className="max-w-[36em] whitespace-pre-wrap rounded-panel bg-background p-5 text-start text-body text-textPrimary">{answer}</p> : <span className="text-label font-normal text-textSecondary">راسل الفريق وسنجيبك.</span>}
      {!answer && question.length > 2 && <button type="button" disabled={busy} onClick={() => onAsk(() => { void ask(); })} className={buttonClass({ variant: "soft", className: "mt-3" })}>{busy ? "يبحث عن جواب…" : "اسأل المساعد الذكي"}</button>}
    </div>
  );
}

function Conversation({ desk }: { desk: ReturnType<typeof useHelpdesk> }) {
  const [text, setText] = useState("");
  const list = useRef<HTMLDivElement>(null);
  const count = desk.messages.length;
  useEffect(() => { list.current?.scrollTo({ top: list.current.scrollHeight }); }, [count]);

  const say = async () => {
    const body = text.trim();
    if (body && (await desk.say(body))) setText("");
  };

  return (
    <Section id="chat" title="محادثتك مع مركز المساعدة">
      <Panel className="flex flex-col p-0 md:p-0">
        <div ref={list} className="flex max-h-hero flex-col gap-2.5 overflow-y-auto p-5">
          {desk.messages.map((m, i) => (
            <HelpdeskMessageRow key={`${m.id}-${m.payload.seq ?? i}`} m={m} busy={desk.busy} isLatest={i === count - 1} onButton={desk.press} onConfirm={desk.confirm} />
          ))}
          {desk.busy && <TypingDots />}
        </div>
        <form onSubmit={(e) => { e.preventDefault(); void say(); }} className="flex items-center gap-2 border-t border-divider px-4 pb-4 pt-3">
          <button type="button" aria-label="ابدأ من جديد" onClick={() => { void desk.restart(); }} className="inline-flex h-13 w-13 shrink-0 items-center justify-center rounded-full bg-background text-primary hover:bg-primary-200"><AppIcons.refresh className="h-6 w-6" /></button>
          <input aria-label="رسالتك" placeholder="اكتب رسالة" value={text} onChange={(e) => setText(e.target.value)} className={cn(FIELD, "min-w-0 flex-1 rounded-pill")} />
          <button type="submit" aria-label="إرسال" disabled={desk.busy || !text.trim()} className="inline-flex h-13 w-13 shrink-0 items-center justify-center rounded-full bg-gold text-onGold hover:bg-goldLight disabled:opacity-50"><AppIcons.plain2 weight="Bold" className="h-6 w-6" /></button>
        </form>
      </Panel>
    </Section>
  );
}
