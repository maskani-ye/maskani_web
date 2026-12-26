"use client";

import { useRouter } from "next/navigation";
import { NotificationPrefs } from "@/components/account/NotificationPrefs";
import { PageShell, Panel } from "@/components/layout/PageShell";
import { PageLoading } from "@/components/layout/PageState";
import { Pagination } from "@/components/ui/Pagination";
import { api } from "@/lib/api";
import * as AppIcons from "@/lib/core/themes/app_icons";
import { useList } from "@/lib/hooks/useList";
import { useRequireUser } from "@/lib/hooks/useRequireUser";
import { byAge, notificationPhoto, routeForNotification } from "@/lib/notifications";
import { cn, elapsed } from "@/lib/utils";
import type { Notification } from "@/types";

const LIMIT = 20;

export default function NotificationsPage() {
  const user = useRequireUser();
  const router = useRouter();
  const { items, total, offset, load, setItems } = useList<Notification>("/notifications/", { enabled: !!user, limit: LIMIT });
  if (!user) return <PageLoading title="نفتح إشعاراتك…" />;

  const read = (ids: number[], path: string) => {
    setItems((l) => l?.map((n) => (ids.includes(n.id) ? { ...n, is_read: true } : n)) ?? null);
    api.post(path).catch(() => {});
  };
  const open = (n: Notification) => {
    if (!n.is_read) read([n.id], `/notifications/${n.id}/mark-read/`);
    const to = routeForNotification(n);
    if (to) router.push(to);
  };
  const unread = items?.some((n) => !n.is_read);

  return (
    <PageShell title="الإشعارات" lead="ما تغيّر منذ آخر زيارة.">
      <div className="grid gap-5 xl:grid-cols-read">
        <Panel className="flex min-w-0 flex-col gap-1 p-3 md:p-3">
          {!items && <div aria-hidden className="flex animate-pulse flex-col gap-2">{[0, 1, 2, 3, 4].map((i) => <div key={i} className="h-24 rounded-fact bg-background" />)}</div>}
          {items?.length === 0 && (
            <div className="flex flex-1 flex-col items-center justify-center gap-1.5 px-3 py-14 text-center">
              <AppIcons.bell aria-hidden className="h-11 w-11 text-primary" />
              <b className="text-h3 text-textPrimary">لا إشعارات بعد</b>
              <span className="text-label font-normal text-textSecondary">الرسائل والعروض وما يطابق بحثك، كلها تصل هنا.</span>
            </div>
          )}
          {byAge(items ?? []).map((g, i) => (
            <section key={g.label} className="contents">
              <div className="flex items-center justify-between px-4 pb-1 pt-2">
                <h2 className="text-body font-bold text-textPrimary">{g.label}</h2>
                {i === 0 && unread && <button type="button" onClick={() => read(items!.map((n) => n.id), "/notifications/mark-read/")} className="-my-2.5 min-h-tap text-caption font-semibold text-primary hover:underline">قرأتها كلها</button>}
              </div>
              {g.items.map((n) => (
                <button key={n.id} type="button" onClick={() => open(n)} className={cn("flex min-h-24 flex-1 items-center gap-3 rounded-fact p-3 text-start transition-colors sm:gap-4.5 sm:pe-5 sm:ps-4", n.is_read ? "bg-surface hover:bg-background" : "bg-goldTint")}>
                  <img src={notificationPhoto(n.notification_type)} alt="" loading="lazy" className="h-18 w-21 shrink-0 rounded-tile object-cover" />
                  <span className="min-w-0 flex-1">
                    <b className="line-clamp-2 text-label text-textPrimary">{n.title}</b>
                    <span className="line-clamp-2 text-body text-textSecondary">{n.body}</span>
                  </span>
                  <span className="flex shrink-0 items-center gap-2.5 whitespace-nowrap text-caption text-textSecondary">
                    {elapsed(n.created_at)}
                    {!n.is_read && <i role="img" aria-label="لم يُقرأ" className="h-2.5 w-2.5 rounded-full bg-gold" />}
                  </span>
                </button>
              ))}
            </section>
          ))}
          {total > LIMIT && <div className="p-3"><Pagination offset={offset} limit={LIMIT} total={total} onChange={load} /></div>}
        </Panel>
        <NotificationPrefs />
      </div>
    </PageShell>
  );
}
