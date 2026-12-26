"use client";

/**
 * اختيار المدينة: السوق بارزاً ملء الشاشة، والمدن في لوحة فوقه.
 *
 * النقر على المدينة في القائمة أو على شكلها في الخريطة يرفعها، والزرّ يعيد
 * الزائر إلى الصفحة التي جاء منها (`?next=`) بمدينته الجديدة. السوق من
 * `?market=` حين يأتي من بوّابة الأسواق، وإلا فمن اختياره المحفوظ.
 */

import { useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Logo } from "@/components/brand/Logo";
import { ReliefMap, type ReliefView } from "@/components/map/ReliefMap";
import { FIELD } from "@/components/ui/field";
import { Button } from "@/components/ui/Button";
import { Skeleton } from "@/components/ui/Skeleton";
import { useCity } from "@/context/CityContext";
import { useCountry } from "@/context/CountryContext";
import { api } from "@/lib/api";
import * as AppIcons from "@/lib/core/themes/app_icons";
import { getRelief, type Relief } from "@/lib/map/relief";
import { countryCities, isMarket, marketPath, splitMarket } from "@/lib/markets";
import { cn, countText } from "@/lib/utils";

type CityRow = ReturnType<typeof useCity>["cities"][number];

const PAGE = 100;

/** الأسماء الظاهرة حول المدينة في كل عرض: يمين اللوحة محجوب بالقائمة على الشاشات الواسعة. */
const VIEWS: ReliefView[] = [
  { id: "s", z: 0.56, box: [-185, 185, -160, 150] },
  { id: "m", z: 0.8, box: [-330, 330, -160, 150] },
  { id: "l", z: 1, box: [-280, 260, -385, 400] },
  { id: "xl", z: 1, box: [-484, 460, -385, 400] },
];

/** مسار داخليّ فقط: `//host` و`https://host` يخرجان بالزائر من الموقع. */
function safeNext(raw: string | null): string | null {
  return raw?.startsWith("/") && !raw.startsWith("//") ? raw : null;
}

export default function LocationClient() {
  const router = useRouter();
  const params = useSearchParams();
  const { countries, country, setCountry } = useCountry();
  const { cities: firstPage, cityId, setCity, loading } = useCity();
  const [more, setMore] = useState<CityRow[]>([]);
  const [picked, setPicked] = useState<number | null>(null);
  const [query, setQuery] = useState("");
  const [map, setMap] = useState<{ market: string; data: Relief } | null>(null);
  const list = useRef<HTMLDivElement>(null);

  const next = safeNext(params.get("next"));
  const wanted = (params.get("market") ?? splitMarket(next ?? "/").market ?? "").toLowerCase();
  const code = country?.code.toLowerCase() ?? "";
  const ready = !loading && isMarket(code) && (!wanted || wanted === code || !isMarket(wanted));

  useEffect(() => {
    const hit = countries.find((c) => c.code.toLowerCase() === wanted);
    if (hit && hit.code !== country?.code) setCountry(hit);
  }, [countries, wanted, country?.code, setCountry]);

  // السعودية فوق المئة مدينة، وهي حدّ الصفحة في الـAPI.
  useEffect(() => {
    setMore([]);
    setPicked(null);
    if (firstPage.length < PAGE || !country) return;
    let alive = true;
    api.get<{ results?: CityRow[] }>("/cities/", { params: { limit: PAGE, offset: PAGE, country: country.code } })
      .then((r) => { if (alive) setMore(r.data.results ?? []); })
      .catch(() => { /* تبقى المئة الأولى */ });
    return () => { alive = false; };
  }, [firstPage, country]);

  useEffect(() => {
    if (!isMarket(code)) return;
    let alive = true;
    getRelief(code).then((data) => { if (alive) setMap({ market: code, data }); });
    return () => { alive = false; };
  }, [code]);

  const cities = useMemo(() => countryCities([...firstPage, ...more], code), [firstPage, more, code]);
  const needle = useDeferredValue(query).trim();
  const shown = needle ? cities.filter((c) => c.name_ar.includes(needle)) : cities;
  const active = cities.find((c) => c.id === (picked ?? Number(cityId))) ?? cities[0];
  // مدينتان في السعودية بلا حدود مرسومة: تبقى الخريطة على أوّل مدينة.
  const onMap = active && map?.data.cities[active.id] ? active : cities.find((c) => map?.data.cities[c.id]);

  const pick = (id: number) => {
    setPicked(id);
    const box = list.current, row = box?.querySelector<HTMLElement>(`[data-city="${id}"]`);
    if (box && row && box.scrollHeight > box.clientHeight + 4) box.scrollTo({ top: row.offsetTop - box.offsetTop - 222, behavior: "smooth" });
  };

  const done = () => {
    if (!active) return;
    setCity(String(active.id), active.name_ar);
    router.replace(next && next !== "/" ? next : marketPath(code));
  };

  return (
    <div className="location">
      {ready && map?.market === code && onMap && (
        <ReliefMap market={code} map={map.data} cityId={onMap.id} name={onMap.name_ar} note={countListings(onMap.properties_count)} fit={1} views={VIEWS} onPick={pick} />
      )}
      <div className="pointer-events-none relative mx-auto h-full w-full max-w-shell px-4 lg:px-10">
        <header className="flex h-header items-center justify-between">
          <Link href="/" aria-label="مسكني" className="pointer-events-auto inline-flex min-h-13 items-center rounded-full bg-surface px-5 shadow-float"><Logo size="pill" /></Link>
          <Link href="/" className="pointer-events-auto inline-flex min-h-12 items-center gap-2 rounded-full bg-surface px-4.5 text-body font-semibold text-textPrimary shadow-float">
            <AppIcons.map className="h-5 w-5" />غيّر السوق
          </Link>
        </header>

        <section aria-labelledby="location-title" className="location-panel pointer-events-auto rounded-3xl bg-surface px-3 pb-3 pt-5 shadow-panel md:px-4 md:pb-4 md:pt-6">
          <h1 id="location-title" className="px-2 text-h1 text-textPrimary">اختر مدينتك في {country?.name_ar ?? "سوقك"}</h1>
          <label className={cn(FIELD, "mb-2.5 mt-3.5 flex items-center gap-2.5 bg-background")}>
            <AppIcons.magnifer className="h-5.5 w-5.5 shrink-0" />
            <input
              type="search" aria-label="ابحث عن مدينة" value={query} onChange={(e) => setQuery(e.target.value)}
              placeholder={ready ? `ابحث في ${countText(cities.length, ["مدينة واحدة", "مدينتين", "مدن", "مدينة"])}` : "ابحث عن مدينة"}
              className="min-w-0 flex-1 border-0 bg-transparent p-0 text-body text-textPrimary placeholder:text-textHint focus:ring-0"
            />
          </label>

          <div ref={list} className="location-list">
            {!ready && Array.from({ length: 7 }, (_, i) => <Skeleton key={i} className="h-18 shrink-0 rounded-panel" />)}
            {ready && shown.map((c) => {
              const on = c.id === active?.id;
              return (
                <button
                  key={c.id} type="button" data-city={c.id} aria-pressed={on} onClick={() => pick(c.id)}
                  className={cn("flex w-full shrink-0 items-center gap-2.5 rounded-panel p-1.5 pe-2 text-start transition-colors duration-200 md:gap-4 md:pe-4.5", on ? "bg-primary text-surface" : "text-textPrimary hover:bg-background")}
                >
                  <span className="h-13 w-15 shrink-0 overflow-hidden rounded-xl bg-sea md:h-15 md:w-18">
                    {c.image && <Image src={c.image} alt="" width={144} height={120} className="h-full w-full object-cover" />}
                  </span>
                  <b className="min-w-0 flex-1 truncate text-label font-bold md:text-title">{c.name_ar}</b>
                  <span className="shrink-0 text-caption font-semibold">{countListings(c.properties_count)}</span>
                </button>
              );
            })}
            {ready && shown.length === 0 && <p className="col-span-full px-2 py-7 text-body text-textSecondary">لا توجد مدينة بهذا الاسم في {country?.name_ar}.</p>}
          </div>

          <Button variant="gold" fullWidth disabled={!ready || !active} onClick={done} className="mt-3.5">
            <span>اعرض عقارات {active?.name_ar ?? "مدينتك"}</span>
            <AppIcons.arrowLeft className="h-5 w-5" />
          </Button>
        </section>
      </div>
    </div>
  );
}

function countListings(n?: number): string | undefined {
  return n ? countText(n, ["عقار واحد", "عقاران", "عقارات", "عقارًا"]) : undefined;
}
