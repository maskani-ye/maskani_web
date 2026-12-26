"use client";

import Link from "@/components/nav/MarketLink";
import { PropertyMedia } from "@/components/properties/PropertyCard";
import { Avatar } from "@/components/ui/Avatar";
import { buttonClass } from "@/components/ui/buttonClass";
import { useAuth } from "@/context/AuthContext";
import * as AppIcons from "@/lib/core/themes/app_icons";
import { titleAndPlace } from "@/lib/propertyTitle";
import { clockTime, cn, dayName } from "@/lib/utils";
import type { Conversation } from "@/types";

const KINDS = { image: "صورة", video: "فيديو", audio: "رسالة صوتية", file: "ملف" } as const;

/** عمّ تدور: «شقة 5 غرف للإيجار، فوق خط الثلاثين». */
export function aboutOf(c?: Conversation | null): string {
  if (!c?.property_details) return "رسالة مباشرة";
  const { title, place } = titleAndPlace(c.property_details);
  return [title, place.split("، ")[0]].filter(Boolean).join("، ");
}

function Row({ c, on, small }: { c: Conversation; on: boolean; small: boolean }) {
  const { user } = useAuth();
  const last = c.last_message;
  const unread = on ? 0 : c.unread_count;
  const said = last ? last.body || KINDS[last.attachment_type ?? "file"] : "لا رسائل بعد";
  const photo = cn("shrink-0 rounded-tile", small ? "h-16 w-16" : "h-21 w-21");
  return (
    <Link href={`/chat/${c.id}`} aria-current={on ? "page" : undefined} className={cn("group flex max-h-41.5 min-h-22 flex-1 items-center gap-3.5 rounded-panel p-3 transition-colors", on ? "bg-primary-100" : "hover:bg-background")}>
      {c.property_details
        ? <span className={cn("relative overflow-hidden bg-divider", photo)}><PropertyMedia mini property={c.property_details} sizes="84px" /></span>
        : <Avatar src={c.other_participant.avatar} name={c.other_participant.full_name} className={photo} />}
      <span className="min-w-0 flex-1">
        <span className="flex items-center justify-between gap-2">
          <b className="truncate text-label text-textPrimary">{c.other_participant.full_name || "مستخدم"}</b>
          {last && <span className="shrink-0 text-caption text-textSecondary">{dayName(last.created_at) === "اليوم" ? clockTime(last.created_at) : dayName(last.created_at)}</span>}
        </span>
        <span className="block truncate text-caption font-semibold text-primary">{aboutOf(c)}</span>
        <span className="flex items-center justify-between gap-2">
          <span className={cn("truncate text-body", unread ? "font-semibold text-textPrimary" : "text-textSecondary")}>{last?.sender === user?.id && "أنت: "}{said}</span>
          {unread > 0 && <span aria-label={`${unread} لم تُقرأ`} className="inline-flex h-6.5 min-w-6.5 shrink-0 items-center justify-center rounded-full bg-gold px-1.5 text-caption font-bold text-onGold">{unread}</span>}
        </span>
      </span>
    </Link>
  );
}

/** قائمة المحادثات: كل واحدة بصورة عقارها. */
export function ConversationList({ items, active, small = false, hasMore, onMore, className }: { items: Conversation[] | null; active?: number; /** بجانب محادثة مفتوحة */ small?: boolean; hasMore: boolean; onMore: () => void; className?: string }) {
  return (
    <section aria-label="قائمة المحادثات" className={cn("flex min-w-0 flex-col gap-1 overflow-y-auto rounded-2xl border border-divider bg-surface p-3 md:rounded-3xl", className)}>
      {items === null && [0, 1, 2, 3].map((i) => (
        <div key={i} aria-hidden className="flex max-h-41.5 min-h-22 flex-1 animate-pulse items-center gap-3.5 p-3">
          <span className={cn("shrink-0 rounded-tile bg-divider", small ? "h-16 w-16" : "h-21 w-21")} />
          <span className="flex-1 space-y-2"><span className="block h-4 w-1/2 rounded-full bg-divider" /><span className="block h-3.5 w-3/4 rounded-full bg-divider" /></span>
        </div>
      ))}
      {items?.length === 0 && (
        <div className="flex flex-1 flex-col items-center justify-center gap-1 px-4 py-10 text-center">
          <AppIcons.chatRoundDots className="mb-2 h-9 w-9 text-primary" />
          <p className="text-h3 text-textPrimary">لا محادثات بعد</p>
          <p className="text-body text-textSecondary">راسل صاحب أي عقار من صفحته، وتجد المحادثة هنا.</p>
          <Link href="/properties" className={buttonClass({ variant: "gold", className: "mt-4" })}>تصفّح العقارات</Link>
        </div>
      )}
      {items?.map((c) => <Row key={c.id} c={c} on={c.id === active} small={small} />)}
      {hasMore && <button type="button" onClick={onMore} className={buttonClass({ variant: "ghost", size: "sm", className: "min-h-tap" })}>المحادثات الأقدم</button>}
      <p className="mt-auto flex items-center gap-2.5 rounded-tile bg-background px-4 py-3.5 text-caption font-semibold text-primary">
        <AppIcons.shieldCheck aria-hidden className="h-5.5 w-5.5 shrink-0" />عاين العقار قبل أن تدفع أي مبلغ.
      </p>
    </section>
  );
}
