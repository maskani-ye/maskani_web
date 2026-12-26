"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { ImproveTextButton } from "@/components/ai/ImproveTextButton";
import { SuggestDescriptionButton } from "@/components/ai/SuggestDescriptionButton";
import { ZoneMap } from "@/components/cards/shell";
import { Budget, budgetMax, FieldGroup, Textarea } from "@/components/forms/fields";
import { FIRST_TYPES, PickTiles, typeIcon, usePropertyTypes } from "@/components/forms/PickTiles";
import { PostingFields, usePosting } from "@/components/forms/PostingFields";
import { Grid, PageShell, Panel, Split } from "@/components/layout/PageShell";
import Link from "@/components/nav/MarketLink";
import { Button } from "@/components/ui/Button";
import { buttonClass } from "@/components/ui/buttonClass";
import { Tiles } from "@/components/ui/Choice";
import { Done } from "@/components/ui/Done";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { useAuthGate } from "@/context/AuthGate";
import { api, getErrorMessage } from "@/lib/api";
import * as AppIcons from "@/lib/core/themes/app_icons";
import { CURRENCY_SYMBOLS, formatNumber } from "@/lib/utils";

const ANY = "any";
/** ما يُسكن وحده تُعدّ غرفه */
const HOMES = ["apartment", "house", "rooms", "building", ANY];
const ROOMS = ["", "غرفة", "غرفتين", "3 غرف", "4 غرف", "5 غرف فأكثر"];
const PERIODS = [{ value: "rent_monthly", label: "إيجار شهري" }, { value: "rent_yearly", label: "إيجار سنوي" }, { value: "rent_daily", label: "إيجار يومي" }];
const DAYS = [{ value: 7, label: "أسبوع" }, { value: 14, label: "أسبوعان" }, { value: 30, label: "شهر" }, { value: 60, label: "شهران" }, { value: 90, label: "ثلاثة أشهر" }];

export default function CreateRequestPage() {
  const { requireAuth } = useAuthGate();
  const posting = usePosting();
  const types = usePropertyTypes();
  const [type, setType] = useState("apartment");
  const [buy, setBuy] = useState(false);
  const [period, setPeriod] = useState("rent_monthly");
  const [budget, setBudget] = useState<string | null>(null);
  const [rooms, setRooms] = useState(2);
  const [hood, setHood] = useState("");
  const [specs, setSpecs] = useState("");
  const [days, setDays] = useState(30);
  const [state, setState] = useState<"idle" | "busy" | number | "sent">("idle");

  // من صفحة حيٍّ لا عقار فيه يصل اسم الحيّ في الرابط.
  useEffect(() => { setHood(new URLSearchParams(window.location.search).get("neighborhood") ?? ""); }, []);

  const offer = buy ? "sale" : period;
  const homes = HOMES.includes(type);
  const max = budget ?? String(budgetMax(posting.currency, offer) / 5);
  const typeName = types.find((t) => t.slug === type)?.name_ar ?? (type === ANY ? "أي عقار" : "شقة");
  const title = [typeName, homes && type !== ANY ? ROOMS[rooms] : "", buy ? "للشراء" : "للإيجار"].filter(Boolean).join(" ");

  const send = async () => {
    setState("busy");
    try {
      const { data } = await api.post("/requests/create/", {
        property_type: type, offer_type: offer, city: Number(posting.city), currency: posting.currency, duration_days: days,
        ...(hood && { neighborhood: hood }), ...(Number(max) > 0 && { budget_max: max }), ...(homes && { rooms_needed: rooms }),
        ...(specs && { additional_specs: specs }), ...(posting.video && { video_url: posting.video }), ...(posting.phone && { contact_phone: posting.phone }),
      });
      setState(data?.id ?? "sent");
    } catch (err) {
      toast.error(getErrorMessage(err));
      setState("idle");
    }
  };
  // ⚠️ لا بوّابة دخول عند الفتح: يملأ أوّلًا، ويُطلب الدخول عند النشر وحده.
  const submit = () => {
    if (!posting.city) return void toast.error("اختر المدينة");
    if (requireAuth(() => { void send(); })) void send();
  };
  const done = typeof state === "number" || state === "sent";

  return (
    <PageShell title="اكتب ما تبحث عنه" lead="يراه أصحاب العقارات في مدينتك، ويرسلون لك ما يناسبك." crumbs={[{ label: "الطلبات", href: "/requests" }, { label: "طلب جديد" }]}>
      {done ? (
        <Done title="وصل طلبك إلى الملّاك" text="نخبرك فور وصول أول عرض، وتغلق الطلب متى شئت.">
          <Link href={typeof state === "number" ? `/requests/${state}` : "/requests"} className={buttonClass({ fullWidth: true })}>تابع طلبي</Link>
        </Done>
      ) : (
        <Split
          aside={
            <section className="flex flex-1 flex-col overflow-hidden rounded-2xl border border-divider bg-surface md:rounded-3xl">
              <ZoneMap seed={1} large className="min-h-60 flex-1" />
              <div className="p-6.5">
                <p className="text-caption font-semibold text-textSecondary">طلبك كما يراه الملّاك</p>
                <h2 className="mt-1.5 text-h2 text-textPrimary">{title}</h2>
                <p className="text-body text-textSecondary">{[hood, posting.cityName].filter(Boolean).join("، ") || "اختر المدينة"}</p>
                <p className="mb-5 mt-4 flex items-baseline justify-between gap-3 border-t border-divider pt-4">
                  <span className="text-body text-textSecondary">{Number(max) ? "حتى" : "السعر"}</span>
                  {Number(max) ? <b className="text-figure text-textPrimary"><bdi>{formatNumber(Number(max))}</bdi> <span className="text-caption font-medium">{CURRENCY_SYMBOLS[posting.currency] ?? posting.currency}</span></b> : <b className="text-title text-textPrimary">قابل للتفاوض</b>}
                </p>
                <Button variant="gold" size="lg" fullWidth loading={state === "busy"} onClick={submit}>نشر الطلب</Button>
              </div>
            </section>
          }
        >
          <Panel className="flex-1">
            <PickTiles title="ماذا تبحث عنه؟" cols={6} first={FIRST_TYPES} more="نوع آخر" value={type} onChange={setType}
              options={[...types.map((t) => ({ value: t.slug, label: t.name_ar, Icon: typeIcon(t) })), ...(types.length ? [{ value: ANY, label: "أي نوع", Icon: AppIcons.widget }] : [])]} />
            <Tiles label="الغرض" className="mt-2" options={[{ value: false, label: "إيجار" }, { value: true, label: "شراء" }]} value={buy} onChange={(v) => { setBuy(v); setBudget(null); }} />
            <FieldGroup title="أعلى ما تدفعه"><Budget label="أعلى ما تدفعه" value={max} onChange={setBudget} currency={posting.currency} kind={offer} /></FieldGroup>
            <Grid cols={2} className="mt-3.5 gap-4 [&>:only-child]:md:col-span-2">
              {homes && <FieldGroup title="أقل عدد غرف" className="mt-0"><Tiles label="أقل عدد غرف" options={[1, 2, 3, 4, 5].map((n) => ({ value: n, label: n === 5 ? "5+" : String(n) }))} value={rooms} onChange={setRooms} /></FieldGroup>}
              <FieldGroup title="الحي المفضّل (اختياري)" className="mt-0"><Input aria-label="الحي المفضّل" placeholder="مثال: الظهار" startIcon={<AppIcons.mapPoint className="h-5 w-5 text-textHint" />} value={hood} onChange={(e) => setHood(e.target.value)} /></FieldGroup>
            </Grid>
            <Textarea className="mt-5" label="ما الذي لا تتنازل عنه؟" placeholder="موقف سيارة، دور أول، ماء مستمر…" rows={3} value={specs} onChange={(e) => setSpecs(e.target.value)}
              tools={specs.trim().length >= 10
                ? <ImproveTextButton kind="request" text={specs} onImprove={setSpecs} />
                : <SuggestDescriptionButton kind="request" title={title} fields={{ "النوع": typeName, "العرض": offer, "الحي": hood }} onSuggest={setSpecs} />} />
            <PostingFields posting={posting} title="المدينة والعملة والمدّة ورقم التواصل">
              {!buy && <Select label="مدّة الإيجار" options={PERIODS} value={period} onChange={(e) => { setPeriod(e.target.value); setBudget(null); }} />}
              <Select label="يبقى الطلب منشورًا" options={DAYS} value={days} onChange={(e) => setDays(Number(e.target.value))} />
            </PostingFields>
          </Panel>
        </Split>
      )}
    </PageShell>
  );
}
