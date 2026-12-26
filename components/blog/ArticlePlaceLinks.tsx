import { CityCard } from "@/components/cards/CityCard";
import { Grid, Section } from "@/components/layout/PageShell";
import { COUNTRY_SLUG, MARKET_NAMES, type MarketCode } from "@/lib/markets";
import { citySlug } from "@/lib/seo";

const API = process.env.NEXT_PUBLIC_API_URL || "https://api.maskani.homes/api/v1";
const TAKE = 6;

interface City { id: number; name_ar: string; name_en: string; image?: string | null; properties_count?: number }

async function getCities(market: string): Promise<City[]> {
  try {
    const res = await fetch(`${API}/cities/?country=${market.toUpperCase()}&limit=1000`, { next: { revalidate: 3600 } });
    return res.ok ? (await res.json()).results ?? [] : [];
  } catch {
    return [];
  }
}

/**
 * مدن سوق المقال بأشكالها، وما فيه عقارات أوّلاً. المدوّنة تجلب من البحث أضعاف
 * ما تجلبه صفحات العقارات، وهذا طريق القارئ إليها.
 */
export default async function ArticlePlaceLinks({ market }: { market: MarketCode }) {
  const cities = (await getCities(market)).filter((c) => c.image).sort((a, b) => (b.properties_count ?? 0) - (a.properties_count ?? 0)).slice(0, TAKE);
  if (cities.length < TAKE) return null;
  return (
    <Section title={`عقارات ${MARKET_NAMES[market]} حسب المدينة`} href={`/properties/country/${COUNTRY_SLUG[market]}`} linkLabel="كل المدن">
      <Grid cols={6}>{cities.map((c) => <CityCard key={c.id} city={c} href={`/properties/city/${citySlug(c.name_en)}`} />)}</Grid>
    </Section>
  );
}
