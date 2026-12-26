"use client";

import { toast } from "sonner";
import { api, getErrorMessage } from "@/lib/api";
import { useAuthGate } from "@/context/AuthGate";
import { titleAndPlace } from "@/lib/propertyTitle";
import { useState, type ReactNode } from "react";
import Link from "next/link";
import Image from "next/image";
import { westernDigits } from "@/lib/digits";
import { formatNumber, offerTypeLabels, priceParts, propertyTypeName, PRICE_ON_REQUEST } from "@/lib/utils";
import * as AppIcons from "@/lib/core/themes/app_icons";
import { propertyPhoto } from "@/lib/propertyPhotos";
import { Tag } from "@/components/ui/Tag";
import { cn } from "@/lib/utils";

/** بيانات بطاقة العقار — الحدّ الأدنى الذي تحتاجه البطاقة (متوافق بنيوياً مع كائنات العقار في الصفحات). */
export interface PropertyCardData {
  id: number;
  title: string;
  price?: string | number | null;
  currency?: string | null;
  offer_type?: string;
  property_type?: unknown;
  city_name?: string | null;
  neighborhood?: string | null;
  neighborhood_name?: string | null;
  main_image?: string | null;
  images?: { image?: string | null }[];
  rooms?: number | null;
  bathrooms?: number | null;
  area?: string | number | null;
  views_count?: number;
  is_favorited?: boolean;
  is_promoted?: boolean;
  price_reduced?: boolean;
  user_verified?: boolean;
}

/** الخادم يضع صورة العلامة لعقارٍ بلا صور — وهي ليست صورة للعقار. */
export const hasPhoto = (url?: string | null): url is string => !!url && !/\/placeholder\.(webp|png|jpe?g)/.test(url);

const MEDIA = "relative overflow-hidden rounded-2xl bg-divider";
/** بجانب الخريطة أقصر قليلاً */
const PHOTO = { short: "h-55", row: "h-photo", list: "h-photo-md", tall: "h-62.5" } as const;
const TEXT = "px-1.5 pt-3";

/** «5 غرف · حمّامان · 309 م²» — جمعٌ عربيّ صحيح بدل «2 حمّام». */
const rooms = (n: number) => (n === 1 ? "غرفة" : n === 2 ? "غرفتان" : `${formatNumber(n)} ${n <= 10 ? "غرف" : "غرفة"}`);
const baths = (n: number) => (n === 1 ? "حمّام" : n === 2 ? "حمّامان" : `${formatNumber(n)} ${n <= 10 ? "حمّامات" : "حمّامًا"}`);

export function propertySpecs(p: PropertyCardData): string[] {
  const area = Number(p.area) || 0;
  const list = [p.rooms ? rooms(p.rooms) : "", p.bathrooms ? baths(p.bathrooms) : "", area ? `${formatNumber(area)} م²` : ""].filter(Boolean);
  const note = p.title.match(/\(([^)]+)\)/)?.[1];
  if (note) list.push(westernDigits(note));
  if (list.length < 2) list.push(propertyTypeName(p.property_type).split(" أو ")[0]);
  if (list.length < 2 && p.offer_type) list.push(offerTypeLabels[p.offer_type] ?? "");
  return list.filter(Boolean);
}

/** المواصفات بينها نقطة خافتة. */
export function Specs({ list, className }: { list: string[]; className?: string }) {
  return (
    <p className={cn("line-clamp-1 text-caption text-textSecondary", className)}>
      {list.map((s, i) => <span key={s}>{i > 0 && <span aria-hidden className="opacity-45"> · </span>}{s}</span>)}
    </p>
  );
}

/** صورة العقار، أو صورة توضيحية من نوعه بوسمها. مصدر واحد لكل مكان يعرض عقاراً. */
export function PropertyMedia({ property, sizes, priority, mini }: {
  property: PropertyCardData; sizes: string; priority?: boolean;
  /** مصغّرة لا تتّسع لوسم */
  mini?: boolean;
}) {
  const [failed, setFailed] = useState(false);
  const cover = [property.main_image, ...(property.images ?? []).map((i) => i.image)].find(hasPhoto);
  const type = propertyTypeName(property.property_type);
  const own = cover && !failed ? cover : null;
  return (
    <>
      <Image
        src={own ?? propertyPhoto(property.id, type)}
        alt={own ? `${property.title}، ${type}${property.city_name ? ` في ${property.city_name}` : ""}` : `صورة توضيحية: ${type}`}
        fill
        priority={priority}
        sizes={sizes}
        className="object-cover transition-transform duration-500 group-hover:scale-105"
        onError={() => setFailed(true)}
      />
      {!own && !mini && <Tag className="absolute bottom-3 start-3">صورة توضيحية</Tag>}
    </>
  );
}

export function PriceLine({ property, className }: { property: PropertyCardData; className?: string }) {
  const price = priceParts(property.price, property.currency, property.offer_type);
  return (
    <p className={cn("text-h3 text-textPrimary", className)}>
      {price ? (
        <>
          <bdi>{price.amount}</bdi> <span className="text-caption font-medium opacity-85">{price.unit}</span>
        </>
      ) : (
        PRICE_ON_REQUEST
      )}
    </p>
  );
}

/**
 * بطاقة العقار — مصدر واحد لكل الصفحات. ❌ لا تُكرّرها.
 *
 * الترتيب: السعر، العنوان، المكان، المواصفات. ولا شارات فوق الصورة إلا ما يغيّر
 * القرار (انخفاض السعر). وهيكلها العظميّ من الملفّ نفسه فلا يفترقان.
 */
export function PropertyCard({
  property,
  favorited,
  onToggleFavorite,
  photo = "row",
  badge,
  specs = true,
}: {
  property: PropertyCardData;
  /** وسم تضعه الصفحة فوق الصورة، ويسبق وسم انخفاض السعر */
  badge?: ReactNode;
  /** سطر الغرف والمساحة */
  specs?: boolean;
  photo?: keyof typeof PHOTO;
  favorited?: boolean;
  /** تُدير البطاقة مفضلتها بنفسها ما لم تتولَّها القائمة */
  onToggleFavorite?: (id: number, e: React.MouseEvent) => void;
}) {
  const { requireAuth } = useAuthGate();
  const [mine, setMine] = useState<boolean | null>(null);
  const saved = favorited ?? mine ?? property.is_favorited ?? false;
  const toggle = onToggleFavorite ?? (async (id: number) => {
    if (!requireAuth()) return;
    try {
      const { data } = await api.post<{ favorited: boolean }>(`/social/favorites/${id}/toggle/`);
      setMine(data.favorited);
    } catch (err) { toast.error(getErrorMessage(err)); }
  });
  const { title, place } = titleAndPlace(property);

  return (
    <article className="group relative h-full">
      <Link href={`/properties/${property.id}`} className="block rounded-3xl">
        <div className={cn(MEDIA, PHOTO[photo])}>
          <PropertyMedia property={property} sizes="(max-width: 640px) 92vw, (max-width: 1024px) 45vw, 330px" />
          {badge ? <span className="absolute start-3.5 top-3.5">{badge}</span> : property.price_reduced && <Tag className="absolute start-3 top-3 text-danger">انخفض السعر</Tag>}
        </div>
        <div className={TEXT}>
          <PriceLine property={property} />
          <h3 className="line-clamp-1 text-body font-semibold text-textPrimary">{title}</h3>
          <p className="line-clamp-1 text-caption text-textSecondary">{place || propertyTypeName(property.property_type)}</p>
          {specs && <Specs list={propertySpecs(property)} />}
        </div>
      </Link>
      <button
        type="button"
        onClick={(e) => toggle(property.id, e)}
        aria-label={saved ? "إزالة من المفضّلة" : "أضِف إلى المفضّلة"}
        aria-pressed={saved}
        className="absolute end-3 top-3 inline-flex h-11 w-11 items-center justify-center rounded-full bg-surface/85 text-textPrimary backdrop-blur-xl transition-colors hover:bg-surface"
      >
        <AppIcons.heart weight={saved ? "Bold" : "Linear"} className={cn("h-5 w-5", saved && "text-gold")} />
      </button>
    </article>
  );
}

export function PropertyCardSkeleton({ photo = "row" }: { photo?: keyof typeof PHOTO }) {
  return (
    <div className="animate-pulse" aria-hidden>
      <div className={cn(MEDIA, PHOTO[photo])} />
      <div className={cn(TEXT, "space-y-2")}>
        <div className="h-5 w-1/2 rounded-full bg-divider" />
        <div className="h-4 w-3/4 rounded-full bg-divider" />
        <div className="h-3.5 w-2/5 rounded-full bg-divider" />
      </div>
    </div>
  );
}

export default PropertyCard;
