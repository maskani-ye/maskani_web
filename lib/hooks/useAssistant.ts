"use client";
// محادثة «مساعد مسكني»: تُحفظ في الخادم، والمتصفّح يحمل معرّفها فقط. وقد يمنع
// المتصفّح التخزين، فكل وصول إليه داخل try وغيابه يعني محادثة جديدة.
import { useCallback, useEffect, useState } from "react";
import type { PropertyCardData } from "@/components/properties/PropertyCard";
import type { ServiceCardData } from "@/components/services/ServiceCard";
import { useCountry } from "@/context/CountryContext";
import { api, getErrorMessage, getErrorStatus } from "@/lib/api";
import { endpoints as ep } from "@/lib/endpoints";

const KEY = "mk_assistant_cid";
const readId = () => { try { return localStorage.getItem(KEY); } catch { return null; } };
const writeId = (id: string | null) => { try { if (id) localStorage.setItem(KEY, id); else localStorage.removeItem(KEY); } catch { /* تبقى ما دامت الصفحة مفتوحة */ } };

export type Query = Record<string, string | number> | null | undefined;
export type Home = PropertyCardData & { latitude?: string | number | null; longitude?: string | number | null };
export interface Turn {
  role: "user" | "assistant";
  content: string;
  properties?: Home[];
  services?: ServiceCardData[];
  property_query?: Query;
  service_query?: Query;
  /** سوق النتائج: قد يخالف سوق الزائر إن سمّى مدينة في بلد آخر */
  market?: string;
}
interface Answer extends Omit<Turn, "role" | "content"> { conversation_id: string; reply: string; suggestions: string[] }

export function useAssistant() {
  const { code: country } = useCountry();
  const [turns, setTurns] = useState<Turn[] | null>(null);
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [id, setId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const saved = readId();
    if (!saved) return setTurns([]);
    api.get<{ conversation_id: string; messages: Turn[] }>(ep.aiAssistantHistory(saved))
      .then(({ data }) => { setId(data.conversation_id); setTurns(data.messages ?? []); })
      .catch(() => { writeId(null); setTurns([]); });
  }, []);

  const ask = useCallback(async (raw: string) => {
    const message = raw.trim();
    if (message.length < 2 || busy) return;
    const add = (t: Turn) => setTurns((old) => [...(old ?? []), t]);
    add({ role: "user", content: message });
    setSuggestions([]);
    setBusy(true);
    try {
      const { data } = await api.post<Answer>(ep.aiAssistant, { message, conversation_id: id, country, platform: "web" });
      setId(data.conversation_id);
      writeId(data.conversation_id);
      add({ ...data, role: "assistant", content: data.reply });
      setSuggestions(data.suggestions ?? []);
    } catch (err) {
      const status = getErrorStatus(err);
      // حُذفت المحادثة أو لم تعد لهذا الزائر: السؤال التالي يبدأ جديدة.
      if (status === 404) { writeId(null); setId(null); }
      add({ role: "assistant", content: status === 429 ? "أسئلة كثيرة في دقيقة واحدة. انتظر قليلًا ثم أعد السؤال." : getErrorMessage(err) });
    } finally {
      setBusy(false);
    }
  }, [busy, id, country]);

  const reset = () => { writeId(null); setId(null); setTurns([]); setSuggestions([]); };
  return { turns, suggestions, busy, ask, reset };
}
