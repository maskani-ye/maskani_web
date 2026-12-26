"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { LoginCard } from "@/components/auth/LoginCard";
import { Logo } from "@/components/brand/Logo";
import { Shell } from "@/components/layout/PageShell";
import { BrowseMap, useCityCenter } from "@/components/map";
import { STREET_ZOOM } from "@/components/map/constants";
import type { Placeable } from "@/components/map/spread";
import { useAuth } from "@/context/AuthContext";
import { useCity } from "@/context/CityContext";
import { useCountry } from "@/context/CountryContext";
import { api } from "@/lib/api";
import * as AppIcons from "@/lib/core/themes/app_icons";
import { marketPath } from "@/lib/markets";
import { safeNext } from "@/lib/safeNext";

/** تسجيل الدخول: لوحة فوق خريطة مدينة الزائر، والدخول يعيده إلى ما كان يفتحه. */
export default function LoginClient() {
  const router = useRouter();
  const next = safeNext(useSearchParams().get("next"));
  const { user } = useAuth();
  const { code } = useCountry();
  const { cityId } = useCity();
  const [listings, setListings] = useState<Placeable[]>([]);
  const home = code ? marketPath(code.toLowerCase()) : "/";
  const center = useCityCenter();

  useEffect(() => {
    if (user) router.replace(next ?? home);
  }, [user, next, home, router]);

  useEffect(() => {
    if (!cityId) return;
    let alive = true;
    api.get<{ results?: Placeable[] }>("/properties/", { params: { city: cityId, limit: 5, offset: 0 } })
      .then((r) => { if (alive) setListings(r.data.results ?? []); })
      .catch(() => { /* الخريطة بلا دبابيس */ });
    return () => { alive = false; };
  }, [cityId]);

  return (
    <main className="relative flex min-h-dvh flex-col overflow-hidden bg-mapLand">
      <div className="map-quiet absolute inset-0">
        <BrowseMap center={center} zoom={STREET_ZOOM} filters={{ country: code }} listings={listings} shape="around" activeId={listings[0]?.id} controls={false} gentle />
      </div>
      <Shell className="pointer-events-none relative">
        <header className="flex h-header items-center justify-between gap-2.5">
          <Link href="/" aria-label="مسكني" className="pointer-events-auto inline-flex min-h-13 items-center rounded-full bg-surface px-5 shadow-e2"><Logo size="pill" /></Link>
          <Link href={home} className="pointer-events-auto inline-flex min-h-12 items-center gap-2 rounded-full bg-surface px-4.5 text-body font-semibold text-textPrimary shadow-e2">
            <AppIcons.arrowRight className="h-5 w-5" />العودة إلى الخريطة
          </Link>
        </header>
      </Shell>
      <section className="relative m-auto w-[calc(100%-32px)] max-w-search -translate-y-tap rounded-2xl bg-surface px-8 pb-7 pt-9 shadow-raised md:rounded-3xl">
        <LoginCard onDone={() => { /* التحويل يتبع تغيّر المستخدم */ }} onSkip={() => router.push(home)} />
      </section>
    </main>
  );
}
