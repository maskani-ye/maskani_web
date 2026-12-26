"use client";

import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { Grid, PageShell, Panel, PanelTitle, Section, Split } from "@/components/layout/PageShell";
import { PageLoading, PageMissing } from "@/components/layout/PageState";
import { AreaMap } from "@/components/map/AreaMap";
import { reportWhere } from "@/components/reports/ReportCard";
import { RulesBand } from "@/components/reports/RulesBand";
import { TrustBar } from "@/components/reports/TrustBar";
import { Avatar } from "@/components/ui/Avatar";
import { FIELD } from "@/components/ui/field";
import { Tag } from "@/components/ui/Tag";
import { useAuthGate } from "@/context/AuthGate";
import { api, getErrorMessage } from "@/lib/api";
import * as AppIcons from "@/lib/core/themes/app_icons";
import { credibility, fraudLabel, initialsOf, maskPhone, stepsOf } from "@/lib/fraudReports";
import { cn, countText, formatNumber, formatRelativeTime } from "@/lib/utils";
import type { FraudComment, FraudReport } from "@/types";

export default function ReportDetailClient({ id, initialReport }: { id: string; initialReport: FraudReport | null }) {
  const { requireAuth } = useAuthGate();
  const [report, setReport] = useState<FraudReport | null>(initialReport);
  const [comments, setComments] = useState<FraudComment[]>(initialReport?.comments ?? []);
  const [loading, setLoading] = useState(!initialReport);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => api.get<FraudReport>(`/reports/${id}/`).then((r) => setReport(r.data)).catch(() => {}).finally(() => setLoading(false)), [id]);
  useEffect(() => {
    load();
    api.get(`/reports/${id}/comments/`).then((r) => setComments(r.data.results ?? r.data ?? [])).catch(() => {});
  }, [id, load]);

  if (loading) return <PageLoading title="نفتح البلاغ…" />;
  if (!report) return <PageMissing title="البلاغ غير موجود" text="ربما ما زال قيد المراجعة، أو سُحب." href="/reports" label="كل البلاغات" />;

  // الضغط على الصوت نفسه مرّة ثانية يسحبه.
  const vote = async (yes: boolean) => {
    if (!requireAuth()) return;
    setBusy(true);
    try {
      if (report.my_vote === yes) await api.delete(`/reports/${id}/vote/`);
      else await api.post(`/reports/${id}/vote/`, { is_credible: yes });
      await load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };
  const comment = async () => {
    if (!text.trim() || !requireAuth()) return;
    setBusy(true);
    try {
      const { data } = await api.post<FraudComment>(`/reports/${id}/comments/`, { text });
      setComments((c) => [...c, data]);
      setText("");
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const { percent } = credibility(report);
  const steps = stepsOf(report.details);
  const label = fraudLabel(report.fraud_type);
  const images = report.images ?? [];
  const phone = maskPhone(report.accused_phone ?? "");

  return (
    <PageShell title={report.title} lead={reportWhere(report)} crumbs={[{ label: "البلاغات", href: "/reports" }, { label }]}>
      {report.status !== "verified" && (
        <Panel as="div" className="flex items-center gap-3 text-body text-textPrimary">
          <AppIcons.clockCircle className="h-6 w-6 shrink-0 text-primary" />
          {report.status === "pending" ? "بلاغك قيد المراجعة، ولا يراه غيرك حتى نعتمده." : "لم نعتمد هذا البلاغ، فلا يظهر لغيرك."}
        </Panel>
      )}
      <Split
        aside={
          <Panel className="flex-1">
            <PanelTitle>هل تصدّق هذا البلاغ؟</PanelTitle>
            <p className="my-2.5">
              {percent === null
                ? <b className="text-h1 text-primary">كن أول من يصوّت</b>
                : <><b className="text-numeral-lg text-primary">{`${formatNumber(percent)}%`}</b> <span className="text-label text-textSecondary">يصدّقونه</span></>}
            </p>
            <TrustBar percent={percent} />
            <div className="mt-4.5 flex gap-2">
              {([[true, "نعم", report.votes_credible, AppIcons.like], [false, "لا", report.votes_not_credible, AppIcons.dislike]] as const).map(([yes, word, count, Icon]) => {
                const on = report.my_vote === yes;
                return (
                  <button key={word} type="button" disabled={busy} aria-pressed={on} onClick={() => vote(yes)}
                    className={cn("inline-flex min-h-13 flex-1 items-center justify-center gap-2 rounded-xl text-body font-bold transition-colors", on ? "bg-primary text-onPrimary" : "bg-background text-textPrimary hover:bg-primary-100")}>
                    <Icon className="h-5 w-5" /> <span>{`${word} ${formatNumber(count)}`}</span>
                  </button>
                );
              })}
            </div>
            <div className="mt-5 flex items-center gap-3 border-t border-divider pt-4.5">
              <Avatar name={report.accused_name} className="h-12 w-12 text-title font-semibold" />
              <div>
                <p className="text-label text-textPrimary">{`المُبلَّغ عنه: ${initialsOf(report.accused_name)}`}</p>
                {phone && <p dir="ltr" className="text-end text-caption text-textSecondary">{phone}</p>}
              </div>
            </div>
          </Panel>
        }
      >
        <Grid cols={2} className="flex-1 [&>:only-child]:md:col-span-2">
          <Panel className="flex flex-col">
            <div className="flex items-center justify-between gap-3">
              <PanelTitle>ما الذي حدث</PanelTitle>
              <Tag tone="danger" className="h-8">{label}</Tag>
            </div>
            {steps.length ? (
              <ol className="mt-5 flex flex-1 flex-col">
                {steps.map((s, i) => {
                  const last = i === steps.length - 1;
                  return (
                    <li key={i} className={cn("flex items-stretch gap-4.5", !last && "flex-1")}>
                      <span className="flex flex-col items-center">
                        <b className={cn("inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-body", last ? "bg-gold text-onGold" : "bg-primary text-onPrimary")}>{formatNumber(i + 1)}</b>
                        {!last && <i className="w-0.5 flex-1 bg-primary-300" />}
                      </span>
                      <p className="pb-6.5 pt-1.5 text-body-lg text-textPrimary">{s}</p>
                    </li>
                  );
                })}
              </ol>
            ) : <p className="mt-4 whitespace-pre-line text-body-lg text-textPrimary">{report.details}</p>}
          </Panel>
          {report.city && <AreaMap cityId={report.city} cityName={report.city_name} label={`حدث في ${report.city_name}`} tone="danger" className="min-h-65" />}
        </Grid>
      </Split>

      {images.length > 0 && (
        <Section title="ما أرفقه من أدلّة">
          <Grid cols={4}>
            {images.map((img, i) => <a key={img.id} href={img.image} target="_blank" rel="noopener noreferrer" className="block overflow-hidden rounded-2xl bg-divider"><img src={img.image} alt={`دليل ${formatNumber(i + 1)}`} loading="lazy" className="h-57.5 w-full object-cover" /></a>)}
          </Grid>
        </Section>
      )}

      <Panel>
        <PanelTitle>{comments.length ? countText(comments.length, ["تعليق واحد", "تعليقان", "تعليقات", "تعليقًا"]) : "هل تعرف عنه شيئًا؟"}</PanelTitle>
        {comments.length > 0 && (
          <Grid cols={2} className="mt-4 gap-3">
            {comments.map((c) => (
              <article key={c.id} className="flex items-center gap-3.5 rounded-panel bg-background px-4.5 py-4">
                <Avatar src={c.user_avatar} name={c.user_name} className="h-12 w-12 text-title font-semibold" />
                <div className="min-w-0">
                  <p className="text-label text-textPrimary">{c.text}</p>
                  <p className="text-caption text-textSecondary">{formatRelativeTime(c.created_at)}</p>
                </div>
              </article>
            ))}
          </Grid>
        )}
        <form onSubmit={(e) => { e.preventDefault(); comment(); }} className={cn("relative", comments.length ? "mt-3" : "mt-4")}>
          <input aria-label="تعليقك" placeholder="أضف معلومة أو تعليقًا" value={text} onChange={(e) => setText(e.target.value)} className={cn(FIELD, "min-h-14 pe-14")} />
          <button type="submit" disabled={busy} aria-label="إرسال" className="absolute end-1.5 top-1.5 inline-flex h-11 w-11 items-center justify-center rounded-xl text-primary hover:bg-primary-100"><AppIcons.plain2 weight="Bold" className="h-5.5 w-5.5" /></button>
        </form>
      </Panel>
      <RulesBand />
    </PageShell>
  );
}
