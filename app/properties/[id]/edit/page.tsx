"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { toast } from "sonner";
import { ImproveTextButton } from "@/components/ai/ImproveTextButton";
import { SuggestDescriptionButton } from "@/components/ai/SuggestDescriptionButton";
import { Stepper, Textarea } from "@/components/forms/fields";
import { PhotoGrid } from "@/components/forms/PhotoGrid";
import { usePropertyTypes } from "@/components/forms/PickTiles";
import { Grid, PageShell, Panel, PanelTitle, Split } from "@/components/layout/PageShell";
import { PageLoading, PageMissing } from "@/components/layout/PageState";
import type { LatLng } from "@/components/map/PinMap";
import Link from "@/components/nav/MarketLink";
import { PlacePanel, PropertyMore } from "@/components/properties/PropertyFields";
import { Button } from "@/components/ui/Button";
import { buttonClass } from "@/components/ui/buttonClass";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { Input } from "@/components/ui/Input";
import { MoneyInput } from "@/components/ui/MoneyInput";
import { Select } from "@/components/ui/Select";
import { api, getErrorMessage } from "@/lib/api";
import * as AppIcons from "@/lib/core/themes/app_icons";
import { useRequireUser } from "@/lib/hooks/useRequireUser";
import { compressImage } from "@/lib/imageCompression";
import { buildPropertyPatch, formOf, type PropertyFormState } from "@/lib/propertyForm";
import { cn, CURRENCY_SYMBOLS } from "@/lib/utils";
import type { Property, PropertyImage } from "@/types";

const PRICE: Record<string, string> = { sale: "سعر البيع", rent_monthly: "السعر الشهري", rent_yearly: "السعر السنوي", rent_daily: "السعر اليومي" };
const ownerOf = (p: Property) => { const u = p.user as unknown; return u && typeof u === "object" ? (u as { id: number }).id : u; };

export default function EditPropertyPage() {
  const { id } = useParams<{ id: string }>();
  const user = useRequireUser();
  const [property, setProperty] = useState<Property | null | undefined>();
  useEffect(() => { if (user) api.get<Property>(`/properties/${id}/`).then((r) => setProperty(r.data)).catch(() => setProperty(null)); }, [id, user]);

  if (!user || property === undefined) return <PageLoading title="نفتح إعلانك…" />;
  if (!property) return <PageMissing title="العقار غير موجود" text="ربما حُذف، أو تغيّر رابطه." href="/profile" label="حسابي" />;
  if (ownerOf(property) !== user.id) return <PageMissing title="هذا العقار لغيرك" text="يعدّل الإعلان صاحبه وحده." href={`/properties/${id}`} label="شاهد العقار" />;
  return <Editor property={property} />;
}

function Editor({ property }: { property: Property }) {
  const router = useRouter();
  const url = `/properties/${property.id}`;
  const types = usePropertyTypes();
  const [form, setForm] = useState<PropertyFormState>(() => formOf(property));
  const [images, setImages] = useState<PropertyImage[]>(property.images ?? []);
  const [at, setAt] = useState<LatLng | null>(null);
  const [busy, setBusy] = useState<"save" | "upload" | "delete" | null>(null);
  const [saved, setSaved] = useState(false);
  const [asking, setAsking] = useState(false);
  const set = (patch: Partial<PropertyFormState>) => { setForm((f) => ({ ...f, ...patch })); setSaved(false); };
  const lat = Number(property.latitude), lng = Number(property.longitude);

  const run = async (kind: NonNullable<typeof busy>, job: () => Promise<unknown>) => {
    setBusy(kind);
    try { await job(); } catch (err) { toast.error(getErrorMessage(err)); } finally { setBusy(null); }
  };
  const save = () => run("save", async () => {
    await api.patch(`${url}/update/`, { ...buildPropertyPatch(form), ...(at && { latitude: at.lat.toFixed(6), longitude: at.lng.toFixed(6) }) });
    setSaved(true);
  });
  const addImages = (files: File[]) => run("upload", async () => {
    for (const file of files) {
      const body = new FormData();
      body.append("images", await compressImage(file));
      const { data } = await api.post<PropertyImage[] | PropertyImage>(`${url}/images/add/`, body, { headers: { "Content-Type": "multipart/form-data" } });
      setImages((p) => [...p, ...(Array.isArray(data) ? data : [data])]);
    }
  });

  return (
    <PageShell title={form.title || property.title} lead={[form.address || form.neighborhood, property.city_name].filter(Boolean).join("، ")} crumbs={[{ label: "حسابي", href: "/profile" }, { label: "تعديل عقار" }]}>
      <Split
        aside={
          <Panel className="flex flex-1 flex-col">
            <PanelTitle>حالة العقار</PanelTitle>
            <div role="group" aria-label="حالة العقار" className="mb-5 mt-4 flex flex-1 flex-col gap-2">
              {[["available", "متاح"], ["reserved", "محجوز"], ["sold_rented", form.offer_type === "sale" ? "تم بيعه" : "تم تأجيره"]].map(([value, label]) => (
                <button key={value} type="button" aria-pressed={form.status === value} onClick={() => set({ status: value })}
                  className={cn("min-h-14 flex-1 rounded-card text-body font-semibold transition-colors", form.status === value ? "bg-primary text-onPrimary" : "bg-background text-textPrimary hover:bg-primary-100")}>{label}</button>
              ))}
            </div>
            <Button variant="gold" fullWidth loading={busy === "save"} onClick={save}>{saved ? "حُفظت التعديلات" : "حفظ التعديلات"}</Button>
            <Link href={url} className={buttonClass({ variant: "soft", fullWidth: true, className: "mt-2.5" })}>كما يراه الباحثون</Link>
            <button type="button" onClick={() => setAsking(true)} className="-mb-2 mt-2 inline-flex min-h-tap items-center gap-2 self-center text-body text-danger hover:underline"><AppIcons.trashBinTrash className="h-5 w-5" /> حذف العقار</button>
          </Panel>
        }
      >
        <Panel className="flex-1">
          <PanelTitle>الإعلان</PanelTitle>
          <Grid cols={2} className="mt-3.5 gap-3">
            <Input label="عنوان الإعلان" value={form.title} onChange={(e) => set({ title: e.target.value })} />
            <MoneyInput label={PRICE[form.offer_type] ?? "السعر"} hint={false} placeholder="السعر عند التواصل" symbol={CURRENCY_SYMBOLS[form.currency] ?? form.currency} value={form.price} onChange={(price) => set({ price })} />
          </Grid>
          <Textarea className="mt-4" label="الوصف" rows={5} value={form.description} onChange={(e) => set({ description: e.target.value })}
            tools={form.description.trim().length >= 10
              ? <ImproveTextButton kind="property" text={form.description} onImprove={(description) => set({ description })} />
              : <SuggestDescriptionButton kind="property" title={form.title} fields={{ "المساحة": form.area, "الغرف": form.rooms }} onSuggest={(description) => set({ description })} />} />
          <PropertyMore form={form} set={set} title="النوع والغرف والمساحة والمميزات ورقم التواصل">
            <Select label="نوع العقار" options={types.map((t) => ({ value: t.id, label: t.name_ar }))} value={form.property_type} onChange={(e) => set({ property_type: e.target.value })} />
            <Select label="العرض" options={[{ value: "sale", label: "للبيع" }, { value: "rent", label: "للإيجار" }]} value={form.offer_type === "sale" ? "sale" : "rent"} onChange={(e) => set({ offer_type: e.target.value === "sale" ? "sale" : "rent_monthly" })} />
            <Stepper label="الغرف" value={Number(form.rooms) || 0} onChange={(n) => set({ rooms: n ? String(n) : "" })} />
            <Stepper label="الحمّامات" value={Number(form.bathrooms) || 0} onChange={(n) => set({ bathrooms: n ? String(n) : "" })} />
            <Stepper label="الدور" value={Number(form.floor) || 0} onChange={(n) => set({ floor: String(n) })} />
            <Stepper label="أدوار المبنى" value={Number(form.total_floors) || 0} onChange={(n) => set({ total_floors: n ? String(n) : "" })} />
          </PropertyMore>
        </Panel>
      </Split>

      <Grid cols={2}>
        <Panel>
          <PanelTitle>الصور</PanelTitle>
          <PhotoGrid busy={busy === "upload"} dropTitle="أضف صورة" max={99} cols={3} className="mt-4" tile="h-37.5" photos={images.map((i) => ({ key: i.id, src: i.image, main: i.is_main }))} onAdd={addImages}
            onRemove={(key) => run("upload", async () => { await api.delete(`${url}/images/${key}/delete/`); setImages((p) => p.filter((i) => i.id !== key)); })}
            onMain={(key) => run("upload", async () => { await api.post(`${url}/images/${key}/set-main/`); setImages((p) => p.map((i) => ({ ...i, is_main: i.id === key }))); })} />
        </Panel>
        <PlacePanel title="الموقع" cityName={form.city === String(property.city) ? property.city_name : undefined} form={form} set={set} initial={lat && lng ? { lat, lng } : null} onPick={(p) => { setAt(p); setSaved(false); }} />
      </Grid>
      <ConfirmDialog open={asking} title="احذف العقار" message={`يختفي «${property.title}» من مسكني، ولا يعود.`} confirmLabel="احذفه" variant="danger" loading={busy === "delete"} onCancel={() => setAsking(false)}
        onConfirm={() => run("delete", async () => { await api.delete(`${url}/delete/`); toast.success("حُذف العقار"); router.push("/profile"); })} />
    </PageShell>
  );
}
