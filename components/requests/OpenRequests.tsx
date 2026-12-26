import type { ComponentProps, ReactNode } from "react";
import { PhotoRail } from "@/components/cards/PhotoCta";
import { RowSkeleton } from "@/components/cards/shell";
import { Split } from "@/components/layout/PageShell";
import { CityMap } from "@/components/map";
import { countText } from "@/lib/utils";

/** يظهر صفّ الفلاتر حين تكثر الطلبات: أربعةٌ تُقرأ أسرع من أن تُفلتَر. */
const MANY = 8;

/**
 * تخطيط قائمتَي الطلبات: التبويبان والعدد، ثم الصفوف وبجانبها الدعوة.
 * الدعوة تمتدّ بطول القائمة، فلا يبقى فراغ تحتها مهما قلّت الطلبات.
 */
export function OpenRequests({ tabs, loading, total, noun, where, filters, chips, empty, rail, children }: {
  tabs: ReactNode;
  loading: boolean;
  total: number;
  noun: [string, string, string, string];
  where: string;
  filters: ReactNode;
  /** الفلاتر النشطة، أو `null` */
  chips: ReactNode;
  empty: { title: string; text: string };
  rail: ComponentProps<typeof PhotoRail>;
  children: ReactNode[];
}) {
  const place = where ? ` في ${where}` : "";
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        {tabs}
        {!loading && total > 0 && <p className="text-label text-textPrimary">{`${countText(total, noun)}${place}`}</p>}
      </div>
      {(total > MANY || chips) && <div className="grid gap-3 sm:grid-cols-2 xl:max-w-headline">{filters}</div>}
      {chips}
      <Split aside={<PhotoRail {...rail} className="flex-1" />}>
        {loading ? (
          Array.from({ length: 4 }).map((_, i) => <RowSkeleton key={i} />)
        ) : children.length ? (
          children
        ) : (
          <div className="relative flex min-h-80 flex-1 items-end overflow-hidden rounded-3xl bg-mapLand">
            <div className="absolute inset-0"><CityMap /></div>
            <div className="pointer-events-none relative m-4 rounded-2xl bg-surface p-5 shadow-raised md:m-6 md:max-w-md md:p-6.5">
              <h2 className="text-h2 text-textPrimary">{empty.title}{place}</h2>
              <p className="mt-1.5 text-body text-textSecondary">{empty.text}</p>
            </div>
          </div>
        )}
      </Split>
    </>
  );
}
