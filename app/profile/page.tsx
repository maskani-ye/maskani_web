"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { MyPropertyCard, type Performance } from "@/components/account/MyPropertyCard";
import { ProfileForm } from "@/components/account/ProfileForm";
import { ProfileHead } from "@/components/account/ProfileHead";
import { MapPatch, Mosaic, ShortcutTile } from "@/components/account/ShortcutTile";
import { VerifyPanel } from "@/components/account/VerifyPanel";
import { AddTile } from "@/components/cards/AddTile";
import { Grid, PageShell, Section } from "@/components/layout/PageShell";
import { PageLoading } from "@/components/layout/PageState";
import Link from "@/components/nav/MarketLink";
import { hasPhoto, PropertyCardSkeleton } from "@/components/properties/PropertyCard";
import { buttonClass } from "@/components/ui/buttonClass";
import { Pagination } from "@/components/ui/Pagination";
import { useAuth } from "@/context/AuthContext";
import { api } from "@/lib/api";
import * as AppIcons from "@/lib/core/themes/app_icons";
import { endpoints as ep } from "@/lib/endpoints";
import { useList } from "@/lib/hooks/useList";
import { useRequireUser } from "@/lib/hooks/useRequireUser";
import { propertyPhoto } from "@/lib/propertyPhotos";
import { servicePhoto } from "@/lib/serviceIcons";
import { countText, propertyTypeName } from "@/lib/utils";
import type { Property } from "@/types";

/** يملأ به مربّع المفضلة حين لا تكفي صور ما فيها. */
const MOSAIC = ["warm", "bright", "dining", "house"].map((n) => `/photos/${n}.webp`);
const LINK = "inline-flex min-h-tap items-center gap-2 text-body font-semibold text-primary hover:underline";
const LIMIT = 19;

export default function ProfilePage() {
  const user = useRequireUser();
  const { logout } = useAuth();
  const router = useRouter();
  const on = { enabled: !!user, quiet: true };
  const mine = useList<Property>("/properties/my/", { enabled: !!user, limit: LIMIT });
  const favorites = useList<{ property_details: Property | null }>("/social/favorites/", { ...on, limit: 4 });
  const searches = useList<unknown>(ep.savedSearches, { ...on, limit: 1 });
  const services = useList<{ title: string; category: unknown }>(ep.servicesMine, on);
  const requests = useList<{ offers_count?: number }>("/requests/my/", on);
  const jobs = useList<{ offers_count?: number }>("/jobs/my/", on);
  const [views, setViews] = useState<Record<number, Performance>>({});

  useEffect(() => {
    if (!user) return;
    api.get<{ results: (Performance & { id: number })[] }>("/properties/my/performance/").then((r) => setViews(Object.fromEntries((r.data.results ?? []).map((x) => [x.id, x])))).catch(() => {});
  }, [user]);
  // «وثّق حسابك» و«بياناتي» روابط إلى أسفل الصفحة تُفتح قبل أن تُرسم.
  useEffect(() => { if (user && window.location.hash) document.querySelector(window.location.hash)?.scrollIntoView(); }, [user]);

  if (!user) return <PageLoading title="نفتح حسابك…" />;

  const saved = (favorites.items ?? []).flatMap((f) => f.property_details ?? []).map((p) => (hasPhoto(p.main_image) ? p.main_image : propertyPhoto(p.id, propertyTypeName(p.property_type))));
  const asked = [...(requests.items ?? []), ...(jobs.items ?? [])];
  const offers = asked.reduce((n, r) => n + (r.offers_count ?? 0), 0);
  const service = services.items?.[0];

  return (
    <PageShell
      head={
        <ProfileHead large name={user.full_name || "حسابي"} avatar={user.avatar} verified={user.is_verified} note={[user.properties_count ? "مالك عقار" : user.is_service_provider ? "مقدّم خدمة" : "باحث عن عقار", user.city_name].filter(Boolean).join("، ")}>
          {!user.is_verified && <a href="#verify" className={buttonClass()}><AppIcons.verifiedCheck aria-hidden className="h-5 w-5" />وثّق حسابك</a>}
          <Link href="/properties/create" className={buttonClass({ variant: "gold" })}>أضف عقارك</Link>
        </ProfileHead>
      }
    >
      <Section title="عقاراتي">
        <Grid cols={4}>
          {mine.items ? mine.items.map((p) => <MyPropertyCard key={p.id} property={p} performance={views[p.id]} onChange={() => mine.load(mine.offset)} />) : [0, 1, 2].map((i) => <PropertyCardSkeleton key={i} />)}
          <AddTile title={mine.total ? "عندك عقار آخر؟" : "عندك عقار؟"} text="ضعه على الخريطة في أربع خطوات." cta="أضف عقارًا" href="/properties/create" />
        </Grid>
        <Pagination offset={mine.offset} limit={LIMIT} total={mine.total} onChange={mine.load} />
      </Section>

      <Section title="ما أتابعه">
        <Grid cols={4}>
          <ShortcutTile title="المفضلة" note={favorites.total ? countText(favorites.total, ["عقار واحد", "عقاران", "عقارات", "عقارًا"]) : "لا شيء بعد"} href="/favorites"><Mosaic photos={[...saved, ...MOSAIC].slice(0, 4)} /></ShortcutTile>
          <ShortcutTile title="أبحاثي المحفوظة" note={searches.total ? countText(searches.total, ["بحث واحد", "بحثان", "أبحاث", "بحثًا"]) : "احفظ بحثك وننبّهك"} href="/saved-searches"><MapPatch /></ShortcutTile>
          <ShortcutTile title={services.total > 1 ? "خدماتي" : "خدمتي"} note={service?.title ?? "اعرض ما تتقنه"} href="/services/my" photo={service ? servicePhoto(service.category) : "/photos/site.webp"} />
          <ShortcutTile title="طلباتي" note={offers ? countText(offers, ["عرض واحد وصل", "عرضان وصلا", "عروض وصلت", "عرضًا وصل"]) : asked.length ? "لا عروض بعد" : "اطلب ما تبحث عنه"} href="/profile/requests" photo="/photos/plumb.webp" />
        </Grid>
      </Section>

      <div className="grid gap-5 pt-9 md:grid-cols-2">
        <ProfileForm user={user} />
        <VerifyPanel user={user} />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-x-5 gap-y-2 px-1.5 py-1">
        <nav aria-label="روابط الحساب" className="flex flex-wrap gap-x-6 gap-y-1">
          <Link href="/chat" className={LINK}><AppIcons.chatRoundDots aria-hidden className="h-5 w-5" />المحادثات</Link>
          <Link href="/notifications" className={LINK}><AppIcons.bell aria-hidden className="h-5 w-5" />الإشعارات</Link>
          <Link href="/help" className={LINK}><AppIcons.questionCircle aria-hidden className="h-5 w-5" />المساعدة</Link>
        </nav>
        <button type="button" onClick={async () => { await logout(); router.push("/"); }} className={`${LINK} !text-danger`}><AppIcons.logout2 aria-hidden className="h-5 w-5" />تسجيل الخروج</button>
      </div>
    </PageShell>
  );
}
