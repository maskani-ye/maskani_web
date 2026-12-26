"use client";

import { useMemo, useState } from "react";
import { toast } from "sonner";
import { PhotoPanel } from "@/components/cards/PhotoPanel";
import { MoreFields, PhotoDrop, PhotoThumb, Textarea } from "@/components/forms/fields";
import { PickTiles } from "@/components/forms/PickTiles";
import { Grid, PageShell, Panel, Split } from "@/components/layout/PageShell";
import Link from "@/components/nav/MarketLink";
import { RulesBand } from "@/components/reports/RulesBand";
import { Button } from "@/components/ui/Button";
import { buttonClass } from "@/components/ui/buttonClass";
import { Done } from "@/components/ui/Done";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { useAuthGate } from "@/context/AuthGate";
import { useCity } from "@/context/CityContext";
import { api, getErrorMessage } from "@/lib/api";
import * as AppIcons from "@/lib/core/themes/app_icons";
import { compressImages } from "@/lib/imageCompression";
import type { FraudType } from "@/types";

/** الأربعة الأولى أكثر ما يقع، والبقية بزرّ «نوع آخر» */
const KINDS = [
  { value: "deposit_theft", label: "سرقة عربون", Icon: AppIcons.dangerTriangle },
  { value: "fake_photos", label: "صور كاذبة", Icon: AppIcons.camera },
  { value: "fake_owner", label: "انتحال مالك", Icon: AppIcons.userBlock },
  { value: "forged_documents", label: "وثائق مزوّرة", Icon: AppIcons.documentText },
  { value: "fake_property", label: "عقار وهمي", Icon: AppIcons.home2 },
  { value: "double_rent", label: "تأجير مزدوج", Icon: AppIcons.key },
  { value: "scam", label: "احتيال آخر", Icon: AppIcons.shieldWarning },
  { value: "other", label: "غير ذلك", Icon: AppIcons.widget },
] satisfies { value: FraudType; label: string; Icon: unknown }[];
const PHOTOS = 5;

export default function CreateFraudReportPage() {
  const { requireAuth } = useAuthGate();
  const { cityId, cities } = useCity();
  const [form, setForm] = useState({ fraud_type: "deposit_theft", title: "", details: "", accused_name: "", accused_phone: "", accused_profile_link: "" });
  const [city, setCity] = useState<string | null>(null);
  const [photos, setPhotos] = useState<File[]>([]);
  const [sure, setSure] = useState(false);
  const [state, setState] = useState<"idle" | "busy" | "sent">("idle");
  const previews = useMemo(() => photos.map((f) => URL.createObjectURL(f)), [photos]);
  const field = (k: keyof typeof form) => ({ value: form[k], onChange: (e: { target: { value: string } }) => setForm((f) => ({ ...f, [k]: e.target.value })) });

  const send = async () => {
    setState("busy");
    try {
      const body = new FormData();
      Object.entries({ ...form, city: city ?? cityId }).forEach(([k, v]) => { if (v) body.append(k, v); });
      (await compressImages(photos)).forEach((f) => body.append("images", f));
      await api.post("/reports/create/", body, { headers: { "Content-Type": "multipart/form-data" } });
      setState("sent");
    } catch (err) {
      toast.error(getErrorMessage(err));
      setState("idle");
    }
  };
  const submit = () => {
    if (!form.title.trim() || !form.details.trim()) return void toast.error("اكتب ما حدث باختصار، ثم تفاصيله");
    if (!form.accused_name.trim()) return void toast.error("اكتب اسم المُبلَّغ عنه كما عرّف نفسه");
    if (!sure) return void toast.error("أكّد أن ما كتبته صحيح حسب علمك");
    if (requireAuth(() => { void send(); })) void send();
  };

  return (
    <PageShell title="نبّه غيرك قبل أن يقع" lead="اكتب ما حدث لك فعلًا، والمجتمع يصوّت عليه." crumbs={[{ label: "البلاغات", href: "/reports" }, { label: "رفع بلاغ" }]}>
      {state === "sent" ? (
        <Done title="وصل بلاغك" text="نراجعه أولًا، ثم يراه المجتمع ويصوّت عليه. شكرًا لأنك نبّهت غيرك."><Link href="/reports" className={buttonClass({ fullWidth: true })}>عودة إلى البلاغات</Link></Done>
      ) : (
        <>
          <Split
            aside={
              <PhotoPanel dark photo="plans">
                <h2 className="text-h2">قبل أن ترسل</h2>
                <p className="mb-2.5 mt-1.5 text-body text-onDark">يقرأ بلاغك كل من يبحث عن بيت، فاكتب ما حدث لك أنت.</p>
                <button type="button" role="checkbox" aria-checked={sure} onClick={() => setSure((v) => !v)} className="flex min-h-13 items-center gap-3 text-start text-body">
                  <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-check border-1.5 border-onPrimary text-gold">{sure && <AppIcons.checkCircle weight="Bold" className="h-6 w-6" />}</span>
                  ما كتبته صحيح حسب علمي
                </button>
                <Button variant="gold" size="lg" fullWidth className="mt-3.5" loading={state === "busy"} onClick={submit}>إرسال البلاغ</Button>
              </PhotoPanel>
            }
          >
            <Panel className="flex-1">
              <PickTiles title="ماذا حدث؟" cols={4} pairs first={4} more="نوع آخر" options={KINDS} value={form.fraud_type} onChange={(fraud_type) => setForm((f) => ({ ...f, fraud_type }))} />
              <Grid cols={2} className="mt-5 gap-4">
                <div>
                  <Input label="باختصار" placeholder="مثال: أخذ العربون ثم أغلق هاتفه" {...field("title")} />
                  <Textarea className="mt-4" label="التفاصيل" placeholder="متى؟ أين؟ كم دفعت؟" rows={6} {...field("details")} />
                </div>
                <div className="flex flex-col gap-4">
                  <Input label="اسم المُبلَّغ عنه" placeholder="كما عرّف نفسه" startIcon={<AppIcons.user className="h-5 w-5 text-textHint" />} {...field("accused_name")} />
                  <Input label="رقمه (اختياري)" type="tel" placeholder="7XX XXX XXX" startIcon={<AppIcons.phone className="h-5 w-5 text-textHint" />} {...field("accused_phone")} />
                  {previews.length > 0 && (
                    <div className="grid grid-cols-3 gap-2">{previews.map((src, i) => <PhotoThumb key={src} src={src} alt={`دليل ${i + 1}`} onRemove={() => setPhotos((p) => p.filter((_, j) => j !== i))} className="h-23" />)}</div>
                  )}
                  {photos.length < PHOTOS && <PhotoDrop multiple title={photos.length ? "أضف صورة أخرى" : "أضف أدلة، حتى 5 صور"} note="محادثات، إيصالات، أو صورة الإعلان" onFiles={(f) => setPhotos((p) => [...p, ...f].slice(0, PHOTOS))} className="min-h-27.5 flex-1" />}
                </div>
              </Grid>
              <MoreFields title="المدينة ورابط الإعلان">
                <Select label="المدينة" placeholder="بلا مدينة" options={cities.map((c) => ({ value: c.id, label: c.name_ar }))} value={city ?? cityId} onChange={(e) => setCity(e.target.value)} />
                <Input label="رابط العقار أو الحساب (اختياري)" dir="ltr" placeholder="https://" {...field("accused_profile_link")} />
              </MoreFields>
            </Panel>
          </Split>
          <RulesBand />
        </>
      )}
    </PageShell>
  );
}
