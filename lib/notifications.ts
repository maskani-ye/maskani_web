import type { Notification } from "@/types";

/** وجهة الإشعار من نوعه وبياناته، أو null حين لا صفحة له. تحاكي `notification_router` في التطبيق. */
export function routeForNotification(n: Notification): string | null {
  const d = n.data || {};
  const pick = (...keys: string[]) => keys.map((k) => d[k]).find(Boolean) ?? null;
  const to = {
    chat: pick("conversation_id", "conversation"),
    properties: pick("property_id", "property"),
    jobs: pick("service_request_id"),
    requests: pick("request_id", "request"),
    reports: pick("report_id", "fraud_report_id", "report"),
    users: pick("user_id", "user", "follower_id", "rater_id"),
  };
  const link = (...order: (keyof typeof to)[]) => { const k = order.find((x) => to[x]); return k ? `/${k}/${to[k]}` : null; };

  switch (n.notification_type) {
    case "helpdesk_reply": return "/help";
    case "verification_approved":
    case "verification_rejected": return "/profile#verify";
    // المطابقة العكسية: في صفحة العقار قسم الطلبات التي تطابقه.
    case "demand_match":
    case "property_expiring":
    case "price_drop": return link("properties");
    case "new_follower":
    case "new_rating": return link("users");
    case "city_daily_digest": return "/properties";
  }
  return link("chat", "properties", "jobs", "requests", "reports", "users");
}

const PHOTOS: Record<string, string> = {
  new_message: "living", helpdesk_reply: "living",
  new_offer: "apt", request_offer: "apt", offer_accepted: "apt", demand_match: "apt",
  new_service_request: "site", new_rating: "site",
  price_drop: "house", property_interest: "house", property_expiring: "house", new_comment: "house",
  report_updated: "tower", new_follower: "warm", verification_approved: "warm", verification_rejected: "warm",
};
/** صورة تميّز نوع الإشعار في القائمة. */
export const notificationPhoto = (type: string) => `/photos/${PHOTOS[type] ?? "bright"}.webp`;

/** اليوم، ثم هذا الأسبوع، ثم ما قبله. */
export function byAge(list: Notification[]): { label: string; items: Notification[] }[] {
  const today = new Date().setHours(0, 0, 0, 0);
  const week = today - 6 * 86_400_000;
  const at = (n: Notification) => new Date(n.created_at).getTime();
  return [
    { label: "اليوم", items: list.filter((n) => at(n) >= today) },
    { label: "هذا الأسبوع", items: list.filter((n) => at(n) < today && at(n) >= week) },
    { label: "أقدم", items: list.filter((n) => at(n) < week) },
  ].filter((g) => g.items.length);
}
