"use client";

import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import Link from "@/components/nav/MarketLink";
import { api, getErrorMessage, getErrorStatus } from "@/lib/api";
import { trackVisitEvent } from "@/lib/track";
import { countText, formatPrice, formatRelativeTime, priceParts, propertyTypeName, PRICE_ON_REQUEST } from "@/lib/utils";
import { describe, FACTS_ROW, propertyFacts, statusText } from "@/lib/propertyFacts";
import { propertyGallery } from "@/lib/propertyPhotos";
import { citySlug } from "@/lib/seo";
import { waHref } from "@/lib/whatsapp";
import type { Property } from "@/types";
import { useAuth } from "@/context/AuthContext";
import { useAuthGate } from "@/context/AuthGate";
import { useCity } from "@/context/CityContext";
import * as AppIcons from "@/lib/core/themes/app_icons";
import { Button } from "@/components/ui/Button";
import { buttonClass } from "@/components/ui/buttonClass";
import { Tag } from "@/components/ui/Tag";
import { YouTubePlayer } from "@/components/ui/YouTubePlayer";
import { Grid, PageShell, Panel, PanelTitle, Section, Split } from "@/components/layout/PageShell";
import { Avatar } from "@/components/ui/Avatar";
import { AskPropertyBox } from "@/components/ai/AskPropertyBox";
import { LiveMap } from "@/components/map";
import { cityCoords, HOUSE_ZOOM, YEMEN_CENTER } from "@/components/map/constants";
import { AvailabilityPrompt } from "@/components/properties/AvailabilityPrompt";
import { Comments } from "@/components/properties/Comments";
import { Gallery } from "@/components/properties/Gallery";
import { MarketContext } from "@/components/properties/MarketContext";
import { MatchingRequests } from "@/components/properties/MatchingRequests";
import { comparable, PriceCompare } from "@/components/properties/PriceCompare";
import { hasPhoto, PropertyCard } from "@/components/properties/PropertyCard";
import { titleAndPlace } from "@/lib/propertyTitle";
import { toast } from "sonner";

const LISTINGS: [string, string, string, string] = ["عقار واحد معروض", "عقاران معروضان", "عقارات معروضة", "عقارًا معروضًا"];
const NEARBY = 4;
const circle = "inline-flex h-tap w-tap shrink-0 items-center justify-center rounded-full bg-background text-textPrimary transition-colors hover:bg-primary-200";

/**
 * تفاصيل العقار. البيانات مُصيَّرة من الخادم (`initialProperty`) فيظهر المحتوى في
 * HTML الخام، ثم تُحدَّث في المتصفّح بهدوء.
 */
export default function PropertyDetailClient({ id, initialProperty, nearby = [], campaign }: {
  id: string; initialProperty: Property | null; nearby?: Property[]; campaign?: ReactNode;
}) {
  const router = useRouter();
  const { user } = useAuth();
  const { requireAuth } = useAuthGate();
  const { cities } = useCity();
  const [property, setProperty] = useState<Property | null>(initialProperty);
  const [loading, setLoading] = useState(!initialProperty);
  const [error, setError] = useState<{ notFound: boolean; message: string } | null>(null);
  const [favorited, setFavorited] = useState<boolean | null>(null);
  const [phone, setPhone] = useState(false);
  const [startingChat, setStartingChat] = useState(false);

  const loadProperty = useCallback(() => {
    if (!initialProperty) setLoading(true);
    setError(null);
    api.get<Property>(`/properties/${id}/`)
      .then((r) => setProperty(r.data))
      // 404 حقيقي فقط يعني «غير موجود»؛ غير ذلك خطأ شبكة يُعاد.
      .catch((err) => setError(getErrorStatus(err) === 404 ? { notFound: true, message: "" } : { notFound: false, message: getErrorMessage(err) }))
      .finally(() => setLoading(false));
  }, [id, initialProperty]);

  useEffect(() => { loadProperty(); }, [loadProperty]);

  const toggleFavorite = async () => {
    if (!requireAuth()) return;
    try {
      const { data } = await api.post(`/social/favorites/${id}/toggle/`);
      setFavorited(data.favorited);
      toast.success(data.message);
    } catch (err) { toast.error(getErrorMessage(err)); }
  };

  const startDM = async (recipientId: number) => {
    if (!property || !requireAuth()) return;
    try {
      const { data } = await api.post("/chat/conversations/", { recipient_id: recipientId, property: property.id });
      router.push(`/chat/${data.id}`);
    } catch (err) { toast.error(getErrorMessage(err)); }
  };

  /**
   * الرابط القانونيّ لا `window.location`: على الخادم لا نافذة، فكان العقار يُشارَك
   * في واتساب بلا طريق إليه (رُصد في الإنتاج).
   */
  const url = `https://maskani.homes/properties/${id}`;
  const share = async () => {
    trackVisitEvent("share_click", { targetType: "property", targetId: Number(id) });
    if (typeof navigator !== "undefined" && "share" in navigator) {
      try { await navigator.share({ title: property?.title, url }); return; } catch { /* أُلغيت */ }
    }
    await navigator.clipboard.writeText(url);
    toast.success("نُسخ الرابط");
  };

  const others = useMemo(() => (property && Number(property.price) > 0 ? comparable(property, nearby) : []), [property, nearby]);

  if (loading) return (
    <PageShell title="نفتح العقار…"><div aria-hidden className="h-95 animate-pulse rounded-3xl bg-divider" /></PageShell>
  );
  if (!property) return (
    <PageShell
      title={error && !error.notFound ? "تعذّر تحميل العقار" : "العقار غير موجود"}
      lead={error && !error.notFound ? error.message : "ربما بيع أو حذفه صاحبه."}
    >
      <div className="flex flex-wrap gap-2.5">
        {error && !error.notFound && <Button onClick={loadProperty}>أعد المحاولة</Button>}
        <Link href="/properties" className={buttonClass({ variant: "soft" })}>كل العقارات</Link>
      </div>
    </PageShell>
  );

  const { title, place } = titleAndPlace(property);
  const type = propertyTypeName(property.property_type);
  const own = (property.images?.length ? property.images.map((i) => i.image) : [property.main_image]).filter(hasPhoto);
  const facts = propertyFacts(property).slice(0, FACTS_ROW);
  const about = describe(property);
  const price = priceParts(property.price, property.currency, property.offer_type);
  const owner = typeof property.user === "object" ? property.user : null;
  const mine = !!owner && user?.id === owner.id;
  const saved = favorited ?? property.is_favorited ?? false;
  const city = cities.find((c) => c.id === property.city);
  const cityHref = city?.name_en ? `/properties/city/${citySlug(city.name_en)}` : `/properties?city=${property.city}`;

  const lat = Number(property.latitude), lng = Number(property.longitude);
  const exact = !!lat && !!lng;
  const at: [number, number] = exact ? [lat, lng]
    : Number(city?.latitude) && Number(city?.longitude) ? [Number(city!.latitude), Number(city!.longitude)]
    : cityCoords(property.city_name ?? undefined, city?.name_en) ?? YEMEN_CENTER;

  const whatsapp = waHref(property.contact_whatsapp, {
    kind: "العقار المعروض", title: property.title, ref: property.id, url,
    price: formatPrice(property.price, property.currency),
    place: property.city_name ? property.city_name + (property.neighborhood ? `، ${property.neighborhood}` : "") : null,
  });
  const compare = others.length > 0;

  return (
    <PageShell
      title={title}
      lead={place}
      crumbs={[{ label: "العقارات", href: "/properties" }, ...(property.city_name ? [{ label: property.city_name, href: cityHref }] : []), { label: title.split(/\s+لل(?:بيع|إيجار)/)[0] }]}
    >
      <Gallery images={own.length ? own : propertyGallery(property.id, type)} title={title} sample={!own.length} />

      <Split
        asideFirst
        aside={
          <Panel raised className="h-full">
            <div className="flex items-center justify-between gap-2">
              <span className="flex flex-wrap gap-1.5">
                <Tag tone="soft">{statusText(property)}</Tag>
                {property.is_promoted && <Tag tone="gold">مميّز</Tag>}
                {property.price_reduced && <Tag tone="gold">انخفض السعر</Tag>}
              </span>
              <span className="flex gap-2">
                <button type="button" onClick={share} aria-label="شارك العقار" className={circle}><AppIcons.share className="h-5 w-5" /></button>
                <button type="button" onClick={toggleFavorite} aria-pressed={saved} aria-label={saved ? "أزله من المفضلة" : "احفظه في المفضلة"} className={circle}>
                  <AppIcons.heart weight={saved ? "Bold" : "Linear"} className={saved ? "h-5 w-5 text-gold" : "h-5 w-5"} />
                </button>
              </span>
            </div>
            <p className="mt-1 text-price-lg text-textPrimary">
              {price ? <><bdi>{price.amount}</bdi> <span className="text-label font-medium tracking-normal text-textSecondary">{price.unit}</span></> : PRICE_ON_REQUEST}
            </p>
            {property.price_reduced && property.previous_price && <p className="text-body text-textHint line-through">{formatPrice(property.previous_price, property.currency)}</p>}

            {owner && (
              <div className="my-4.5 flex items-center gap-3 border-t border-divider pt-4.5">
                <Avatar src={owner.avatar} name={owner.full_name} className="h-13 w-13 text-h3 font-semibold" />
                <div className="min-w-0">
                  <p className="flex items-center gap-1.5 text-label text-textPrimary">
                    <span className="truncate">{owner.full_name}</span>
                    {owner.is_verified && <AppIcons.verifiedCheck weight="Bold" aria-label="حساب موثّق" className="h-5 w-5 shrink-0 text-primary" />}
                  </p>
                  <Link href={`/users/${owner.id}`} className="inline-flex min-h-8 items-center text-caption font-semibold text-primary hover:underline">
                    {owner.properties_count ? countText(owner.properties_count, LISTINGS) : "صفحة المعلن"}
                  </Link>
                </div>
              </div>
            )}

            {mine ? (
              <Link href={`/properties/${property.id}/edit`} className={buttonClass({ variant: "gold", fullWidth: true })}><AppIcons.penNewSquare className="h-5 w-5" /> عدّل العقار</Link>
            ) : owner && (
              <Button variant="gold" fullWidth loading={startingChat} onClick={async () => {
                trackVisitEvent("chat_started", { targetType: "property", targetId: property.id });
                setStartingChat(true);
                await startDM(owner.id);
                setStartingChat(false);
              }}>
                <AppIcons.chatRoundDots className="h-5 w-5" /> مراسلة المعلن
              </Button>
            )}
            {property.contact_phone && !mine && (phone ? (
              <a href={`tel:${property.contact_phone}`} onClick={() => trackVisitEvent("call_click", { targetType: "property", targetId: property.id })} className={buttonClass({ variant: "outline", fullWidth: true, className: "mt-2.5" })}>
                <AppIcons.phone className="h-5 w-5" /> <span dir="ltr">{property.contact_phone}</span>
              </a>
            ) : (
              <Button variant="outline" fullWidth className="mt-2.5" onClick={() => setPhone(true)}><AppIcons.phone className="h-5 w-5" /> أظهر الرقم</Button>
            ))}
            {whatsapp && !mine && (
              <a href={whatsapp} target="_blank" rel="noopener noreferrer" onClick={() => trackVisitEvent("whatsapp_click", { targetType: "property", targetId: property.id })} className={buttonClass({ variant: "outline", fullWidth: true, className: "mt-2.5" })}>
                <AppIcons.chatSquare className="h-5 w-5" /> واتساب
              </a>
            )}
            <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 text-caption text-textSecondary">
              <span className="inline-flex items-center gap-1.5"><AppIcons.shieldCheck className="h-4.5 w-4.5" /> عاين قبل أن تدفع</span>
              <Link href={`/reports/create?property=${property.id}`} className="inline-flex min-h-9 items-center gap-1.5 font-semibold hover:underline"><AppIcons.flag2 className="h-4 w-4" /> إبلاغ</Link>
            </div>
            <p className="text-caption text-textHint">نُشر {formatRelativeTime(property.created_at)}</p>
            {!!property.phone_listings_count && <p className="mt-1 text-caption text-textSecondary">رقم التواصل منشور على {countText(property.phone_listings_count, ["عقار واحد", "عقارين", "عقارات", "عقارًا"])}.</p>}
            {property.trust_note && <p className="mt-3 rounded-xl bg-warning-50 p-3 text-caption text-warning-700">{property.trust_note}</p>}
          </Panel>
        }
      >
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          {facts.map(({ key, Icon, value, label }) => (
            <div key={key} className="flex min-w-0 items-center gap-3 rounded-fact border border-divider bg-surface p-4.5">
              <Icon className="h-7 w-7 shrink-0 text-primary" />
              <span className="min-w-0">
                <span className="block text-title leading-tight text-textPrimary">{value}</span>
                <span className="block text-caption text-textSecondary">{label}</span>
              </span>
            </div>
          ))}
        </div>

        <div className={compare ? "grid flex-1 gap-5 md:grid-cols-2" : "grid flex-1 gap-5"}>
          <Panel className="min-w-0">
            <PanelTitle>الوصف</PanelTitle>
            {about.text && <p className="mt-4 whitespace-pre-line text-body-lg text-textPrimary">{about.text}</p>}
            {about.points.length > 0 && (
              <ul className="mt-5 flex flex-col gap-4.5 text-body-lg text-textPrimary">
                {about.points.map((x) => (
                  <li key={x} className="flex items-start gap-3"><AppIcons.checkCircle weight="Bold" className="mt-1 h-5.5 w-5.5 shrink-0 text-gold" />{x}</li>
                ))}
              </ul>
            )}
            {!about.text && !about.points.length && <p className="mt-4 text-body-lg text-textSecondary">لم يكتب المعلن وصفًا. راسله واسأله عمّا يهمّك.</p>}
          </Panel>
          {compare && (
            <Panel className="min-w-0">
              <PanelTitle>مقابل {type === "شقة" ? "شقق" : "عقارات"} {property.city_name} الأخرى</PanelTitle>
              <PriceCompare property={property} others={others} />
            </Panel>
          )}
        </div>
      </Split>

      {mine && (
        <Grid cols={2}>
          <AvailabilityPrompt propertyId={property.id} expiresAt={property.expires_at} onDone={loadProperty} />
          <MatchingRequests propertyId={property.id} />
        </Grid>
      )}
      <MarketContext data={property.market_context} cityName={property.city_name ?? null} neighborhoodName={property.neighborhood ?? null} offerType={property.offer_type} />
      {property.video_url && <Section title="فيديو"><YouTubePlayer url={property.video_url} title={title} className="rounded-3xl" /></Section>}
      {campaign}

      <Section title="الموقع">
        <div className="relative h-panorama overflow-hidden rounded-3xl">
          <LiveMap center={at} zoom={HOUSE_ZOOM} points={[{ ...property, latitude: at[0], longitude: at[1], main_image: property.main_image ?? null }]} activeId={property.id} onSelect={() => {}} gentle />
          {!exact && <span className="pointer-events-none absolute bottom-4 start-4 rounded-full bg-surface px-4 py-2 text-caption font-semibold text-textPrimary shadow-e2">الموقع تقريبي، اسأل صاحب العقار عن العنوان</span>}
        </div>
      </Section>

      <Grid cols={2} className="pt-6 md:pt-9">
        <AskPropertyBox propertyId={property.id} />
        <Comments propertyId={id} onReply={startDM} />
      </Grid>

      {nearby.length > 0 && (
        <Section title="قريب منه" href="/properties" linkLabel="كل العقارات">
          <Grid cols={4}>{nearby.slice(0, NEARBY).map((p) => <PropertyCard key={p.id} property={p} />)}</Grid>
        </Section>
      )}
    </PageShell>
  );
}
