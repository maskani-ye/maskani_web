"use client";

import { useState } from "react";
import { toast } from "sonner";
import { api, getErrorMessage } from "@/lib/api";
import * as AppIcons from "@/lib/core/themes/app_icons";
import { endpoints as ep } from "@/lib/endpoints";
import { cn } from "@/lib/utils";
import type { Message } from "@/types";

const CHIP = "inline-flex min-h-tap shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-panel border border-divider bg-surface px-4 text-caption font-semibold text-textPrimary transition-colors hover:bg-primary-100 disabled:opacity-60";
const ASK = ["ما العنوان بالتفصيل؟", "هل يمكن المعاينة غدًا؟", "هل السعر قابل للتفاوض؟"];
const ANSWER = ["نعم، ما زال متاحًا", "متى يناسبك أن تعاينه؟"];

/**
 * ردود بلمسة: أسئلة من يبحث، أو جواب صاحب العقار، وتُرسل فورًا. وما يقترحه
 * الذكاء من سياق الكلام يُكتب في الحقل ليراجعه صاحبه قبل الإرسال.
 */
export function QuickReplies({ role, messages, userId, onSend, onDraft }: { /** صلته بالعقار، أو null حين لا عقار */ role: "owner" | "seeker" | null; messages: Message[]; userId?: number; onSend: (t: string) => void; onDraft: (t: string) => void }) {
  const [ideas, setIdeas] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const said = messages.filter((m) => m.body && !m.is_deleted);

  const suggest = async () => {
    setBusy(true);
    try {
      const { data } = await api.post<{ suggestions: string[] }>(ep.aiChatSuggestions, { messages: said.slice(-8).map((m) => ({ role: m.sender === userId ? "me" : "them", body: m.body })), ...(role && { topic: "عقار" }) });
      if (data.suggestions?.length) setIdeas(data.suggestions);
      else toast.info("لم نجد ردًّا مناسبًا");
    } catch (err) { toast.error(getErrorMessage(err)); }
    finally { setBusy(false); }
  };

  const fixed = role === "owner" ? ANSWER : role ? ASK : [];
  if (!fixed.length && !said.length) return null;
  return (
    <div className="scrollbar-none mb-3 flex gap-2 overflow-x-auto">
      {ideas.length
        ? ideas.map((t) => <button key={t} type="button" className={CHIP} onClick={() => { onDraft(t); setIdeas([]); }}>{t}</button>)
        : fixed.map((t) => <button key={t} type="button" className={CHIP} onClick={() => onSend(t)}>{t}</button>)}
      {said.length > 0 && !ideas.length && (
        <button type="button" disabled={busy} onClick={suggest} className={cn(CHIP, "text-primary")}><AppIcons.stars aria-hidden className={cn("h-4.5 w-4.5", busy && "animate-spin")} />اقترح ردًّا</button>
      )}
    </div>
  );
}
