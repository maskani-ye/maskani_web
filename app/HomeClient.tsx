"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "@/components/nav/MarketLink";
import { useCity } from "@/context/CityContext";
import { useCountry } from "@/context/CountryContext";
import { useAuthGate } from "@/context/AuthGate";
import { api } from "@/lib/api";
import { homeCities } from "@/lib/markets";
import { citySlug } from "@/lib/seo";
import { countText } from "@/lib/utils";
import type { Property, ServiceProvider } from "@/types";
import { HeroMap, type TypeOption } from "@/components/home/HeroMap";
import { OwnerCall } from "@/components/home/OwnerCall";
import { Grid, Section, Sheet } from "@/components/layout/PageShell";
import { CityCard } from "@/components/cards/CityCard";
import { PhotoHalf } from "@/components/cards/PhotoCta";
import { AddTile } from "@/components/cards/AddTile";
import { PropertyCard, PropertyCardSkeleton } from "@/components/properties/PropertyCard";
import { ServiceCard } from "@/components/services/ServiceCard";
import * as AppIcons from "@/lib/core/themes/app_icons";

type Noun = [string, string, string, string];
const PROPERTIES: Noun = ["عقار واحد", "عقاران", "عقارات", "عقارًا"];

/** أبواب التصفّح. الأرض قطعةٌ على الخريطة. */
const KINDS = [
  { slug: "apartment", label: "شقق", photo: "apt", noun: PROPERTIES },
  { slug: "house", label: "بيوت", photo: "house", noun: PROPERTIES },
  { slug: "land", label: "أراضٍ", photo: "plot", noun: ["أرض واحدة", "أرضان", "أراضٍ", "أرضًا"] as Noun },
  { slug: "warehouse", label: "مستودعات", photo: "store", noun: ["مستودع واحد", "مستودعان", "مستودعات", "مستودعًا"] as Noun },
];

const ROW = 4;
/** دبابيس صدر الرئيسية */
const ON_MAP = 6;
type Page<T> = { count: number; results: T[] };

/** امتداد بلاطة «أضف عقارك» حتى آخر الصفّ، فلا تبقى خانة فارغة بجانبها. */
const REST = ["sm:col-span-2 xl:col-span-4", "xl:col-span-3", "sm:col-span-2 xl:col-span-2", "xl:col-span-1"];

/**
 * رئيسية السوق.
 *
 * `serverMarket` و`serverTotal` يصيّرهما الخادم فيرى الزاحف سوقاً حقيقياً وعدداً،
 * ثم تحلّ محلّهما المدينة المختارة بعد تحميل السياق.
 */
export default function HomeClient({ serverMarket, serverTotal, marketCode, children }: {
  serverMarket: string;
  serverTotal: number;
  marketCode: string;
  /** مقالات السوق، تُصيَّر على الخادم */
  children?: ReactNode;
}) {
  const { cityId, cityName, cities, loading: cityLoading } = useCity();
  const { country } = useCountry();
  const { requireAuth } = useAuthGate();
  const [latest, setLatest] = useState<Property[] | null>(null);
  const [inCity, setInCity] = useState(true);
  const [total, setTotal] = useState(serverTotal);
  const [onMap, setOnMap] = useState<Property[]>([]);
  const [types, setTypes] = useState<TypeOption[]>([]);
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [provider, setProvider] = useState<ServiceProvider | null>(null);
  const [saved, setSaved] = useState<Record<number, boolean>>({});

  const market = country?.name_ar || serverMarket;
  const where = cityName || market;

  useEffect(() => {
    api.get<TypeOption[]>("/properties/property-types/").then((r) => setTypes(r.data)).catch(() => {});
  }, []);

  /**
   * الأحدث في المدينة. وإن قلّ عن صفٍّ كامل عُرض أحدث السوق كلّه: من يفتح مدينة
   * بعقار واحد يرى سوقاً لا رفّاً فارغاً، والعنوان يقول أيّهما يُعرض.
   */
  useEffect(() => {
    if (cityLoading) return;
    let live = true;
    const fetchLatest = (params: Record<string, string>) =>
      api.get<Page<Property>>("/properties/", { params: { ...params, limit: ON_MAP, offset: 0 } }).then((r) => r.data);
    (async () => {
      try {
        const city = cityId ? await fetchLatest({ city: cityId }) : null;
        const page = city && city.results.length >= ROW ? city : await fetchLatest({ country: marketCode });
        if (!live) return;
        setOnMap(city?.results ?? []);
        setTotal(city ? city.count : page.count);
        setInCity(page === city);
        setLatest(page.results.slice(0, ROW));
      } catch { if (live) setLatest([]); }
    })();
    api.get<Page<ServiceProvider>>("/services/", { params: { ...(cityId ? { city: cityId } : { country: marketCode }), limit: 1, offset: 0 } })
      .then((r) => { if (live) setProvider(r.data.results[0] ?? null); })
      .catch(() => { if (live) setProvider(null); });
    return () => { live = false; };
  }, [cityId, marketCode, cityLoading]);

  useEffect(() => {
    if (cityLoading || !types.length) return;
    let live = true;
    const scope: Record<string, string> = cityId ? { city: cityId } : { country: marketCode };
    Promise.all(KINDS.map(async (k) => {
      const id = types.find((t) => t.slug === k.slug)?.id;
      if (!id) return [k.slug, 0] as const;
      const { data } = await api.get<Page<Property>>("/properties/", { params: { ...scope, property_type: id, limit: 1, offset: 0 } });
      return [k.slug, data.count] as const;
    })).then((rows) => { if (live) setCounts(Object.fromEntries(rows)); }).catch(() => {});
    return () => { live = false; };
  }, [types, cityId, marketCode, cityLoading]);

  const toggleSaved = (id: number, e: React.MouseEvent) => {
    e.preventDefault();
    if (!requireAuth()) return;
    const before = saved[id] ?? latest?.find((p) => p.id === id)?.is_favorited ?? false;
    setSaved((s) => ({ ...s, [id]: !before }));
    api.post(`/social/favorites/${id}/toggle/`).catch(() => setSaved((s) => ({ ...s, [id]: before })));
  };

  const typeHref = (slug: string) => {
    const id = types.find((t) => t.slug === slug)?.id;
    const params = new URLSearchParams();
    if (id) params.set("property_type", String(id));
    if (cityId) params.set("city", cityId);
    return `/properties${params.size ? `?${params}` : ""}`;
  };

  const shown = homeCities(cities.filter((c) => c.image), marketCode);

  return (
    <>
      <HeroMap where={where} country={marketCode} total={total} types={types} listings={onMap} />
      <Sheet className="-mt-7">
        <nav aria-label="أنواع العقارات" className="grid grid-cols-2 gap-3 sm:gap-5 xl:grid-cols-4">
          {KINDS.map((k) => (
            <Link key={k.slug} href={typeHref(k.slug)}
              className="group flex flex-col gap-2.5 rounded-2xl border border-divider bg-surface p-3 transition-shadow hover:shadow-float sm:flex-row sm:items-center sm:gap-4 md:rounded-3xl">
              <img src={`/photos/${k.photo}.webp`} alt="" className="h-27.5 w-full shrink-0 rounded-tile object-cover sm:h-23 sm:w-23" />
              <span className="min-w-0 flex-1 px-1.5 pb-1 sm:p-0">
                <span className="block text-h3 text-textPrimary">{k.label}</span>
                <span className="block min-h-6 text-body text-textSecondary">
                  {counts[k.slug] === undefined ? "" : counts[k.slug] ? countText(counts[k.slug], k.noun) : "لا شيء بعد"}
                </span>
              </span>
              <AppIcons.altArrowLeft className="me-2 hidden h-4.5 w-4.5 shrink-0 text-textHint transition-transform group-hover:-translate-x-1 sm:block" />
            </Link>
          ))}
        </nav>

        <Section title={inCity ? "وصل حديثًا" : `وصل حديثًا في ${market}`} href="/properties" linkLabel="كل العقارات">
          <Grid cols={4}>
            {latest === null
              ? Array.from({ length: ROW }).map((_, i) => <PropertyCardSkeleton key={i} />)
              : latest.map((p) => <PropertyCard key={p.id} property={p} favorited={saved[p.id] ?? p.is_favorited} onToggleFavorite={toggleSaved} />)}
            {latest && latest.length < ROW && (
              <AddTile className={REST[latest.length]} title={`عندك عقار في ${where}؟`} text="ضعه هنا فيراه كل من يبحث." cta="أضف عقارك" href="/properties/create" />
            )}
          </Grid>
        </Section>

        {shown.length > 1 && (
          <Section title={`مدن ${market}`} href="/location" linkLabel="كل المدن">
            <Grid cols={6}>
              {shown.map((c) => <CityCard key={c.id} city={c} href={c.name_en ? `/properties/city/${citySlug(c.name_en)}` : `/properties?city=${c.id}`} />)}
            </Grid>
          </Section>
        )}

        <div className="grid gap-5 pt-6 md:grid-cols-2 md:pt-9">
          {provider
            ? <ServiceCard provider={provider} />
            : <PhotoHalf photo="site" title="تبني أو ترمّم؟" text={`اكتب ما تحتاجه، ويصلك عرض من أهل الصنعة في ${where}.`} cta="اطلب خدمة" href="/jobs/create" />}
          <OwnerCall />
        </div>

        {children}
      </Sheet>
    </>
  );
}
