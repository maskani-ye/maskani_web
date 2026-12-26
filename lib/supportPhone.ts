import { fetchRetry } from "@/lib/fetchRetry";

const API = process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") || "https://api.maskani.homes/api/v1";

/**
 * رقم التواصل العامّ كما ضُبط من لوحة الإدارة (`SiteConfig.general_phone`).
 *
 * ⚠️ لا نكتب رقماً أو بريداً في الشيفرة: بيانات تواصل مختلقة أسوأ من غيابها —
 * تُفقد الثقة وتُفشل مراجعة الناشرين. حين يُضبط الرقم من اللوحة يظهر تلقائياً.
 */
export async function getSupportPhone(): Promise<string> {
  try {
    const res = await fetchRetry(`${API}/settings/app-config/`, { next: { revalidate: 3600 } });
    return res?.ok ? ((await res.json()).general_phone || "").trim() : "";
  } catch {
    return "";
  }
}

export const whatsappLink = (phone: string, text = "") =>
  `https://wa.me/${phone.replace(/\D/g, "")}${text ? `?text=${encodeURIComponent(text)}` : ""}`;
