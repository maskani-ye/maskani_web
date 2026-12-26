"use client";

import { useState } from "react";
import { MoreFields } from "@/components/forms/fields";
import { Panel, PanelTitle } from "@/components/layout/PageShell";
import { PinMap, type LatLng } from "@/components/map/PinMap";
import { NeighborhoodInput } from "@/components/properties/NeighborhoodInput";
import { Input } from "@/components/ui/Input";
import { PhoneField } from "@/components/ui/PhoneField";
import { Select } from "@/components/ui/Select";
import { useAuth } from "@/context/AuthContext";
import { useCity } from "@/context/CityContext";
import { FEATURES, FURNISHING, PERIODS, type PropertyFormState } from "@/lib/propertyForm";
import { cn, CURRENCIES } from "@/lib/utils";

export interface FormProps { form: PropertyFormState; set: (patch: Partial<PropertyFormState>) => void }

/** لوحة الموقع: الخريطة ودبّوسها، والمدينة وحيّها بزرّ بجانب العنوان. اختيار الحيّ من قائمته يُظهر العقار في صفحته. */
export function PlacePanel({ form, set, title, note, cityName, initial, onPick }: FormProps & { title: string; note?: string; cityName?: string | null; initial?: LatLng | null; onPick: (at: LatLng) => void }) {
  const [open, setOpen] = useState(false);
  return (
    <Panel className="flex flex-col">
      <div className="relative">
        <PanelTitle note={note}>{title}</PanelTitle>
        {form.city && !open && <button type="button" onClick={() => setOpen(true)} className="absolute end-0 top-0 -mt-1.5 min-h-tap text-body font-semibold text-primary hover:underline">المدينة والحي</button>}
      </div>
      <PinMap cityId={form.city} cityName={cityName} initial={initial} onPick={onPick} address={form.address} onAddress={(address) => set({ address })} className="mt-4 min-h-75 flex-1" />
      {(open || !form.city) && <PlaceFields form={form} set={set} />}
    </Panel>
  );
}

function PlaceFields({ form, set }: FormProps) {
  const { cities } = useCity();
  return (
    <div className="mt-4 grid grid-cols-2 gap-3">
      <Select label="المدينة" placeholder="اختر المدينة" options={cities.map((c) => ({ value: c.id, label: c.name_ar }))} value={form.city} onChange={(e) => set({ city: e.target.value, neighborhood: "", neighborhood_ref: "" })} />
      <NeighborhoodInput cityId={form.city} value={form.neighborhood} onChange={(neighborhood, neighborhood_ref) => set({ neighborhood, neighborhood_ref })} />
    </div>
  );
}

const LINK = "-my-1.5 min-h-tap self-start text-caption font-semibold text-primary hover:underline";

/** ما لا يحتاجه كل ناشر: مطويّ تحت سطر واحد في الإضافة والتعديل. */
export function PropertyMore({ form, set, title, children }: FormProps & { title: string; children?: React.ReactNode }) {
  const { user } = useAuth();
  return (
    <MoreFields title={title}>
      {children}
      <Input label="المساحة" inputMode="decimal" endIcon={<span className="text-caption text-textSecondary">م²</span>} value={form.area} onChange={(e) => set({ area: e.target.value.replace(/[^\d.]/g, "") })} />
      <Select label="الأثاث" options={FURNISHING} value={form.furnishing} onChange={(e) => set({ furnishing: e.target.value })} />
      <Select label="العملة" options={CURRENCIES} value={form.currency} onChange={(e) => set({ currency: e.target.value })} />
      {form.offer_type !== "sale" && <Select label="مدّة الإيجار" options={PERIODS} value={form.offer_type} onChange={(e) => set({ offer_type: e.target.value })} />}
      <div role="group" aria-label="المميزات" className="flex flex-wrap gap-2 md:col-span-2">
        {FEATURES.map(([key, label]) => (
          <button key={key} type="button" aria-pressed={form[key]} onClick={() => set({ [key]: !form[key] })} className={cn("min-h-tap rounded-full px-4 text-body font-semibold transition-colors", form[key] ? "bg-primary text-onPrimary" : "bg-background text-textPrimary hover:bg-primary-100")}>{label}</button>
        ))}
      </div>
      {/* الرقم اختياري ولا يُملأ من الحساب وحده: النشر للعلن قرار صاحبه. */}
      <div className="flex flex-col gap-1.5">
        <PhoneField label="رقم التواصل (اختياري)" value={form.contact_phone} onChange={(contact_phone) => set({ contact_phone })} />
        {user?.phone && !form.contact_phone && <button type="button" onClick={() => set({ contact_phone: user.phone })} className={LINK}>استخدم رقم حسابي</button>}
      </div>
      <div className="flex flex-col gap-1.5">
        <PhoneField label="واتساب (اختياري)" value={form.contact_whatsapp} onChange={(contact_whatsapp) => set({ contact_whatsapp })} />
        {form.contact_phone && !form.contact_whatsapp && <button type="button" onClick={() => set({ contact_whatsapp: form.contact_phone })} className={LINK}>نفس رقم التواصل</button>}
      </div>
      <Input label="رابط فيديو يوتيوب (اختياري)" dir="ltr" placeholder="https://youtu.be/…" value={form.video_url} onChange={(e) => set({ video_url: e.target.value })} />
    </MoreFields>
  );
}
