"use client";

import { RowSkeleton } from "@/components/cards/shell";
import { PhotoHalf } from "@/components/cards/PhotoCta";
import { JobCard, type JobCardData } from "@/components/jobs/JobCard";
import { Grid, PageShell, Section } from "@/components/layout/PageShell";
import { RequestCard, type RequestCardData } from "@/components/requests/RequestCard";
import { Pagination } from "@/components/ui/Pagination";
import { useList } from "@/lib/hooks/useList";
import { useRequireUser } from "@/lib/hooks/useRequireUser";

const LIMIT = 20;

/** ما طلبه صاحب الحساب: عقارات وخدمات، وكم عرضًا وصل على كلٍّ. */
export default function MyRequestsPage() {
  const user = useRequireUser();
  const homes = useList<RequestCardData>("/requests/my/", { enabled: !!user });
  const jobs = useList<JobCardData>("/jobs/my/", { enabled: !!user });
  const ready = homes.items && jobs.items;

  return (
    <PageShell title="طلباتي" lead="افتح الطلب لترى ما وصلك عليه من عروض." crumbs={[{ label: "حسابي", href: "/profile" }, { label: "طلباتي" }]}>
      {!ready && <Grid cols={2}>{[0, 1, 2, 3].map((i) => <RowSkeleton key={i} />)}</Grid>}
      {!!homes.items?.length && (
        <Section title="عقارات أبحث عنها" href="/requests/create" linkLabel="طلب جديد">
          <Grid cols={2}>{homes.items.map((r) => <RequestCard key={r.id} request={r} />)}</Grid>
          <Pagination offset={homes.offset} limit={LIMIT} total={homes.total} onChange={homes.load} />
        </Section>
      )}
      {!!jobs.items?.length && (
        <Section title="خدمات طلبتها" href="/jobs/create" linkLabel="طلب جديد">
          <Grid cols={2}>{jobs.items.map((j) => <JobCard key={j.id} job={j} />)}</Grid>
          <Pagination offset={jobs.offset} limit={LIMIT} total={jobs.total} onChange={jobs.load} />
        </Section>
      )}
      {ready && (!homes.items!.length || !jobs.items!.length) && (
        <Grid cols={!homes.items!.length && !jobs.items!.length ? 2 : 1}>
          {!homes.items!.length && <PhotoHalf dark photo="apt" title="تبحث عن شيء محدّد؟" text="اكتبه مرة، ويصلك من الملّاك مباشرة." cta="اكتب ما تبحث عنه" href="/requests/create" />}
          {!jobs.items!.length && <PhotoHalf photo="plumb" title="عندك ما يحتاج إلى إصلاح؟" text="صوّره واكتب ميزانيتك، وتختار أنت من ينفّذ." cta="اطلب خدمة" href="/jobs/create" />}
        </Grid>
      )}
    </PageShell>
  );
}
