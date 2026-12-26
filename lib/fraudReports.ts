import { fraudTypeLabels } from "@/lib/utils";
import type { FraudReport, FraudType } from "@/types";

/**
 * اسم المُبلَّغ عنه ورقمه يظهران ناقصين: يعرفه من تعامل معه، ولا يُشهَّر به عند
 * غيره. والبحث برقمه الكامل يقع على الخادم.
 */
export const initialsOf = (name: string) => name.trim().split(/\s+/).slice(0, 2).map((w) => `${w.charAt(0)}.`).join(" ");
export function maskPhone(phone: string): string {
  const digits = phone.replace(/\D/g, "").replace(/^967/, "");
  if (digits.length < 6) return "";
  return `${digits.slice(0, 2)}X XXX X${digits.slice(-2)}`;
}

export const fraudLabel = (t: FraudType) => fraudTypeLabels[t] ?? fraudTypeLabels.other;

/** نسبة من يصدّقون البلاغ، أو `null` قبل أول صوت. */
export function credibility(r: Pick<FraudReport, "votes_credible" | "votes_not_credible">) {
  const votes = r.votes_credible + r.votes_not_credible;
  return { votes, percent: votes ? Math.round((r.votes_credible / votes) * 100) : null };
}

/** تفاصيل البلاغ خطوات: كل سطر أو جملة خطوة. وما طال أو قصر عن ذلك يبقى نصًّا. */
export function stepsOf(details: string): string[] {
  const lines = details.split(/\n+/).map((s) => s.trim()).filter(Boolean);
  const steps = lines.length > 1 ? lines : (details.match(/[^.؟!]+[.؟!]*/g) ?? []).map((s) => s.trim()).filter((s) => s.length > 2);
  return steps.length >= 2 && steps.length <= 6 ? steps : [];
}
