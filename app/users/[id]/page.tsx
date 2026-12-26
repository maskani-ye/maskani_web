"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { toast } from "sonner";
import { ProfileHead } from "@/components/account/ProfileHead";
import { AddTile } from "@/components/cards/AddTile";
import { ReviewCard } from "@/components/cards/ReviewCard";
import { StarInput, Textarea } from "@/components/forms/fields";
import { Grid, PageShell, Panel, PanelTitle, Section, Split } from "@/components/layout/PageShell";
import { PageLoading, PageMissing } from "@/components/layout/PageState";
import Link from "@/components/nav/MarketLink";
import { PropertyCard } from "@/components/properties/PropertyCard";
import { Button } from "@/components/ui/Button";
import { buttonClass } from "@/components/ui/buttonClass";
import { Tiles } from "@/components/ui/Choice";
import { Dialog } from "@/components/ui/Dialog";
import { Pagination } from "@/components/ui/Pagination";
import { useAuth } from "@/context/AuthContext";
import { useAuthGate } from "@/context/AuthGate";
import { useStartConversation } from "@/hooks/useStartConversation";
import { api, getErrorMessage } from "@/lib/api";
import * as AppIcons from "@/lib/core/themes/app_icons";
import { useList } from "@/lib/hooks/useList";
import { countText } from "@/lib/utils";
import type { Property, User } from "@/types";

interface Person extends User { is_following?: boolean; /** «يردّ عادةً خلال ساعة»، ويغيب حين تقلّ محادثاته */ response_label?: string | null }
interface Rating { id: number; rater_name: string; rater_avatar: string | null; rating: number; comment: string; created_at: string }

const LIMIT = 19;
const REASONS = [{ value: "scam", label: "احتيال" }, { value: "harassment", label: "إساءة" }, { value: "spam", label: "إزعاج" }, { value: "inappropriate", label: "محتوى غير لائق" }, { value: "other", label: "سبب آخر" }];

export default function UserPage() {
  const { id } = useParams<{ id: string }>();
  const { user: me } = useAuth();
  const { requireAuth } = useAuthGate();
  const chat = useStartConversation();
  const [person, setPerson] = useState<Person | null>(null);
  const [state, setState] = useState<"loading" | "ready" | "missing">("loading");
  const [following, setFollowing] = useState(false);
  const [blocked, setBlocked] = useState(false);
  const [reporting, setReporting] = useState(false);
  const homes = useList<Property>("/properties/", { params: { user: id }, limit: LIMIT, quiet: true });
  const ratings = useList<Rating>(`/social/users/${id}/ratings/`, { limit: 20, quiet: true });

  const load = useCallback(() => {
    api.get<Person>(`/auth/users/${id}/`).then((r) => { setPerson(r.data); setFollowing(!!r.data.is_following); setState("ready"); }).catch(() => setState("missing"));
  }, [id]);
  useEffect(() => { load(); }, [load, me?.id]);
  useEffect(() => {
    if (me) api.get<{ results?: { blocked: number }[] }>("/social/blocked/").then((r) => setBlocked((r.data.results ?? []).some((b) => b.blocked === Number(id)))).catch(() => {});
  }, [me, id]);

  if (state === "loading") return <PageLoading title="نفتح الصفحة…" />;
  if (!person) return <PageMissing title="لا حساب هنا" text="ربما أغلقه صاحبه أو تغيّر رابطه." href="/properties" label="تصفّح العقارات" />;

  const mine = me?.id === person.id;
  const message = () => chat.start(person.id);
  const follow = () => requireAuth(async () => {
    try {
      const { data } = await api.post<{ is_following: boolean }>(`/social/follow/${id}/`);
      setFollowing(data.is_following);
    } catch (err) { toast.error(getErrorMessage(err)); }
  });
  const block = () => requireAuth(async () => {
    try {
      const { data } = await api.post<{ blocked: boolean }>("/social/block/", { user_id: person.id });
      setBlocked(data.blocked);
    } catch (err) { toast.error(getErrorMessage(err)); }
  });
  const facts = [
    person.properties_count ? `${countText(person.properties_count, ["عقار واحد", "عقاران", "عقارات", "عقارًا"])}${person.city_name ? ` في ${person.city_name}` : ""}` : person.city_name,
    person.response_label,
  ].filter(Boolean).join("، ");

  return (
    <PageShell
      head={
        <ProfileHead name={person.full_name || "مستخدم مسكني"} avatar={person.avatar} verified={person.is_verified} note={facts || "على مسكني"}>
          {mine ? <Link href="/profile" className={buttonClass({ variant: "white" })}>هذا حسابك، عدّله</Link> : (
            <>
              <Button variant="gold" onClick={message} loading={chat.starting}><AppIcons.chatRoundDots aria-hidden className="h-5 w-5" />مراسلة</Button>
              <button type="button" aria-pressed={following} onClick={follow} className={buttonClass({ variant: "white", className: "min-w-27.5" })}>{following ? "تتابعه" : "متابعة"}</button>
            </>
          )}
        </ProfileHead>
      }
    >
      {person.bio && <p className="max-w-[46em] whitespace-pre-line text-body-lg text-textPrimary">{person.bio}</p>}
      {!!homes.items?.length && (
        <Section title="عقاراته">
          <Grid cols={4}>
            {homes.items.map((p) => <PropertyCard key={p.id} property={p} />)}
            {!mine && <AddTile title="سؤال عن أحدها؟" text="راسله، والمحادثة تبقى في حسابك." cta="مراسلة" onClick={message} />}
          </Grid>
          <Pagination offset={homes.offset} limit={LIMIT} total={homes.total} onChange={homes.load} />
        </Section>
      )}

      {!mine && (
        <Split className="pt-9" aside={
          <section className="flex flex-1 flex-col justify-between gap-5 rounded-2xl bg-primary p-4.5 text-onPrimary md:rounded-3xl md:p-6.5">
            <div>
              <h2 className="text-h2">شيء لا يبدو صحيحًا؟</h2>
              <p className="mt-1.5 text-body-lg text-onDark">أخبرنا إن طلب منك عربونًا قبل المعاينة، أو كانت الصور لعقار آخر.</p>
            </div>
            <div className="flex flex-col gap-2.5">
              <button type="button" onClick={() => requireAuth(() => setReporting(true))} className={buttonClass({ variant: "gold", fullWidth: true })}><AppIcons.flag2 aria-hidden className="h-5 w-5" />أبلغ عنه</button>
              <button type="button" aria-pressed={blocked} onClick={block} className={buttonClass({ fullWidth: true, className: "bg-onPrimary/[.12] hover:bg-onPrimary/20" })}><AppIcons.userBlock aria-hidden className="h-5 w-5" />{blocked ? "حظرته، ولن يراسلك" : "احظره"}</button>
            </div>
          </section>
        }>
          <RateForm id={person.id} count={ratings.total} onSent={() => { void ratings.load(0); load(); }} />
        </Split>
      )}

      {!!ratings.items?.length && (
        <Section title={countText(ratings.total, ["تقييم واحد", "تقييمان", "تقييمات", "تقييمًا"])}>
          <Grid cols={2}>{ratings.items.map((r) => <ReviewCard key={r.id} name={r.rater_name} avatar={r.rater_avatar} rating={r.rating} comment={r.comment} date={r.created_at} />)}</Grid>
          <Pagination offset={ratings.offset} limit={20} total={ratings.total} onChange={ratings.load} />
        </Section>
      )}
      <ReportDialog id={person.id} open={reporting} onClose={() => setReporting(false)} />
    </PageShell>
  );
}

function RateForm({ id, count, onSent }: { id: number; count: number; onSent: () => void }) {
  const { requireAuth } = useAuthGate();
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const [state, setState] = useState<"idle" | "busy" | "sent">("idle");

  const send = async () => {
    setState("busy");
    try {
      await api.post(`/social/users/${id}/rate/`, { rating, comment: comment.trim() });
      setState("sent");
      onSent();
    } catch (err) {
      setState("idle");
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <Panel className="flex-1">
      <PanelTitle note={count ? "تقييمك يساعد من يأتي بعدك." : "لا تقييمات بعد، وتقييمك يساعد من يأتي بعدك."}>هل تعاملت معه؟</PanelTitle>
      {state === "sent" ? (
        <p role="status" className="mt-5 flex items-center gap-2.5 text-label text-primary"><AppIcons.checkCircle weight="Bold" aria-hidden className="h-6.5 w-6.5" />وصل تقييمك، شكرًا لك.</p>
      ) : (
        <form onSubmit={(e) => { e.preventDefault(); if (!rating) return void toast.error("اختر عدد النجوم"); requireAuth(send); }}>
          <StarInput value={rating} onChange={setRating} />
          <Textarea className="mt-1" label="ماذا تقول عنه؟" placeholder="هل طابق العقار الصور؟ هل حضر في الموعد؟" rows={3} value={comment} onChange={(e) => setComment(e.target.value)} />
          <Button type="submit" loading={state === "busy"} className="mt-3.5 min-w-45">إرسال التقييم</Button>
        </form>
      )}
    </Panel>
  );
}

/** بلاغ إلى الفريق وحده. من تعرّض لاحتيال يستطيع أن ينشر بلاغًا يحذّر غيره. */
function ReportDialog({ id, open, onClose }: { id: number; open: boolean; onClose: () => void }) {
  const [reason, setReason] = useState("scam");
  const [detail, setDetail] = useState("");
  const [busy, setBusy] = useState(false);

  const send = async () => {
    setBusy(true);
    try {
      await api.post("/social/report/", { user_id: id, reason, detail: detail.trim() });
      toast.success("وصل بلاغك إلى الفريق");
      setDetail("");
      onClose();
    } catch (err) { toast.error(getErrorMessage(err)); }
    finally { setBusy(false); }
  };

  return (
    <Dialog open={open} onClose={onClose} title="ما الذي حدث؟">
      <Tiles label="السبب" options={REASONS} value={reason} onChange={setReason} cols={2} className="[&>:last-child]:col-span-2" />
      <Textarea className="mt-4" label="التفاصيل" placeholder="متى، وماذا طلب منك؟" value={detail} onChange={(e) => setDetail(e.target.value)} />
      <Button onClick={send} loading={busy} variant="gold" fullWidth className="mt-4">إرسال إلى الفريق</Button>
      {reason === "scam" && <Link href="/reports/create" className="mt-1.5 flex min-h-tap items-center justify-center text-body font-semibold text-primary hover:underline">انشر بلاغًا يحذّر غيرك</Link>}
    </Dialog>
  );
}
