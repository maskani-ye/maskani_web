"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { ImproveTextButton } from "@/components/ai/ImproveTextButton";
import { SuggestDescriptionButton } from "@/components/ai/SuggestDescriptionButton";
import { FieldGroup, Stepper, Textarea } from "@/components/forms/fields";
import { PhotoGrid } from "@/components/forms/PhotoGrid";
import { FIRST_TYPES, PickTiles, typeIcon, usePropertyTypes } from "@/components/forms/PickTiles";
import { Grid, PageShell, Panel, PanelTitle, Split } from "@/components/layout/PageShell";
import type { LatLng } from "@/components/map/PinMap";
import Link from "@/components/nav/MarketLink";
import { PlacePanel, PropertyMore } from "@/components/properties/PropertyFields";
import { Button } from "@/components/ui/Button";
import { buttonClass } from "@/components/ui/buttonClass";
import { Tiles } from "@/components/ui/Choice";
import { Done } from "@/components/ui/Done";
import { FIELD } from "@/components/ui/field";
import { Input } from "@/components/ui/Input";
import { Tag } from "@/components/ui/Tag";
import { useAuth } from "@/context/AuthContext";
import { useAuthGate } from "@/context/AuthGate";
import { useCity } from "@/context/CityContext";
import { useCountry } from "@/context/CountryContext";
import { api, getErrorMessage } from "@/lib/api";
import * as AppIcons from "@/lib/core/themes/app_icons";
import { toEnglishDigits } from "@/lib/digits";
import { endpoints as ep } from "@/lib/endpoints";
import { compressImages } from "@/lib/imageCompression";
import { buildPropertyFormData, emptyPropertyForm, HOME_SLUGS, PERIODS, type PropertyFormState } from "@/lib/propertyForm";
import { propertyPhoto } from "@/lib/propertyPhotos";
import { trackVisitEvent } from "@/lib/track";
import { cn, countText, CURRENCY_SYMBOLS, formatNumber } from "@/lib/utils";

const DRAFT = "maskani_publish_draft_v1";
const EMPTY: PropertyFormState = { ...emptyPropertyForm, offer_type: "rent_monthly" };
const MAX_PHOTOS = 10;
const SHOTS = [{ title: "المدخل", Icon: AppIcons.home2 }, { title: "الصالة", Icon: AppIcons.sofa }, { title: "غرفة النوم", Icon: AppIcons.bed }];
/** صورة النوع في المعاينة ريثما تصل صور صاحبه. */
const PREVIEW: Record<string, string> = { apartment: "cream", house: "house", land: "plot", shop: "tower", office: "apt", warehouse: "store" };

export default function CreatePropertyPage() {
  const { user } = useAuth();
  const { requireAuth } = useAuthGate();
  const { cityId, cities } = useCity();
  const { country } = useCountry();
  const types = usePropertyTypes();
  const [form, setForm] = useState<PropertyFormState>(EMPTY);
  const [photos, setPhotos] = useState<File[]>([]);
  const [at, setAt] = useState<LatLng | null>(null);
  const [state, setState] = useState<"idle" | "busy" | number>("idle");
  const [whatsapp, setWhatsapp] = useState("");
  const previews = useMemo(() => photos.map((f) => URL.createObjectURL(f)), [photos]);

  // قُمع النشر: أيّ جزء مُلئ، مرّة واحدة لكل جزء.
  const filled = useRef(new Set<number>());
  const step = (n: number) => { if (!filled.current.has(n)) { filled.current.add(n); trackVisitEvent("publish_step_filled", { targetId: n }); } };
  const set = (patch: Partial<PropertyFormState>) => setForm((f) => ({ ...f, ...patch }));

  // مسودّة على الجهاز: من يغادر ليجلب سعرًا أو صورة يعود فيجد ما كتب.
  useEffect(() => {
    trackVisitEvent("publish_opened");
    try {
      const raw = localStorage.getItem(DRAFT);
      if (raw) setForm((f) => ({ ...f, ...JSON.parse(raw) }));
    } catch { /* التخزين ممنوع */ }
    api.get<{ general_phone?: string }>(ep.appConfig).then((r) => setWhatsapp((r.data.general_phone || "").replace(/\D/g, ""))).catch(() => {});
  }, []);
  const keep = () => { try { localStorage.setItem(DRAFT, JSON.stringify(form)); } catch { /* التخزين ممنوع */ } };
  useEffect(() => { if (form !== EMPTY) keep(); }); // eslint-disable-line react-hooks/exhaustive-deps

  const city = form.city || cityId || (user?.city ? String(user.city) : "");
  const currency = form.currency !== EMPTY.currency ? form.currency : country?.default_currency ?? form.currency;
  const type = types.find((t) => String(t.id) === form.property_type) ?? types[0];
  const homes = !type || HOME_SLUGS.includes(type.slug);
  const sale = form.offer_type === "sale";
  const cityName = cities.find((c) => String(c.id) === city)?.name_ar ?? "";
  const place = [form.address || form.neighborhood, cityName].filter(Boolean).join("، ");
  const rooms = Number(form.rooms) || 0;
  const name = [type?.name_ar ?? "شقة", homes && rooms ? countText(rooms, ["غرفة", "غرفتين", "غرف", "غرفة"]) : "", sale ? "للبيع" : "للإيجار"].filter(Boolean).join(" ");
  const unit = [CURRENCY_SYMBOLS[currency] ?? currency, PERIODS.find((p) => p.value === form.offer_type)?.per].filter(Boolean).join(" ");

  const send = async () => {
    setState("busy");
    try {
      const full = { ...form, city, currency, property_type: String(type?.id ?? ""), title: form.title.trim() || [name, form.neighborhood && `في ${form.neighborhood}`, cityName].filter(Boolean).join("، ") };
      const body = buildPropertyFormData(full, await compressImages(photos));
      if (at) { body.set("latitude", at.lat.toFixed(6)); body.set("longitude", at.lng.toFixed(6)); }
      const { data } = await api.post<{ id: number }>("/properties/create/", body, { headers: { "Content-Type": "multipart/form-data" } });
      trackVisitEvent("publish_submitted", { targetType: "property", targetId: data.id });
      try { localStorage.removeItem(DRAFT); } catch { /* التخزين ممنوع */ }
      setState(data.id);
    } catch (err) {
      trackVisitEvent("publish_failed");
      toast.error(getErrorMessage(err));
      setState("idle");
    }
  };
  // ⚠️ لا بوّابة دخول عند الفتح: يملأ أوّلًا، ويُطلب الدخول عند النشر وحده.
  const submit = () => {
    if (!type) return void toast.error("اختر ما الذي تعرضه");
    if (!city) return void toast.error("اختر المدينة");
    const digits = form.contact_phone.replace(/\D/g, "").length;
    if (digits && digits < 7) return void toast.error("رقم التواصل غير مكتمل، أكمله أو اتركه فارغًا");
    if (!user) trackVisitEvent("publish_auth_required");
    requireAuth(() => { void send(); });
  };

  if (typeof state === "number") return (
    <PageShell title="ضع عقارك على الخريطة" lead="أربع خطوات قصيرة، والمعاينة أمامك تتغيّر معك.">
      <Done title={at ? "إعلانك على الخريطة الآن" : "نُشر إعلانك"} text="نخبرك مع أول رسالة تصلك."><Link href={`/properties/${state}`} className={buttonClass({ fullWidth: true })}>شاهد إعلانك</Link></Done>
    </PageShell>
  );

  return (
    <PageShell title="ضع عقارك على الخريطة" lead="أربع خطوات قصيرة، والمعاينة أمامك تتغيّر معك.">
      <Split
        aside={
          <section aria-label="المعاينة" className="flex flex-1 flex-col overflow-hidden rounded-2xl border border-divider bg-surface md:rounded-3xl">
            <div className="relative min-h-60 flex-1">
              <img src={previews[0] ?? (PREVIEW[type?.slug ?? "apartment"] ? `/photos/${PREVIEW[type?.slug ?? "apartment"]}.webp` : propertyPhoto(0, type?.name_ar ?? ""))} alt="" className="absolute inset-0 h-full w-full object-cover" />
              <Tag className="absolute start-4 top-4 h-8.5 px-3.5 text-caption">هكذا يراه الباحثون</Tag>
            </div>
            <div className="px-6.5 pb-6 pt-5.5">
              <p className="text-price-md text-textPrimary">{form.price ? <><bdi>{formatNumber(Number(form.price))}</bdi> <span className="text-body font-medium text-textSecondary">{unit}</span></> : "السعر عند التواصل"}</p>
              <b className="mt-1 block text-title text-textPrimary">{form.title || name}</b>
              <span className="text-body text-textSecondary">{place || "اختر المدينة"}</span>
            </div>
          </section>
        }
      >
        <Panel className="flex-1">
          <PickTiles title="ما الذي تعرضه؟" cols={6} first={FIRST_TYPES} more="نوع آخر" value={String(type?.id ?? "")} onChange={(property_type) => { set({ property_type }); step(0); }} options={types.map((t) => ({ value: String(t.id), label: t.name_ar, Icon: typeIcon(t) }))} />
          <Tiles label="العرض" className="mt-2" options={[{ value: false, label: "للإيجار" }, { value: true, label: "للبيع" }]} value={sale} onChange={(v) => set({ offer_type: v ? "sale" : "rent_monthly" })} />
          <FieldGroup title="التفاصيل">
            {homes ? (
              <Grid cols={3} className="gap-2">
                <Stepper label="الغرف" value={rooms} onChange={(n) => set({ rooms: n ? String(n) : "" })} />
                <Stepper label="الحمّامات" value={Number(form.bathrooms) || 0} onChange={(n) => set({ bathrooms: n ? String(n) : "" })} />
                <Stepper label="الدور" value={Number(form.floor) || 0} onChange={(n) => set({ floor: String(n) })} />
              </Grid>
            ) : (
              <Input aria-label="المساحة" placeholder="المساحة" inputMode="decimal" endIcon={<span className="text-body text-textSecondary">م²</span>} value={form.area} onChange={(e) => set({ area: e.target.value.replace(/[^\d.]/g, "") })} />
            )}
          </FieldGroup>
          <FieldGroup title="السعر">
            <label className={cn(FIELD, "flex min-h-16 items-center gap-3 focus-within:border-primary")}>
              <input aria-label="السعر" inputMode="numeric" placeholder="اتركه فارغًا ليكون عند التواصل" value={form.price ? formatNumber(Number(form.price)) : ""} onChange={(e) => { set({ price: toEnglishDigits(e.target.value).replace(/\D/g, "") }); step(0); }}
                className="h-15 min-w-0 flex-1 border-0 bg-transparent p-0 text-amount outline-none placeholder:text-body placeholder:font-normal placeholder:text-textHint" />
              <span className="shrink-0 text-body text-textSecondary">{unit}</span>
            </label>
          </FieldGroup>
        </Panel>
      </Split>

      <Grid cols={2}>
        <PlacePanel title="أين يقع؟" note="حرّك الخريطة ليقف الدبوس على العقار." cityName={cityName} form={{ ...form, city }} set={(patch) => { set(patch); step(1); }} onPick={(p) => { setAt(p); step(1); }} />
        <Panel>
          <PanelTitle note="الأولى هي واجهة الإعلان.">الصور</PanelTitle>
          <PhotoGrid dropFirst dropTitle={photos.length ? "أضف صورًا أخرى" : "أضف صورًا"} dropNote={photos.length ? `بقي ${formatNumber(MAX_PHOTOS - photos.length)}` : "حتى 10 صور"} guides={SHOTS} max={MAX_PHOTOS} cols={2} className="mt-4" tile="h-35 md:h-42.5"
            photos={previews.map((src, i) => ({ key: i, src, main: i === 0 }))}
            onAdd={(files) => { trackVisitEvent("publish_images_added", { targetId: files.length }); step(2); setPhotos((p) => [...p, ...files].slice(0, MAX_PHOTOS)); }}
            onRemove={(key) => setPhotos((p) => p.filter((_, i) => i !== key))}
            onMain={(key) => setPhotos((p) => [p[Number(key)], ...p.filter((_, i) => i !== key)])} />
        </Panel>
      </Grid>

      <Split
        aside={
          <Panel className="flex-1">
            <PanelTitle>جاهز للنشر</PanelTitle>
            <p className="mb-5 mt-1 text-body text-textSecondary">النشر مجاني، وتوقفه متى شئت.</p>
            <Button variant="gold" size="lg" fullWidth loading={state === "busy"} onClick={submit}>انشر الإعلان</Button>
            <Button variant="soft" fullWidth className="mt-2.5" onClick={() => { keep(); toast.success("حُفظ على هذا الجهاز، وتجده هنا حين تعود. الصور تضيفها عند النشر."); }}>احفظه مسودة</Button>
            {whatsapp && <a href={`https://wa.me/${whatsapp}?text=${encodeURIComponent("مرحبًا، أريد نشر عقار على مسكني")}`} target="_blank" rel="noopener noreferrer" onClick={() => trackVisitEvent("publish_whatsapp_click")} className="mt-2 flex min-h-tap items-center justify-center text-body font-semibold text-primary hover:underline">أو أرسله على واتساب وننشره لك</a>}
          </Panel>
        }
      >
        <Panel className="flex-1">
          <PanelTitle>ما الذي يميّزه؟</PanelTitle>
          <Textarea className="mt-3" label="الوصف" placeholder="الماء، المدخل، الشارع، ما يهم الساكن…" rows={4} value={form.description} onChange={(e) => set({ description: e.target.value })}
            tools={form.description.trim().length >= 10
              ? <ImproveTextButton kind="property" text={form.description} onImprove={(description) => set({ description })} />
              : <SuggestDescriptionButton kind="property" title={form.title || name} fields={{ "السعر": form.price, "المساحة": form.area, "الغرف": form.rooms, "المكان": place }} onSuggest={(description) => set({ description })} />} />
          <PropertyMore form={{ ...form, currency }} set={set} title="العنوان والمساحة والمميزات والعملة ورقم التواصل">
            <Input label="عنوان الإعلان (اختياري)" placeholder={name} value={form.title} onChange={(e) => set({ title: e.target.value })} />
          </PropertyMore>
        </Panel>
      </Split>
    </PageShell>
  );
}
