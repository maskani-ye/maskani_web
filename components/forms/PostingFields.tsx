"use client";

import { useEffect, useState } from "react";
import { MoreFields } from "@/components/forms/fields";
import { Input } from "@/components/ui/Input";
import { PhoneField } from "@/components/ui/PhoneField";
import { Select } from "@/components/ui/Select";
import { useAuth } from "@/context/AuthContext";
import { useCity } from "@/context/CityContext";
import { useCountry } from "@/context/CountryContext";
import { CURRENCIES, DEFAULT_CURRENCY } from "@/lib/utils";

/**
 * ما تشترك فيه نماذج النشر: المدينة والعملة ورقم التواصل والفيديو. تُملأ من
 * اختيار الزائر وحسابه، فلا يفتحها إلا من أراد تغييرها.
 */
export function usePosting() {
  const { user } = useAuth();
  const { cityId, cities } = useCity();
  const { country } = useCountry();
  const [own, setOwn] = useState<{ city?: string; currency?: string; phone?: string; video?: string }>({});
  // روابط الأحياء والمدن تفتح النموذج على مدينتها.
  useEffect(() => {
    const city = new URLSearchParams(window.location.search).get("city");
    if (city) setOwn((o) => ({ ...o, city }));
  }, []);
  const city = own.city ?? (cityId || (user?.city ? String(user.city) : ""));
  return {
    city,
    cityName: cities.find((c) => String(c.id) === city)?.name_ar ?? "",
    cities,
    currency: own.currency ?? country?.default_currency ?? DEFAULT_CURRENCY,
    phone: own.phone ?? user?.phone ?? "",
    video: own.video ?? "",
    set: (patch: typeof own) => setOwn((o) => ({ ...o, ...patch })),
  };
}
export type Posting = ReturnType<typeof usePosting>;

export function PostingFields({ posting: p, title, children }: { posting: Posting; title: string; children?: React.ReactNode }) {
  return (
    <MoreFields title={title} open={!p.city || undefined}>
      <Select label="المدينة" placeholder="اختر المدينة" required options={p.cities.map((c) => ({ value: c.id, label: c.name_ar }))} value={p.city} onChange={(e) => p.set({ city: e.target.value })} />
      <Select label="العملة" options={CURRENCIES} value={p.currency} onChange={(e) => p.set({ currency: e.target.value })} />
      {children}
      <PhoneField label="رقم التواصل" value={p.phone} onChange={(phone) => p.set({ phone })} />
      <Input label="رابط فيديو يوتيوب (اختياري)" dir="ltr" placeholder="https://youtu.be/…" value={p.video} onChange={(e) => p.set({ video: e.target.value })} />
    </MoreFields>
  );
}
