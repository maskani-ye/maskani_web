import { afterEach, describe, expect, it, vi } from "vitest";
import { byAge, notificationPhoto, routeForNotification } from "@/lib/notifications";
import type { Notification } from "@/types";

const note = (notification_type: string, data: Record<string, unknown> = {}, created_at = "2026-12-26T09:00:00") =>
  ({ id: 1, notification_type, data, created_at, title: "", body: "", is_read: false }) as unknown as Notification;

afterEach(() => vi.useRealTimers());

describe("وجهة الإشعار", () => {
  it.each([
    ["new_message", { conversation_id: 4, property_id: 9 }, "/chat/4"],
    ["price_drop", { property_id: 9 }, "/properties/9"],
    ["demand_match", { property_id: 9, request_id: 3 }, "/properties/9"],
    ["request_offer", { request_id: 3 }, "/requests/3"],
    ["new_offer", { service_request_id: 5 }, "/jobs/5"],
    ["report_updated", { report_id: 2 }, "/reports/2"],
    ["new_follower", { follower_id: 7 }, "/users/7"],
    ["verification_rejected", {}, "/profile#verify"],
    ["helpdesk_reply", {}, "/help"],
  ])("%s", (type, data, path) => expect(routeForNotification(note(type, data))).toBe(path));

  it("بلا بيانات لا وجهة", () => expect(routeForNotification(note("new_comment"))).toBeNull());
  it("لكل نوع صورة، والجديد له صورة عامّة", () => {
    expect(notificationPhoto("price_drop")).toBe("/photos/house.webp");
    expect(notificationPhoto("anything")).toBe("/photos/bright.webp");
  });
});

it("الإشعارات مجموعات بعمرها، والمجموعة الفارغة لا تظهر", () => {
  vi.useFakeTimers().setSystemTime(new Date("2026-12-26T12:00:00"));
  const groups = byAge([note("a"), note("b", {}, "2026-12-22T10:00:00"), note("c", {}, "2026-11-01T10:00:00")]);
  expect(groups.map((g) => [g.label, g.items.length])).toEqual([["اليوم", 1], ["هذا الأسبوع", 1], ["أقدم", 1]]);
  expect(byAge([note("a")]).map((g) => g.label)).toEqual(["اليوم"]);
});
