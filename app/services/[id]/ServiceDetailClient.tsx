"use client";

import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import Link from "@/components/nav/MarketLink";
import { StarInput, Textarea } from "@/components/forms/fields";
import { Facts } from "@/components/layout/Facts";
import { Grid, PageShell, Panel, PanelTitle, Section, Split } from "@/components/layout/PageShell";
import { PageLoading, PageMissing } from "@/components/layout/PageState";
import { yearsOf } from "@/components/services/ServiceCard";
import { Avatar } from "@/components/ui/Avatar";
import { Button } from "@/components/ui/Button";
import { buttonClass } from "@/components/ui/buttonClass";
import { ShareButton } from "@/components/ui/ShareButton";
import { YouTubePlayer } from "@/components/ui/YouTubePlayer";
import { useAuth } from "@/context/AuthContext";
import { useAuthGate } from "@/context/AuthGate";
import { useStartConversation } from "@/hooks/useStartConversation";
import { api, getErrorMessage } from "@/lib/api";
import * as AppIcons from "@/lib/core/themes/app_icons";
import { getTradeIcon, servicePhoto } from "@/lib/serviceIcons";
import { trackVisitEvent } from "@/lib/track";
import { countText, formatNumber, formatRelativeTime, serviceCategoryLabels } from "@/lib/utils";
import { waHref } from "@/lib/whatsapp";
import type { ServiceProvider, ServiceReview } from "@/types";

const categoryName = (c: ServiceProvider["category"]) => (typeof c === "object" && c ? c.name_ar : serviceCategoryLabels[c] ?? c ?? "");

export default function ServiceDetailClient({ id, initialProvider }: { id: string; initialProvider: ServiceProvider | null }) {
  const { user } = useAuth();
  const { requireAuth } = useAuthGate();
  const { start, starting } = useStartConversation();
  const [provider, setProvider] = useState<ServiceProvider | null>(initialProvider);
  const [reviews, setReviews] = useState<ServiceReview[]>([]);
  const [loading, setLoading] = useState(!initialProvider);
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const [review, setReview] = useState<"idle" | "busy" | "sent">("idle");

  const load = useCallback(() => {
    api.get<ServiceProvider>(`/services/${id}/`).then((r) => setProvider(r.data)).catch(() => {}).finally(() => setLoading(false));
    api.get(`/services/${id}/reviews/`).then((r) => setReviews(r.data.results ?? r.data ?? [])).catch(() => {});
  }, [id]);
  useEffect(() => { load(); }, [load]);

  const submitReview = async () => {
    if (!rating) return void toast.error("اختر عدد النجوم");
    if (!comment.trim()) return void toast.error("اكتب كيف كانت تجربتك");
    if (!requireAuth()) return;
    setReview("busy");
    try {
      await api.post(`/services/${id}/reviews/`, { rating, comment });
      setReview("sent");
      load();
    } catch (err) {
      toast.error(getErrorMessage(err));
      setReview("idle");
    }
  };

  if (loading) return <PageLoading title="نفتح الخدمة…" />;
  if (!provider) return <PageMissing title="الخدمة غير موجودة" text="ربما أخفاها صاحبها." href="/services" label="كل الخدمات" />;

  const owner = typeof provider.user === "object" ? provider.user.id : provider.user;
  const mine = user?.id === owner;
  const category = categoryName(provider.category);
  const cities = provider.cities_names ?? [];
  const place = cities.slice(0, 2).join(" و");
  const years = provider.experience_years;
  const event = { targetType: "service" as const, targetId: id };
  const whatsapp = waHref(provider.contact_whatsapp, { kind: "الخدمة المعروضة", title: provider.title, place: place || null, ref: id, url: `https://maskani.homes/services/${id}` });
  const reachable = !!(provider.contact_phone || whatsapp);
  const share = (label?: string) => <ShareButton title={provider.title} text={`خدمة على مسكني: ${provider.title}`} label={label} className={label && buttonClass({ variant: "outline", fullWidth: true })} />;
  const photos = provider.portfolio ?? [];
  const known = [
    { Icon: getTradeIcon(typeof provider.category === "object" ? provider.category.icon : null), text: category },
    ...(cities.length ? [{ Icon: AppIcons.mapPoint, text: cities.length > 2 ? countText(cities.length, ["مدينة", "مدينتان", "مدن", "مدينة"]) : place }] : []),
    provider.user_verified ? { Icon: AppIcons.verifiedCheck, text: "حساب موثّق" } : { Icon: AppIcons.calendarMark, text: `على مسكني منذ ${new Date(provider.created_at).getFullYear()}` },
  ];

  return (
    <PageShell
      title={provider.title}
      lead={[provider.user_name, years ? yearsOf(years) : "", place].filter(Boolean).join("، ")}
      crumbs={[{ label: "الخدمات", href: "/services" }, { label: provider.title }]}
    >
      <Split
        aside={
          <Panel className="flex flex-1 flex-col">
            <div className="flex items-center gap-3.5">
              <Avatar src={provider.user_avatar} name={provider.user_name} className="h-17 w-17 text-figure-lg" />
              <div className="min-w-0 flex-1">
                <Link href={`/users/${owner}`} className="line-clamp-1 text-h3 text-textPrimary hover:text-primary">{provider.user_name || provider.title}</Link>
                <p className="text-body text-textSecondary">{[category, place].filter(Boolean).join("، ")}</p>
              </div>
              {reachable && share()}
            </div>
            <Facts
              inset
              className="my-5.5"
              items={[
                { value: formatNumber(years ?? 0), label: years > 2 && years < 11 ? "سنوات خبرة" : "سنة خبرة" },
                Number(provider.average_rating) > 0
                  ? { value: formatNumber(provider.average_rating, { maximumFractionDigits: 1 }), label: `من ${countText(provider.reviews_count, ["تقييم واحد", "تقييمين", "تقييمات", "تقييمًا"])}` }
                  : { value: formatNumber(0), label: "تقييمات" },
              ]}
            />
            <div className="flex flex-col gap-2.5">
              {mine
                ? <Link href="/services/my" className={buttonClass({ variant: "gold", fullWidth: true })}><AppIcons.penNewSquare className="h-5 w-5" /> عدّل خدمتك</Link>
                : <Button variant="gold" fullWidth loading={starting} onClick={() => { trackVisitEvent("chat_started", event); start(owner); }}><AppIcons.chatRoundDots className="h-5 w-5" /> مراسلة</Button>}
              {provider.contact_phone && <a href={`tel:${provider.contact_phone}`} onClick={() => trackVisitEvent("call_click", event)} className={buttonClass({ variant: "outline", fullWidth: true })}><AppIcons.phone className="h-5 w-5" /> اتصال</a>}
              {whatsapp && <a href={whatsapp} target="_blank" rel="noopener noreferrer" onClick={() => trackVisitEvent("whatsapp_click", event)} className={buttonClass({ variant: "outline", fullWidth: true })}><AppIcons.chatSquare className="h-5 w-5" /> واتساب</a>}
              {!reachable && share("شارك الخدمة")}
            </div>
          </Panel>
        }
      >
        <div className="relative min-h-95 flex-1 overflow-hidden rounded-3xl bg-divider">
          <img src={photos[0]?.image ?? servicePhoto(provider.category)} alt={photos[0]?.title || `صورة توضيحية: ${category}`} className="absolute inset-0 h-full w-full object-cover object-[50%_40%]" />
        </div>
      </Split>

      <Grid cols={2}>
        <Panel className="flex flex-col">
          <PanelTitle>نبذة</PanelTitle>
          <p className="mt-3 whitespace-pre-line text-body-lg text-textPrimary">{provider.description || "لم يكتب نبذة بعد."}</p>
          <ul className="mt-5.5 grid min-h-30 flex-1 grid-cols-3 gap-2">
            {known.map(({ Icon, text }) => (
              <li key={text} className="flex flex-col items-center justify-center gap-2 rounded-tile bg-background px-2.5 py-4 text-center text-caption font-semibold text-primary"><Icon className="h-6.5 w-6.5" />{text}</li>
            ))}
          </ul>
        </Panel>
        <Panel>
          <PanelTitle>تعاملت معه؟</PanelTitle>
          {review === "sent" ? (
            <p role="status" className="mt-3.5 flex items-center gap-2 text-body font-semibold text-primary"><AppIcons.checkCircle weight="Bold" className="h-5.5 w-5.5" /> وصل تقييمك، شكرًا لك.</p>
          ) : mine ? (
            <p className="text-body text-textSecondary">هنا يكتب عملاؤك كيف كانت تجربتهم معك.</p>
          ) : (
            <form onSubmit={(e) => { e.preventDefault(); submitReview(); }}>
              <p className="text-body text-textSecondary">{reviews.length ? "شارك تجربتك مع من يبحث عنه." : "كن أول من يقيّمه."}</p>
              <StarInput value={rating} onChange={setRating} />
              <Textarea className="mt-2" label="تعليقك" placeholder="كيف كانت تجربتك؟" rows={3} value={comment} onChange={(e) => setComment(e.target.value)} />
              <Button type="submit" loading={review === "busy"} className="mt-3.5">إرسال التقييم</Button>
            </form>
          )}
        </Panel>
      </Grid>

      {photos.length > 0 && (
        <Section title="من أعماله">
          <Grid cols={4}>
            {photos.map((p) => (
              <figure key={p.id} className="overflow-hidden rounded-2xl bg-surface">
                <img src={p.image} alt={p.title || `من أعمال ${provider.title}`} loading="lazy" className="h-57.5 w-full object-cover" />
                {p.title && <figcaption className="line-clamp-1 px-4 py-3 text-body font-semibold text-textPrimary">{p.title}</figcaption>}
              </figure>
            ))}
          </Grid>
        </Section>
      )}
      {provider.video_url && <Section title="شاهد عمله"><YouTubePlayer url={provider.video_url} title={provider.title} /></Section>}

      {reviews.length > 0 && (
        <Section title={countText(reviews.length, ["تقييم واحد", "تقييمان", "تقييمات", "تقييمًا"])}>
          <Grid cols={2}>
            {reviews.map((r) => (
              <Panel as="article" key={r.id}>
                <div className="flex items-center gap-3">
                  <Avatar src={r.reviewer_avatar} name={r.reviewer_name} className="h-12 w-12 text-title font-semibold" />
                  <div className="min-w-0 flex-1">
                    <h3 className="line-clamp-1 text-body font-semibold text-textPrimary">{r.reviewer_name}</h3>
                    <p className="text-caption text-textSecondary">{formatRelativeTime(r.created_at)}</p>
                  </div>
                  <span className="flex items-center gap-1 text-label text-textPrimary"><AppIcons.star weight="Bold" className="h-5 w-5 text-gold" />{formatNumber(r.rating)}</span>
                </div>
                {r.comment && <p className="mt-3 text-body text-textPrimary">{r.comment}</p>}
              </Panel>
            ))}
          </Grid>
        </Section>
      )}
    </PageShell>
  );
}
