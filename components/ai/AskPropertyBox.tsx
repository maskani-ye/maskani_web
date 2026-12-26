"use client";

import { useState } from "react";
import { api, getErrorMessage } from "@/lib/api";
import { endpoints as ep } from "@/lib/endpoints";
import { Button } from "@/components/ui/Button";
import { FIELD } from "@/components/ui/field";
import { Panel, PanelTitle } from "@/components/layout/PageShell";
import { toast } from "sonner";

const SUGGESTED = ["كم عدد الغرف؟", "هل السعر قابل للتفاوض؟", "ما المرافق القريبة؟", "هل هو مفروش؟"];

/** «اسأل عن هذا العقار»: جواب آليّ من بيانات العقار، ويُقال إنه آليّ. */
export function AskPropertyBox({ propertyId }: { propertyId: number }) {
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [loading, setLoading] = useState(false);

  const ask = async (q: string) => {
    if (q.trim().length < 3) { toast.error("اكتب سؤالك"); return; }
    setQuestion(q);
    setLoading(true);
    setAnswer("");
    try {
      const { data } = await api.post<{ answer: string }>(ep.aiAskProperty, { property_id: propertyId, question: q.trim() });
      setAnswer(data.answer || "لا جواب في بيانات العقار. اسأل صاحبه.");
    } catch (err) { toast.error(getErrorMessage(err)); } finally { setLoading(false); }
  };

  return (
    <Panel className="flex flex-col">
      <PanelTitle note="جواب آليّ من بيانات العقار. للتأكد راسل صاحبه.">اسأل عن هذا العقار</PanelTitle>
      {answer ? (
        <p className="mt-5 whitespace-pre-wrap rounded-card bg-primary-100 p-4.5 text-body-lg text-textPrimary">{answer}</p>
      ) : (
        <div className="mt-5 flex flex-wrap gap-2">
          {SUGGESTED.map((s) => (
            <button key={s} type="button" disabled={loading} onClick={() => ask(s)} className="min-h-11 rounded-full bg-background px-4 text-caption font-semibold text-textPrimary transition-colors hover:bg-primary-200 disabled:opacity-60">{s}</button>
          ))}
        </div>
      )}
      <form onSubmit={(e) => { e.preventDefault(); ask(question); }} className="mt-auto flex gap-2.5 pt-5">
        <input value={question} onChange={(e) => setQuestion(e.target.value)} aria-label="سؤالك عن العقار" placeholder="اكتب سؤالك" className={FIELD} />
        <Button type="submit" variant="soft" loading={loading}>اسأل</Button>
      </form>
    </Panel>
  );
}
