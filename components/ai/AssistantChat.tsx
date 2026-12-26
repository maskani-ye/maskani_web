"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Bubble, TypingDots } from "@/components/chat/Bubble";
import { PageShell } from "@/components/layout/PageShell";
import { LiveMap, useCityCenter, usePlaces } from "@/components/map";
import { STREET_ZOOM } from "@/components/map/constants";
import Link from "@/components/nav/MarketLink";
import { PriceLine, PropertyMedia, propertySpecs } from "@/components/properties/PropertyCard";
import { yearsOf, type ServiceCardData } from "@/components/services/ServiceCard";
import { useCity } from "@/context/CityContext";
import { useCountry } from "@/context/CountryContext";
import * as AppIcons from "@/lib/core/themes/app_icons";
import { useAssistant, type Home, type Query, type Turn } from "@/lib/hooks/useAssistant";
import { useList } from "@/lib/hooks/useList";
import { DEFAULT_MARKET, isMarket, marketPath } from "@/lib/markets";
import { titleAndPlace } from "@/lib/propertyTitle";
import { servicePhoto } from "@/lib/serviceIcons";
import { cn } from "@/lib/utils";

const ROW = "group flex min-h-24 items-center mid:max-h-41.5 mid:grow gap-3.5 rounded-panel bg-background p-2.5 text-start transition-colors hover:bg-primary-100";
const CHIP = "inline-flex min-h-tap items-center justify-center rounded-panel border border-divider bg-surface px-4 text-caption font-semibold text-textPrimary transition-colors hover:bg-primary-100 disabled:opacity-60";
const Arrow = () => <AppIcons.altArrowLeft aria-hidden className="h-4.5 w-4.5 shrink-0 text-textHint" />;
const Thumb = ({ children }: { children: ReactNode }) => <span className="relative h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-divider">{children}</span>;
const TRY = [
  { text: "شقة 4 غرف للإيجار", note: "بعدد الغرف والميزانية", photo: "living" },
  { text: "أرض على شارع معبّد", note: "بالمساحة والمكان", photo: "plot" },
  { text: "مقاول يبني لي بيتًا", note: "وكل خدمة يحتاجها بيتك", photo: "site" },
];

/** لماذا يناسبه: غرفه، ثم ميزانيته حين ذكرها. */
function fits(p: Home, q: Query): string {
  const max = Number(q?.max_price ?? q?.price_max) || 0;
  const price = Number(p.price) || 0;
  const first = propertySpecs(p)[0];
  if (max && price && price <= max) return `${first}، وضمن ميزانيتك`;
  return [first, titleAndPlace(p).place.split("، ")[0]].filter(Boolean).join("، ");
}

function HomeRow({ p, query }: { p: Home; query: Query }) {
  return (
    <Link href={`/properties/${p.id}`} className={ROW}>
      <Thumb><PropertyMedia mini property={p} sizes="80px" /></Thumb>
      <span className="min-w-0 flex-1">
        <PriceLine property={p} className="text-title" />
        <b className="line-clamp-1 text-caption font-semibold text-textPrimary">{titleAndPlace(p).title}</b>
        <span className="line-clamp-1 text-caption text-primary">{fits(p, query)}</span>
      </span>
      <Arrow />
    </Link>
  );
}

function ServiceRow({ s, wide }: { s: ServiceCardData; wide: boolean }) {
  const about = [s.user_name, s.experience_years ? yearsOf(s.experience_years) : "", s.cities_names?.slice(0, 2).join(" و")].filter(Boolean).join("، ");
  const photo = <img src={servicePhoto(s.category)} alt="" className="absolute inset-0 h-full w-full object-cover object-[50%_40%]" />;
  if (!wide) return <Link href={`/services/${s.id}`} className={ROW}><Thumb>{photo}</Thumb><span className="min-w-0 flex-1"><b className="line-clamp-1 text-label text-textPrimary">{s.title}</b><span className="line-clamp-1 text-caption text-textSecondary">{about}</span></span><Arrow /></Link>;
  return (
    <Link href={`/services/${s.id}`} className="group block overflow-hidden rounded-panel bg-background">
      <span className="relative block h-47.5 overflow-hidden">{photo}</span>
      <span className="block px-4.5 py-4"><b className="block text-title text-textPrimary">{s.title}</b><span className="text-caption text-textSecondary">{about}</span></span>
    </Link>
  );
}

/** جواب المساعد: جملته، ثم ما وجده. */
function Reply({ t, market, last }: { t: Turn; market: string; last: boolean }) {
  const homes = t.properties ?? [];
  const services = t.services ?? [];
  const where = isMarket(t.market) ? t.market! : market;
  const all = (section: "properties" | "services", q: Query) => {
    const qs = new URLSearchParams(Object.entries(q ?? {}).flatMap(([k, v]) => (v || v === 0 ? [[k, String(v)]] : []))).toString();
    return marketPath(where, section) + (qs ? `?${qs}` : "");
  };
  const every = homes.length > 2 ? all("properties", t.property_query) : services.length > 2 ? all("services", t.service_query) : null;
  return (
    <div className={cn("flex shrink-0 flex-col gap-2", last && "grow")}>
      <div className="mb-1.5 flex items-start justify-between gap-3">
        <p className={cn("whitespace-pre-wrap text-label text-textPrimary", t.content.length > 60 && "font-normal")}>{t.content}</p>
        {every && <Link href={every} className="-my-2 inline-flex min-h-tap shrink-0 items-center gap-1 text-caption font-semibold text-primary hover:underline">الكل<AppIcons.altArrowLeft aria-hidden className="h-4 w-4" /></Link>}
      </div>
      {homes.map((p) => <HomeRow key={p.id} p={p} query={t.property_query} />)}
      {services.map((s) => <ServiceRow key={s.id} s={s} wide={services.length === 1 && !homes.length} />)}
    </div>
  );
}

/** مساعد مسكني: يُكتب الطلب كما يُقال، ويظهر جوابه في القائمة وعلى الخريطة معًا. */
export function AssistantChat() {
  const { code } = useCountry();
  const market = isMarket((code || "").toLowerCase()) ? code!.toLowerCase() : DEFAULT_MARKET;
  const { turns, suggestions, busy, ask, reset } = useAssistant();
  const { cityId } = useCity();
  const [text, setText] = useState("");
  const box = useRef<HTMLDivElement>(null);
  const around = useList<Home>("/properties/", { enabled: !!cityId, quiet: true, limit: 8, params: { city: cityId } });

  const answer = useMemo(() => [...(turns ?? [])].reverse().find((t) => t.properties?.length)?.properties ?? [], [turns]);
  const list = useMemo(() => {
    const on = answer.map((p) => ({ ...p, on: true }));
    const sameCity = !answer.length || answer.some((p) => around.items?.some((a) => a.city_name === p.city_name));
    const rest = sameCity ? (around.items ?? []).filter((a) => !answer.some((p) => p.id === a.id)) : [];
    return [...on, ...rest] as unknown as Parameters<typeof usePlaces>[0];
  }, [answer, around.items]);
  const { points, center, fit, approximate } = usePlaces(list, useCityCenter());

  // السؤال الجديد وجوابه أمام العين، وما قبلهما يُصعد إليه.
  const count = turns?.length ?? 0;
  useEffect(() => {
    const el = box.current;
    const asked = el?.querySelectorAll<HTMLElement>("[data-asked]");
    const last = asked?.[asked.length - 1];
    if (el && last) el.scrollTo({ top: last.offsetTop - el.offsetTop, behavior: "smooth" });
  }, [count, busy]);

  const send = () => { if (text.trim().length < 2) return; void ask(text); setText(""); };
  const fresh = turns?.length === 0;
  const asked = turns?.filter((t) => t.role === "user").map((t) => t.content) ?? [];
  const chips = (suggestions.length ? suggestions : TRY.slice(1).map((t) => t.text)).filter((t) => !asked.includes(t)).slice(0, 3);

  return (
    <PageShell title="صف البيت الذي في بالك" lead="اكتبه بكلامك، ويظهر الجواب على الخريطة.">
      <div className="grid gap-5 mid:h-chat mid:grid-cols-ask xl:grid-cols-ask-wide">
        <section aria-label="محادثة مساعد مسكني" className="flex min-w-0 flex-col gap-3.5 rounded-2xl border border-divider bg-surface p-5 max-mid:max-h-thread md:rounded-3xl">
          <div ref={box} aria-live="polite" className="flex min-h-0 flex-1 flex-col gap-3.5 overflow-y-auto overscroll-contain">
            {turns === null && [0, 1, 2].map((i) => <span key={i} aria-hidden className="h-24 shrink-0 animate-pulse rounded-panel bg-background" />)}
            {fresh && (
              <div className="flex flex-1 flex-col gap-2">
                <p className="mb-1.5 text-label text-textPrimary">جرّب واحدًا من هذه، أو اكتب ما في بالك:</p>
                {TRY.map((t) => (
                  <button key={t.text} type="button" onClick={() => void ask(t.text)} className={cn(ROW, "mid:max-h-none")}>
                    <Thumb><img src={`/photos/${t.photo}.webp`} alt="" className="h-full w-full object-cover" /></Thumb>
                    <span className="min-w-0 flex-1"><b className="block text-label text-textPrimary">{t.text}</b><span className="text-caption text-textSecondary">{t.note}</span></span>
                    <Arrow />
                  </button>
                ))}
              </div>
            )}
            {turns?.map((t, i) => t.role === "user"
              ? <div key={i} data-asked className="flex shrink-0 flex-col"><Bubble mine>{t.content}</Bubble></div>
              : <Reply key={i} t={t} market={market} last={i === count - 1} />)}
            {busy && <div className="flex shrink-0 flex-col"><TypingDots /></div>}
          </div>
          {!fresh && !!chips.length && (
            <div>
              <div className="mb-2 flex items-center justify-between text-caption font-semibold text-textSecondary">
                <span>أو جرّب</span>
                <button type="button" onClick={reset} className="-my-2 inline-flex min-h-9 items-center text-primary hover:underline">محادثة جديدة</button>
              </div>
              <div className="flex flex-wrap gap-2">{chips.map((t) => <button key={t} type="button" disabled={busy} onClick={() => void ask(t)} className={CHIP}>{t}</button>)}</div>
            </div>
          )}
          <form onSubmit={(e) => { e.preventDefault(); send(); }} className="flex gap-2">
            <input value={text} maxLength={500} onChange={(e) => setText(e.target.value)} aria-label="اكتب ما تبحث عنه" placeholder="اكتبه كما تقوله لصديق" className="min-h-13 min-w-0 flex-1 rounded-full border border-divider bg-background px-4 text-body text-textPrimary placeholder:text-textHint focus:border-primary focus:ring-0" />
            <button type="submit" disabled={busy} aria-label="ابحث" className="inline-flex h-13 w-13 shrink-0 items-center justify-center rounded-full bg-gold text-onGold transition-colors hover:bg-goldLight disabled:opacity-60"><AppIcons.magicStick3 weight="Bold" className="h-6 w-6" /></button>
          </form>
        </section>
        <div className="relative h-95 overflow-hidden rounded-3xl bg-mapLand mid:h-auto">
          <LiveMap center={center} fit={fit} fitZoom={STREET_ZOOM} zoom={STREET_ZOOM} points={points} gentle controls={false} />
          {approximate && <span className="pointer-events-none absolute bottom-4 start-4 rounded-full bg-surface px-4 py-2 text-caption font-semibold text-textPrimary shadow-e3">المواقع تقريبية</span>}
        </div>
      </div>
    </PageShell>
  );
}
