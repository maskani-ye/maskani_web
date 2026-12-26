"use client";

import { useMemo, useState } from "react";
import { toast } from "sonner";
import { ImproveTextButton } from "@/components/ai/ImproveTextButton";
import { SuggestDescriptionButton } from "@/components/ai/SuggestDescriptionButton";
import { PhotoPanel } from "@/components/cards/PhotoPanel";
import { Budget, budgetMax, FieldGroup, PhotoDrop, PhotoThumb, Textarea } from "@/components/forms/fields";
import { FIRST_CATEGORIES, PickTiles, useServiceCategories } from "@/components/forms/PickTiles";
import { PostingFields, usePosting } from "@/components/forms/PostingFields";
import { Grid, PageShell, Panel, PanelTitle, Split } from "@/components/layout/PageShell";
import Link from "@/components/nav/MarketLink";
import { Button } from "@/components/ui/Button";
import { buttonClass } from "@/components/ui/buttonClass";
import { Tiles } from "@/components/ui/Choice";
import { Done } from "@/components/ui/Done";
import { FIELD_LABEL } from "@/components/ui/field";
import { Input } from "@/components/ui/Input";
import { useAuthGate } from "@/context/AuthGate";
import { api, getErrorMessage } from "@/lib/api";
import * as AppIcons from "@/lib/core/themes/app_icons";
import { compressImage } from "@/lib/imageCompression";
import { getTradeIcon } from "@/lib/serviceIcons";

/** متى يحتاجه، وهي مدّة بقاء الطلب مفتوحًا بالأيام. */
const WHEN = [{ value: 1, label: "اليوم" }, { value: 7, label: "هذا الأسبوع" }, { value: 30, label: "لا أستعجل" }];

export default function CreateJobPage() {
  const { requireAuth } = useAuthGate();
  const posting = usePosting();
  const categories = useServiceCategories();
  const [category, setCategory] = useState("");
  const [title, setTitle] = useState("");
  const [about, setAbout] = useState("");
  const [photo, setPhoto] = useState<File | null>(null);
  const [days, setDays] = useState(1);
  const [budget, setBudget] = useState<string | null>(null);
  const [state, setState] = useState<"idle" | "busy" | number>("idle");
  const preview = useMemo(() => photo && URL.createObjectURL(photo), [photo]);
  const max = budget ?? String(budgetMax(posting.currency, "job") / 8);

  const send = async () => {
    setState("busy");
    try {
      const body = new FormData();
      const fields = { category, title, description: about, city: posting.city, currency: posting.currency, duration_days: String(days), contact_phone: posting.phone, video_url: posting.video, budget_max: Number(max) > 0 ? max : "" };
      Object.entries(fields).forEach(([k, v]) => { if (v) body.append(k, v); });
      if (photo) body.append("image", await compressImage(photo));
      const { data } = await api.post<{ id: number }>("/jobs/create/", body, { headers: { "Content-Type": "multipart/form-data" } });
      setState(data.id);
    } catch (err) {
      toast.error(getErrorMessage(err));
      setState("idle");
    }
  };
  const submit = () => {
    if (!category) return void toast.error("اختر من تحتاج");
    if (!title.trim() || !about.trim()) return void toast.error("اكتب العنوان والتفاصيل");
    if (!posting.city) return void toast.error("اختر المدينة");
    if (requireAuth(() => { void send(); })) void send();
  };

  return (
    <PageShell title="صف العمل، وتصلك العروض" lead="تختار أنت من ينفّذ، بعد أن ترى السعر." crumbs={[{ label: "الطلبات", href: "/requests" }, { label: "اطلب خدمة" }]}>
      {typeof state === "number" ? (
        <Done title="نُشر طلبك" text="يصلك إشعار مع كل عرض، وتختار أنت من ينفّذ."><Link href={`/jobs/${state}`} className={buttonClass({ fullWidth: true })}>تابع طلبي</Link></Done>
      ) : (
        <Split
          aside={
            <PhotoPanel photo="worker">
              <PanelTitle>أعلى ما تدفعه</PanelTitle>
              <div className="mt-3"><Budget label="أعلى ما تدفعه" value={max} onChange={setBudget} currency={posting.currency} kind="job" /></div>
              <Button variant="gold" size="lg" fullWidth className="mt-4" loading={state === "busy"} onClick={submit}>نشر الطلب</Button>
            </PhotoPanel>
          }
        >
          <Panel className="flex-1">
            <PickTiles title="من تحتاج؟" cols={8} small first={FIRST_CATEGORIES} more="تخصص آخر" value={category} onChange={setCategory}
              options={categories.map((c) => ({ value: String(c.id), label: c.name_ar, Icon: getTradeIcon(c.icon) }))} />
            <Grid cols={2} className="mt-5.5 gap-4">
              <div>
                <Input label="العنوان" placeholder="مثال: إصلاح تسريب في الحمّام" value={title} onChange={(e) => setTitle(e.target.value)} />
                <Textarea className="mt-4" label="التفاصيل" placeholder="متى ظهرت المشكلة؟ وأين؟" rows={4} value={about} onChange={(e) => setAbout(e.target.value)}
                  tools={about.trim().length >= 10
                    ? <ImproveTextButton kind="job" text={about} onImprove={setAbout} />
                    : <SuggestDescriptionButton kind="job" title={title} fields={{ "المدينة": posting.cityName }} onSuggest={setAbout} />} />
              </div>
              <div className="flex flex-col">
                <p className={`${FIELD_LABEL} mb-1.5`}>صورة المشكلة</p>
                {preview
                  ? <PhotoThumb src={preview} alt="صورة المشكلة" onRemove={() => setPhoto(null)} className="min-h-45 flex-1" />
                  : <PhotoDrop title="صوّر المشكلة" note="صورة واحدة تغني عن شرح طويل" Icon={AppIcons.camera} onFiles={([f]) => setPhoto(f)} className="min-h-45 flex-1" />}
              </div>
            </Grid>
            <FieldGroup title="متى تحتاجه؟"><Tiles label="متى تحتاجه؟" options={WHEN} value={days} onChange={setDays} /></FieldGroup>
            <PostingFields posting={posting} title="المدينة والعملة ورقم التواصل" />
          </Panel>
        </Split>
      )}
    </PageShell>
  );
}
