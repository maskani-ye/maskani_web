import Link from "next/link";
import { TrustBar } from "@/components/reports/TrustBar";
import { Tag } from "@/components/ui/Tag";
import * as AppIcons from "@/lib/core/themes/app_icons";
import { credibility, fraudLabel } from "@/lib/fraudReports";
import { countText, formatNumber, formatRelativeTime } from "@/lib/utils";
import type { FraudReport } from "@/types";

export const reportWhere = (r: Pick<FraudReport, "city_name" | "created_at">) => [r.city_name, formatRelativeTime(r.created_at)].filter(Boolean).join("، ");

/** بطاقة بلاغ: نوعه، وما حدث، وكم يصدّقه. */
export function ReportCard({ report: r }: { report: FraudReport }) {
  const { votes, percent } = credibility(r);
  return (
    <Link href={`/reports/${r.id}`} className="flex flex-col justify-between gap-5 rounded-2xl border border-divider bg-surface p-4.5 transition-shadow hover:shadow-float md:rounded-3xl md:p-6.5">
      <span className="block">
        <span className="flex items-center justify-between gap-3">
          <Tag tone="danger" className="h-7.5"><AppIcons.dangerTriangle className="h-4 w-4" />{fraudLabel(r.fraud_type)}</Tag>
          <span className="text-caption text-textSecondary">{reportWhere(r)}</span>
        </span>
        <span className="mt-3.5 block text-h3 text-textPrimary">{r.title}</span>
      </span>
      <span className="block">
        <span className="mb-2 flex items-center justify-between gap-3 text-body">
          <b className="text-textPrimary">{percent === null ? "لم يصوّت عليه أحد بعد" : `${formatNumber(percent)}% يصدّقونه`}</b>
          {votes > 0 && <span className="text-textSecondary">{countText(votes, ["صوت واحد", "صوتان", "أصوات", "صوتًا"])}</span>}
        </span>
        <TrustBar percent={percent} />
      </span>
    </Link>
  );
}
