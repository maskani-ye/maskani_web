import Image from "next/image";
import Link from "next/link";
import { Panel, Section, Shell } from "@/components/layout/PageShell";
import { MARKET_SHAPES } from "@/lib/map/markets";
import { isMarket, MARKETS } from "@/lib/markets";
import { CURRENCY_SYMBOLS, NUMERIC_LOCALE, countText } from "@/lib/utils";

/**
 * ما تحت الخريطة، مُصيَّر على الخادم: ما تقدّمه المنصّة، ووسيط الأسعار في
 * عاصمة كل سوق محسوباً من المعروض عندنا.
 *
 * الوسيط لا المتوسّط، والمدينة التي لا تكفي عيّنتها تُحذف ولا يُكتب لها رقم.
 */

const API = process.env.NEXT_PUBLIC_API_URL || "https://api.maskani.homes/api/v1";

const PILLARS = [
  ["العقارات", "شقق وأراضٍ وبيوت ومحلات للبيع والإيجار، على الخريطة، ومعها أسعار الحي والمدينة لتقارن قبل أن تتواصل."],
  ["الخدمات", "مقاولون وفنيون ومكاتب هندسية في مدينتك، بأعمالهم السابقة وتقييم من تعامل معهم."],
  ["طلبات العقارات", "اكتب ما تريده وميزانيتك ومدينتك، ويصلك من عنده عقار يطابق طلبك."],
  ["طلبات الخدمات", "اطلب صيانة أو نقلًا أو تصميمًا، وقارن بين عروض من يقدّم الخدمة في مدينتك."],
];

interface Block { count: number; median_usd: number; median_per_sqm_usd?: number; sample_per_sqm?: number }
interface Stats {
  enough: boolean; count: number;
  display_currency: string; usd_to_display: number;
  sale?: Block; rent?: Block;
}
interface Country { code: string; name_ar: string; cities?: { id: number; name_ar: string }[] }
interface Row { code: string; country: string; city: string; stats: Stats }

async function getJson<T>(url: string): Promise<T | null> {
  try {
    const r = await fetch(url, { next: { revalidate: 3600 } });
    return r.ok ? ((await r.json()) as T) : null;
  } catch {
    return null;
  }
}

async function getRows(): Promise<Row[]> {
  const raw = await getJson<Country[] | { results: Country[] }>(`${API}/cities/countries/`);
  const countries = Array.isArray(raw) ? raw : raw?.results || [];
  const rows = await Promise.all(countries.map(async (c) => {
    const capital = c.cities?.[0];
    if (!capital) return null;
    const stats = await getJson<Stats>(`${API}/properties/stats/?city=${capital.id}`);
    return stats?.enough ? { code: c.code.toLowerCase(), country: c.name_ar, city: capital.name_ar, stats } : null;
  }));
  return rows.filter((r): r is Row => r !== null);
}

/** سعر المتر بأرقامه، وسعر العقار إلى أقرب ألف. */
function money(usd: number, s: Stats): string {
  const v = usd * (s.usd_to_display || 1);
  const rounded = v >= 10_000 ? Math.round(v / 1000) * 1000 : Math.round(v);
  return `${rounded.toLocaleString(NUMERIC_LOCALE)} ${CURRENCY_SYMBOLS[s.display_currency] || s.display_currency}`;
}

function lines({ sale, rent, ...s }: Stats): [string, string][] {
  const all = { sale, rent, ...s };
  const out: [string, string][] = [];
  if (sale?.count) out.push(["سعر العقار للبيع", money(sale.median_usd, all)]);
  if (sale?.median_per_sqm_usd && (sale.sample_per_sqm ?? 0) >= 10) out.push(["سعر المتر للبيع", money(sale.median_per_sqm_usd, all)]);
  if (rent?.count) out.push(["الإيجار", money(rent.median_usd, all)]);
  return out;
}

export default async function MarketFigures() {
  const rows = await getRows();
  const credits = MARKETS.map((m) => MARKET_SHAPES[m].photo).filter((p) => p.credit).map((p) => `${p.caption.ar}: ${p.credit}`);

  return (
    <div dir="rtl" className="bg-background py-12 md:py-16">
      <Shell className="flex flex-col gap-12">
        <Section title="ما الذي تجده في مسكني؟">
          <div className="grid gap-3 sm:grid-cols-2 md:gap-5 xl:grid-cols-4">
            {PILLARS.map(([title, text]) => (
              <Panel key={title} as="div">
                <h3 className="text-title text-textPrimary">{title}</h3>
                <p className="mt-2 text-body text-textSecondary">{text}</p>
              </Panel>
            ))}
          </div>
        </Section>

        {rows.length > 0 && (
          <Section title="الأسعار في عواصم الأسواق">
            <p className="-mt-2 mb-5 max-w-globe text-body text-textSecondary">
              محسوبة من العقارات المعروضة على مسكني بالوسيط لا المتوسط، فلا يرفعها عقار واحد بسعر استثنائي. تتحدّث كل ساعة.
            </p>
            <div className="grid gap-3 md:grid-cols-2 md:gap-5 xl:grid-cols-3">
              {rows.map((r) => (
                <Panel key={r.code}>
                  <h3 className="flex items-center gap-3 text-h3 text-textPrimary">
                    {isMarket(r.code) && <Image src={`/photos/market-${r.code}.webp`} alt="" width={96} height={96} className="h-12 w-12 shrink-0 rounded-xl object-cover" />}
                    <Link href={`/${r.code}`} className="hover:text-primary">{r.city}، {r.country}</Link>
                  </h3>
                  <dl className="mt-4">
                    {lines(r.stats).map(([label, value]) => (
                      <div key={label} className="flex justify-between gap-3 border-t border-divider py-2.5 text-body">
                        <dt className="text-textSecondary">{label}</dt>
                        <dd className="font-bold text-textPrimary">{value}</dd>
                      </div>
                    ))}
                  </dl>
                  <p className="mt-2 text-caption text-textHint">من {countText(r.stats.count, ["عقار واحد", "عقارين", "عقارات", "عقارًا"])}</p>
                </Panel>
              ))}
            </div>
          </Section>
        )}

        <footer className="flex flex-wrap items-center gap-x-5 gap-y-1 border-t border-divider pt-4 text-caption text-textSecondary">
          {[["المدونة", "/blog"], ["عن مسكني", "/about"], ["تواصل معنا", "/contact"], ["شروط الاستخدام", "/terms"], ["سياسة الخصوصية", "/privacy"]].map(([label, to]) => (
            <Link key={to} href={to} className="inline-flex min-h-11 items-center hover:text-primary">{label}</Link>
          ))}
          {credits.length > 0 && <span dir="auto" className="md:ms-auto">{`الصور من ويكيميديا كومنز. ${credits.join("، ")}`}</span>}
        </footer>
      </Shell>
    </div>
  );
}
