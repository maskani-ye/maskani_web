import { Panel } from "@/components/layout/PageShell";
import { Avatar } from "@/components/ui/Avatar";
import * as AppIcons from "@/lib/core/themes/app_icons";
import { formatNumber, formatRelativeTime } from "@/lib/utils";

/** تقييم واحد: من كتبه ومتى وكم نجمة، ثم كلامه. للخدمات والأشخاص. */
export function ReviewCard({ name, avatar, rating, comment, date }: { name: string; avatar?: string | null; rating: number; comment?: string; date: string }) {
  return (
    <Panel as="article">
      <div className="flex items-center gap-3">
        <Avatar src={avatar} name={name} className="h-12 w-12" />
        <div className="min-w-0 flex-1">
          <h3 className="line-clamp-1 text-body font-semibold text-textPrimary">{name}</h3>
          <p className="text-caption text-textSecondary">{formatRelativeTime(date)}</p>
        </div>
        <span className="flex items-center gap-1 text-label text-textPrimary"><AppIcons.star weight="Bold" className="h-5 w-5 text-gold" />{formatNumber(rating)}</span>
      </div>
      {comment && <p className="mt-3 text-body text-textPrimary">{comment}</p>}
    </Panel>
  );
}
