import { daysTo } from "@/components/cards/shell";
import { CURRENCY_SYMBOLS, formatNumber, formatPriceShort } from "@/lib/utils";

/** الأرقام الثلاثة تحت صورة الطلب: ما يدفعه، وأين، وكم بقي. */
export function requestFacts(r: { budget_max: string | null; budget_min?: string | null; currency: string; city_name: string; expires_at?: string | null; is_active: boolean }, budgetLabel: string) {
  const budget = Number(r.budget_max) || Number(r.budget_min);
  return [
    budget ? { value: budget >= 1_000_000 ? formatPriceShort(budget) : formatNumber(budget), label: `${budgetLabel}، ${CURRENCY_SYMBOLS[r.currency] ?? r.currency}` } : { value: "مفتوح", label: `${budgetLabel}، قابل للتفاوض` },
    { value: r.city_name, label: "المدينة" },
    { value: r.is_active ? daysTo(r.expires_at) ?? "انتهى" : "مغلق", label: "المتبقي" },
  ];
}
