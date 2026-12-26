"use client";

import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { ImproveTextButton } from "@/components/ai/ImproveTextButton";
import { SuggestDescriptionButton } from "@/components/ai/SuggestDescriptionButton";
import { PhotoPanel } from "@/components/cards/PhotoPanel";
import { MoreFields, PhotoDrop, PhotoThumb, Textarea } from "@/components/forms/fields";
import { FIRST_CATEGORIES, PickTiles, useServiceCategories } from "@/components/forms/PickTiles";
import { Grid, PageShell, Panel, PanelTitle, Split } from "@/components/layout/PageShell";
import { PageLoading } from "@/components/layout/PageState";
import Link from "@/components/nav/MarketLink";
import { Button } from "@/components/ui/Button";
import { buttonClass } from "@/components/ui/buttonClass";
import { Tiles } from "@/components/ui/Choice";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { Input } from "@/components/ui/Input";
import { PhoneField } from "@/components/ui/PhoneField";
import { Select } from "@/components/ui/Select";
import { Tag } from "@/components/ui/Tag";
import { useCity } from "@/context/CityContext";
import { api, getErrorMessage } from "@/lib/api";
import * as AppIcons from "@/lib/core/themes/app_icons";
import { endpoints as ep } from "@/lib/endpoints";
import { useRequireUser } from "@/lib/hooks/useRequireUser";
import { compressImage } from "@/lib/imageCompression";
import { getTradeIcon, servicePhoto } from "@/lib/serviceIcons";
import { countText } from "@/lib/utils";
import type { User } from "@/types";

interface PortfolioItem { id: number; title?: string; image: string }
interface MyService {
  id: number; title: string; category: { id: number; name_ar?: string } | number | null; description: string; video_url: string;
  experience_years: number | null; contact_phone: string; contact_whatsapp: string; cities: number[]; cities_names?: string[]; is_active?: boolean; portfolio?: PortfolioItem[];
}

const CRUMBS = [{ label: "حسابي", href: "/profile" }, { label: "خدماتي" }];
/** ما يقنع العميل من الصور، يظهر حتى تمتلئ أوّل أربع خانات. */
const SHOTS = [{ title: "قبل العمل", Icon: AppIcons.camera }, { title: "أثناء التنفيذ", Icon: AppIcons.sledgehammer }, { title: "بعد التسليم", Icon: AppIcons.key }];

export default function MyServicesPage() {
  const user = useRequireUser();
  const [services, setServices] = useState<MyService[] | null>(null);
  const [open, setOpen] = useState<number | "new">("new");

  const load = useCallback(async (show?: number) => {
    try {
      const { data } = await api.get<MyService[] | { results: MyService[] }>(ep.servicesMine);
      const list = Array.isArray(data) ? data : data.results ?? [];
      setServices(list);
      setOpen(show ?? list[0]?.id ?? "new");
    } catch (err) {
      toast.error(getErrorMessage(err));
      setServices([]);
    }
  }, []);
  useEffect(() => { if (user) load(); }, [user, load]);

  if (!user || !services) return <PageLoading title="نفتح خدماتك…" />;
  const service = services.find((s) => s.id === open) ?? null;
  return (
    <PageShell title="خدمتك كما يراها العملاء" lead={service ? "عدّلها هنا، ويظهر التغيير مباشرة." : "املأها مرّة واحدة، ويراك من يبحث عن مهنتك في مدينتك."} crumbs={CRUMBS}>
      {services.length > 0 && (services.length > 1 || open === "new") && (
        <Tiles label="خدماتي" cols={Math.min(services.length + 1, 4)} surface options={[...services.map((s) => ({ value: String(s.id), label: s.title })), { value: "new", label: "خدمة جديدة" }]} value={String(open)} onChange={(v) => setOpen(v === "new" ? "new" : Number(v))} />
      )}
      <ServiceEditor key={open} user={user} service={service} onSaved={load} onDeleted={() => load()} onAdd={services.length ? () => setOpen("new") : undefined} />
    </PageShell>
  );
}

function ServiceEditor({ user, service, onSaved, onDeleted, onAdd }: { user: User; service: MyService | null; onSaved: (id?: number) => void; onDeleted: () => void; onAdd?: () => void }) {
  const { cities, cityId } = useCity();
  const categories = useServiceCategories();
  const [form, setForm] = useState(() => ({
    title: service?.title ?? "", description: service?.description ?? "", video_url: service?.video_url ?? "",
    category: String((typeof service?.category === "object" ? service?.category?.id : service?.category) ?? ""),
    experience_years: service?.experience_years ? String(service.experience_years) : "",
    contact_phone: service?.contact_phone ?? user.phone ?? "", contact_whatsapp: service?.contact_whatsapp ?? "",
    cities: service?.cities ?? (cityId ? [Number(cityId)] : []),
  }));
  const [photos, setPhotos] = useState<PortfolioItem[]>(service?.portfolio ?? []);
  const [state, setState] = useState<"idle" | "busy" | "saved">("idle");
  const [uploading, setUploading] = useState(false);
  const [asking, setAsking] = useState(false);
  const set = (patch: Partial<typeof form>) => { setForm((f) => ({ ...f, ...patch })); setState("idle"); };

  const category = categories.find((c) => String(c.id) === form.category);
  // خدمة في بلد آخر: اسم مدينتها من الخدمة نفسها، فالقائمة لمدن السوق الحاليّ وحده.
  const cityName = (id: number) => cities.find((c) => c.id === id)?.name_ar ?? service?.cities_names?.[service.cities.indexOf(id)];
  const names = form.cities.map(cityName).filter(Boolean);
  const years = Number(form.experience_years) || 0;

  const save = async () => {
    if (!form.title.trim() || !form.category || !form.contact_phone.trim() || !form.cities.length) return void toast.error("اكتب اسم النشاط وتخصصه ورقم التواصل، واختر مدينة واحدة على الأقل");
    setState("busy");
    const body = { ...form, category: Number(form.category), experience_years: years };
    try {
      if (service) {
        await api.patch(ep.serviceUpdate(service.id), body);
        setState("saved");
      } else {
        const { data } = await api.post<{ id?: number }>(ep.serviceCreate, body);
        toast.success("نُشرت خدمتك");
        onSaved(data?.id);
      }
    } catch (err) {
      toast.error(getErrorMessage(err));
      setState("idle");
    }
  };
  const remove = async () => {
    if (!service) return;
    setState("busy");
    try {
      await api.delete(ep.serviceDelete(service.id));
      setAsking(false);
      onDeleted();
    } catch (err) {
      toast.error(getErrorMessage(err));
      setState("idle");
    }
  };
  const addPhotos = async (files: File[]) => {
    if (!service) return;
    setUploading(true);
    try {
      for (const file of files) {
        const body = new FormData();
        body.append("image", await compressImage(file));
        body.append("provider", String(service.id));
        const { data } = await api.post<PortfolioItem>(ep.portfolioAdd, body, { headers: { "Content-Type": "multipart/form-data" } });
        setPhotos((p) => [...p, data]);
      }
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setUploading(false);
    }
  };
  const removePhoto = async (id: number) => {
    try {
      await api.delete(ep.portfolioDelete(id));
      setPhotos((p) => p.filter((x) => x.id !== id));
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <>
      <Split
        aside={
          <PhotoPanel src={servicePhoto(category?.name_ar)} position="object-[50%_40%]">
            <div className="flex items-center justify-between gap-3">
              <b className="text-h3 text-textPrimary">{form.title || "اسم نشاطك"}</b>
              <Tag tone="warning">{!service ? "لم تُنشر بعد" : service.is_active === false ? "مخفيّة" : "معروضة"}</Tag>
            </div>
            <p className="text-body text-textSecondary">{[names[0], years ? `خبرة ${countText(years, ["سنة", "سنتين", "سنوات", "سنة"])}` : category?.name_ar].filter(Boolean).join("، ") || "اختر مدينتك وتخصصك"}</p>
            {service
              ? <Link href={`/services/${service.id}`} className={buttonClass({ variant: "soft", fullWidth: true, className: "mt-4" })}>كما يراها العميل</Link>
              : <Button variant="gold" fullWidth className="mt-4" loading={state === "busy"} onClick={save}>انشر خدمتك</Button>}
          </PhotoPanel>
        }
      >
        <Panel className="flex-1">
          {service ? (
            <div className="flex items-start justify-between gap-3">
              <PanelTitle>عدّل خدمتك</PanelTitle>
              {onAdd && <button type="button" onClick={onAdd} className="-my-1.5 min-h-tap shrink-0 text-body font-semibold text-primary hover:underline">خدمة أخرى</button>}
            </div>
          ) : (
            <PickTiles title="ما مهنتك؟" cols={8} small first={FIRST_CATEGORIES} more="تخصص آخر" value={form.category} onChange={(v) => set({ category: v })} options={categories.map((c) => ({ value: String(c.id), label: c.name_ar, Icon: getTradeIcon(c.icon) }))} />
          )}
          <Grid cols={2} className="mt-3.5 gap-3">
            <Input label="اسم النشاط" placeholder="مثال: مقاول بناء" value={form.title} onChange={(e) => set({ title: e.target.value })} />
            <Input label="سنوات الخبرة" inputMode="numeric" endIcon={<span className="text-caption text-textSecondary">سنة</span>} value={form.experience_years} onChange={(e) => set({ experience_years: e.target.value.replace(/\D/g, "").slice(0, 2) })} />
          </Grid>
          <Textarea className="mt-4" label="نبذة" placeholder="ماذا تنفّذ؟ وما الذي يميّز عملك؟" rows={5} value={form.description} onChange={(e) => set({ description: e.target.value })}
            tools={form.description.trim().length >= 10
              ? <ImproveTextButton kind="service" text={form.description} onImprove={(description) => set({ description })} />
              : <SuggestDescriptionButton kind="service" title={form.title} onSuggest={(description) => set({ description })} />} />
          <MoreFields title={service ? "التخصص والمدن ورقم التواصل" : "المدن ورقم التواصل"} open={!service || undefined}>
            {service && <Select label="التخصص" options={categories.map((c) => ({ value: c.id, label: c.name_ar }))} value={form.category} onChange={(e) => set({ category: e.target.value })} />}
            <div>
              <Select label="مدن العمل" options={[{ value: "", label: "أضف مدينة" }, ...cities.filter((c) => !form.cities.includes(c.id)).map((c) => ({ value: c.id, label: c.name_ar }))]} value="" onChange={(e) => e.target.value && set({ cities: [...form.cities, Number(e.target.value)] })} />
              <div className="mt-2 flex flex-wrap gap-2">
                {form.cities.map((id) => (
                  <button key={id} type="button" aria-label={`احذف ${cityName(id) ?? "المدينة"}`} onClick={() => set({ cities: form.cities.filter((c) => c !== id) })} className="inline-flex min-h-tap items-center gap-1.5 rounded-full bg-background px-4 text-body font-semibold text-textPrimary hover:bg-primary-100">
                    {cityName(id) ?? "مدينة أخرى"} <AppIcons.closeCircle className="h-4.5 w-4.5" />
                  </button>
                ))}
              </div>
            </div>
            <PhoneField label="رقم التواصل" value={form.contact_phone} onChange={(contact_phone) => set({ contact_phone })} />
            <PhoneField label="واتساب (اختياري)" value={form.contact_whatsapp} onChange={(contact_whatsapp) => set({ contact_whatsapp })} />
            <Input label="رابط فيديو يوتيوب (اختياري)" dir="ltr" placeholder="https://youtu.be/…" value={form.video_url} onChange={(e) => set({ video_url: e.target.value })} />
          </MoreFields>
          {service && (
            <div className="mt-4.5 flex flex-wrap items-center justify-between gap-3">
              <Button variant="gold" className="min-w-55" loading={state === "busy"} onClick={save}>{state === "saved" ? "حُفظت التعديلات" : "حفظ التعديلات"}</Button>
              <button type="button" onClick={() => setAsking(true)} className="min-h-tap text-body font-semibold text-danger hover:underline">احذف الخدمة</button>
            </div>
          )}
        </Panel>
      </Split>

      {service && (
        <Panel>
          <PanelTitle note="الصور أول ما ينظر إليه العميل.">معرض الأعمال</PanelTitle>
          <Grid cols={4} className="mt-4 gap-3">
            {photos.map((p) => <PhotoThumb key={p.id} src={p.image} alt={p.title ?? "من أعمالي"} onRemove={() => removePhoto(p.id)} className="h-47.5" />)}
            <PhotoDrop multiple busy={uploading} title={photos.length ? "أضف صورة أخرى" : "أضف أول صورة"} note="من عمل أنجزته" onFiles={addPhotos} className="h-47.5" />
            {SHOTS.slice(photos.length).map((s) => <PhotoDrop key={s.title} title={s.title} Icon={s.Icon} onFiles={addPhotos} className="h-47.5 opacity-75" />)}
          </Grid>
        </Panel>
      )}
      <ConfirmDialog open={asking} title="احذف الخدمة" message={`تُحذف «${service?.title}» وصورها وتقييماتها، ولا تعود.`} confirmLabel="احذفها" variant="danger" loading={state === "busy"} onConfirm={remove} onCancel={() => setAsking(false)} />
    </>
  );
}
