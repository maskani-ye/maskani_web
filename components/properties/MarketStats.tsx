import type { ReactNode } from "react";
import { cn, formatPrice, formatNumber, CURRENCY_LABELS } from "@/lib/utils";
import { Panel, PanelTitle, Section } from "@/components/layout/PageShell";
import { fetchRetry } from "@/lib/fetchRetry";

// ─── MarketStats ────────────────────────────────────────────────────────────
// ⚠️ **هذا القسم هو ما يجعل صفحة الحيّ صفحتَنا لا نسخةً عن غيرنا.**
// قائمةُ إعلاناتٍ مصدرها موقعٌ آخر لا تضيف شيئاً للقارئ ولا للمفهرس — ورُفض
// الموقع في أدسنس بوصف «محتوى غير ذي قيمة» (٢٠٢٦-٠٩-١٠) لهذا السبب بعينه.
// أمّا وسيط سعر المتر في هذا الحيّ، وموضعه من مدينته، وتوزيع الأسعار فيه،
// فمعلومةٌ لا توجد في أيّ إعلانٍ منفرد: تُشتقّ من المخزون كلّه، وهي عندنا.
//
// ⚠️ **ولا يُعرَض رقمٌ لا نثق به**: الخادم يردّ `enough:false` أو `null` لأيّ
// شريحةٍ عيّنتها أقلّ من ثلاثة، فنُخفيها. صفحةٌ صامتة أصدق من رقمٍ مخترَع.

export interface MarketStatsData {
  enough: boolean;
  count: number;
  scope: "neighborhood" | "city";
  display_currency: string;
  usd_to_display: number | null;
  sale: Block | null;
  rent: Block | null;
  types: {
    name: string; count: number;
    median_sale_usd: number | null;
    median_rent_usd: number | null;
    median_per_sqm_usd: number | null;
  }[];
  /** ترتيب أحياء المدينة بسعر المتر — لصفحة المدينة وحدها. */
  neighborhood_table?: {
    name: string; slug: string; count: number;
    median_usd: number; median_per_sqm_usd: number | null;
  }[];
  /** `from`/`to` بعملة العرض ومستديرة — `*_usd` احتياطٌ لخادمٍ أقدم. */
  price_buckets: { from?: number; to?: number; from_usd: number; to_usd: number; count: number }[];
  vs_city?: { city_median_per_sqm_usd: number; diff_pct: number; city_sample: number };
}

interface Block {
  count: number;
  median_usd: number;
  min_usd: number;
  max_usd: number;
  p25_usd: number;
  p75_usd: number;
  median_per_sqm_usd: number | null;
  sample_per_sqm: number;
}

export async function getMarketStats(
  scope: "neighborhood" | "city",
  id: number,
): Promise<MarketStatsData | null> {
  const API = process.env.NEXT_PUBLIC_API_URL || "https://api.maskani.homes/api/v1";
  try {
    const res = await fetchRetry(`${API}/properties/stats/?${scope}=${id}`, {
      next: { revalidate: 3600 },
    });
    if (!res || !res.ok) return null;
    const data: MarketStatsData = await res.json();
    return data.enough ? data : null;
  } catch {
    return null;
  }
}

/** تمييز العدد بالعربية: ٣–١٠ جمعٌ مجرور، و١١ فأكثر مفردٌ منصوب.
 *  الأقسام لا تُعرض دون ثلاثة (`MIN_SAMPLE` في الخادم)، فلا حاجة لمفردٍ ومثنّى —
 *  وكان النصّ «من 2 عقاراً» لعيّنةٍ دون الحدّ، وهي نفسها ما أُغلق في الخادم. */
function count(n: number, plural: string, accusative: string): string {
  const k = n % 100;
  return `${formatNumber(n)} ${k >= 3 && k <= 10 ? plural : accusative}`;
}

function Stat({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <Panel as="div" className="md:p-6">
      <p className="text-caption text-textSecondary">{label}</p>
      <p className="mt-1 text-h2 text-textPrimary">{value}</p>
      {hint && <p className="mt-1 text-caption text-textHint">{hint}</p>}
    </Panel>
  );
}

const NONE = <span aria-label="بيانات غير كافية" className="text-textHint">–</span>;

function Table({ title, head, rows, note }: { title: string; head: string[]; rows: { key: string; cells: ReactNode[] }[]; note?: string }) {
  return (
    <Panel className="min-w-0">
      <PanelTitle>{title}</PanelTitle>
      <div className="mt-4 overflow-x-auto">
        <table className="w-full text-body">
          <thead><tr>{head.map((h) => <th key={h} className="whitespace-nowrap py-2.5 pe-4 text-start text-caption font-medium text-textHint">{h}</th>)}</tr></thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.key} className="border-t border-divider">
                {r.cells.map((c, i) => <td key={i} className={i ? "whitespace-nowrap py-3.5 pe-4 text-textSecondary" : "py-3.5 pe-4 font-semibold text-textPrimary"}>{c}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {note && <p className="mt-3 text-caption text-textHint">{note}</p>}
    </Panel>
  );
}

export function MarketStats({
  data,
  placeName,
  cityName,
}: {
  data: MarketStatsData;
  placeName: string;
  cityName?: string;
}) {
  const cur = data.display_currency;
  const k = data.usd_to_display ?? 1;
  const money = (usd: number) => formatPrice(Math.round(usd * k), cur);
  const sale = data.sale;
  const rent = data.rent;
  const maxBucket = Math.max(1, ...data.price_buckets.map((b) => b.count));

  const stats = [
    sale?.median_per_sqm_usd != null && { label: "سعر المتر للبيع", value: money(sale.median_per_sqm_usd), hint: `من ${count(sale.sample_per_sqm, "عقارات", "عقارًا")}` },
    sale && { label: "سعر العقار للبيع", value: money(sale.median_usd), hint: `أغلبها بين ${money(sale.p25_usd)} و${money(sale.p75_usd)}` },
    rent?.median_usd != null && { label: "الإيجار", value: money(rent.median_usd), hint: `من ${count(rent.count, "عروض", "عرضًا")}` },
    data.vs_city && cityName && { label: `مقارنة بـ${cityName}`, value: `${data.vs_city.diff_pct > 0 ? "أغلى" : "أرخص"} ${formatNumber(Math.abs(data.vs_city.diff_pct))}%`, hint: `سعر المتر في المدينة ${money(data.vs_city.city_median_per_sqm_usd)}` },
  ].filter((x): x is { label: string; value: string; hint: string } => !!x);
  const priced = data.types.filter((t) => t.median_sale_usd != null || t.median_rent_usd != null || t.median_per_sqm_usd != null).length;
  const hoods = data.neighborhood_table ?? [];
  const wide = data.price_buckets.length > 0 && priced > 1;

  return (
    <Section title={`أسعار ${placeName}`}>
      <p className="-mt-2 mb-5 max-w-globe text-body text-textSecondary">
        محسوبة من {count(data.count, "عقارات معروضة", "عقارًا معروضًا")} على مسكني، بالوسيط لا المتوسط، فلا يرفعها عقار واحد بسعر استثنائي. القيم بـ{CURRENCY_LABELS[cur] ?? cur}.
      </p>
      <div className="flex flex-col gap-5">
        <div className={cn("grid gap-3 md:gap-5", stats.length === 4 ? "sm:grid-cols-2 xl:grid-cols-4" : stats.length === 3 ? "md:grid-cols-3" : stats.length === 2 && "sm:grid-cols-2")}>
          {stats.map((x) => <Stat key={x.label} {...x} />)}
        </div>
        <div className={cn("grid gap-5", wide && "xl:grid-cols-2")}>
          {data.price_buckets.length > 0 && (
            <Panel className="flex min-w-0 flex-col">
              <PanelTitle>كم عقارًا في كل سعر؟</PanelTitle>
              <ul className="mt-5 flex flex-1 flex-col justify-between gap-4">
                {data.price_buckets.map((b, i) => (
                  <li key={i}>
                    <span className="mb-1.5 flex justify-between gap-3 text-body text-textPrimary">
                      <span>{b.from != null && b.to != null ? `${formatPrice(b.from, cur)} إلى ${formatPrice(b.to, cur)}` : `${money(b.from_usd)} إلى ${money(b.to_usd)}`}</span>
                      <b>{formatNumber(b.count)}</b>
                    </span>
                    <progress className="bar" max={maxBucket} value={b.count} />
                  </li>
                ))}
              </ul>
            </Panel>
          )}
          {priced > 1 && (
            <Table
              title="السعر حسب نوع العقار" head={["النوع", "المعروض", "البيع", "الإيجار", "سعر المتر"]}
              note="الشرطة: المعروض أقل من أن يُحسب منه سعر."
              rows={data.types.filter((t) => t.median_sale_usd != null || t.median_rent_usd != null || t.median_per_sqm_usd != null).map((t) => ({ key: t.name, cells: [t.name, formatNumber(t.count), ...[t.median_sale_usd, t.median_rent_usd, t.median_per_sqm_usd].map((v) => (v != null ? money(v) : NONE))] }))}
            />
          )}
        </div>
        {hoods.length >= 2 && (
          <Table
            title={`أحياء ${placeName} بسعر المتر`} head={["الحي", "سعر المتر", "سعر العقار", "المعروض"]}
            note="لا ندرج حيًّا معروضه أقل من ثلاثة عقارات، فالعيّنة الأصغر لا يوثق بوسيطها."
            rows={hoods.map((h) => ({ key: h.slug, cells: [
              <a key="a" href={`/properties/neighborhood/${encodeURIComponent(h.slug)}`} className="hover:text-primary">{h.name}</a>,
              h.median_per_sqm_usd != null ? money(h.median_per_sqm_usd) : NONE, money(h.median_usd), formatNumber(h.count)] }))}
          />
        )}
      </div>
    </Section>
  );
}
