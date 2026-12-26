"use client";

import { useEffect, useState } from "react";
import { api, getErrorMessage } from "@/lib/api";
import { formatRelativeTime } from "@/lib/utils";
import { useAuth } from "@/context/AuthContext";
import { useAuthGate } from "@/context/AuthGate";
import { Button } from "@/components/ui/Button";
import { FIELD } from "@/components/ui/field";
import { Panel, PanelTitle } from "@/components/layout/PageShell";
import { Avatar } from "@/components/ui/Avatar";
import { toast } from "sonner";

const STARTERS = ["هل ما زال متاحًا؟", "متى أستطيع معاينته؟", "ما أقرب معلم إليه؟"];

interface Comment { id: number; user?: number | null; user_name: string; user_avatar: string | null; text: string; created_at: string }

/** تعليقات العقار: تعليق عام، وردّ خاص يفتح محادثة مع كاتبه. */
export function Comments({ propertyId, onReply }: { propertyId: string; onReply: (userId: number) => Promise<void> }) {
  const { user } = useAuth();
  const { requireAuth } = useAuthGate();
  const [list, setList] = useState<Comment[]>([]);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api.get(`/social/properties/${propertyId}/comments/`).then((r) => setList(r.data.results || r.data)).catch(() => {});
  }, [propertyId]);

  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!requireAuth() || !text.trim()) return;
    setBusy(true);
    try {
      const { data } = await api.post(`/social/properties/${propertyId}/comments/add/`, { text });
      setList((l) => [...l, data]);
      setText("");
    } catch (err) { toast.error(getErrorMessage(err)); } finally { setBusy(false); }
  };

  return (
    <Panel className="flex flex-col">
      <PanelTitle note={list.length ? undefined : "اسأل صاحب العقار أمام الجميع."}>التعليقات{list.length ? ` (${list.length})` : ""}</PanelTitle>
      {list.length > 0 && (
        <ul className="mt-5 flex max-h-95 flex-col gap-4.5 overflow-y-auto">
          {list.map((c) => (
            <li key={c.id} className="flex gap-3">
              <Avatar src={c.user_avatar} name={c.user_name} className="h-11 w-11 text-label" />
              <div className="min-w-0 flex-1">
                <p className="text-body font-semibold text-textPrimary">{c.user_name} <span className="text-caption font-normal text-textHint">{formatRelativeTime(c.created_at)}</span></p>
                <p className="text-body text-textSecondary">{c.text}</p>
                {c.user != null && c.user !== user?.id && (
                  <button type="button" onClick={() => onReply(c.user as number)} className="min-h-8 text-caption font-semibold text-primary hover:underline">ردّ خاص</button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
      {!list.length && (
        <div className="mt-5 flex flex-wrap gap-2">
          {STARTERS.map((s) => <button key={s} type="button" onClick={() => setText(s)} className="min-h-11 rounded-full bg-background px-4 text-caption font-semibold text-textPrimary transition-colors hover:bg-primary-200">{s}</button>)}
        </div>
      )}
      <form onSubmit={add} className="mt-auto flex gap-2.5 pt-5">
        <input value={text} onChange={(e) => setText(e.target.value)} aria-label="تعليقك" placeholder="اكتب تعليقك" className={FIELD} />
        <Button type="submit" variant="soft" loading={busy}>انشر</Button>
      </form>
    </Panel>
  );
}
