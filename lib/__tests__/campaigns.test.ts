import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  campaignClickUrl,
  detectPlatform,
  fetchCampaigns,
} from "@/lib/campaigns";

const fetchMock = vi.fn();

beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

const servedQuery = () => new URL(fetchMock.mock.calls[0][0] as string).searchParams;

describe("fetchCampaigns", () => {
  it("يطلب slides بالموضع والدولة بحروف كبيرة، والدولة تغلب المدينة", async () => {
    fetchMock.mockResolvedValueOnce(new Response("[]", { status: 200 }));
    await fetchCampaigns("blog_article", { country: "ye", city: 5, platform: "android" });
    const url = fetchMock.mock.calls[0][0] as string;
    expect(url).toContain("/campaigns/slides/?");
    const q = servedQuery();
    expect(q.get("placement")).toBe("blog_article");
    expect(q.get("country")).toBe("YE");
    expect(q.has("city")).toBe(false);
    expect(q.get("platform")).toBe("android");
  });

  it("بلا دولة تُرسَل المدينة ليشتقّ الخادم السوق", async () => {
    fetchMock.mockResolvedValueOnce(new Response("[]", { status: 200 }));
    await fetchCampaigns("properties_list", { city: 12 });
    expect(servedQuery().get("city")).toBe("12");
    expect(servedQuery().has("country")).toBe(false);
  });

  it("الموضوع يُسقط الفارغ ويُجمع بمسافات ويُقصّ عند 400 حرف", async () => {
    fetchMock.mockResolvedValue(new Response("[]", { status: 200 }));
    await fetchCampaigns("tool_page", { topic: ["دونم", null, "", undefined, "فدان"] });
    expect(servedQuery().get("topic")).toBe("دونم فدان");

    fetchMock.mockClear();
    await fetchCampaigns("tool_page", { topic: ["أ".repeat(500)] });
    expect(servedQuery().get("topic")).toHaveLength(400);

    fetchMock.mockClear();
    await fetchCampaigns("tool_page", { topic: [null] });
    expect(servedQuery().has("topic")).toBe(false);
  });

  it("200 يُرجع الإعلانات بترتيبها، وأيّ حالة أخرى = لا إعلان", async () => {
    const c = [{ id: 3, headline: "h" }, { id: 1, headline: "g" }];
    fetchMock.mockResolvedValueOnce(new Response(JSON.stringify(c), { status: 200 }));
    expect(await fetchCampaigns("app_home")).toEqual(c);
    fetchMock.mockResolvedValueOnce(new Response(null, { status: 204 }));
    expect(await fetchCampaigns("app_home")).toEqual([]);
    fetchMock.mockResolvedValueOnce(new Response("err", { status: 500 }));
    expect(await fetchCampaigns("app_home")).toEqual([]);
  });

  it("لا يرمي أبداً: فشل الشبكة أو JSON معطوب = لا إعلان", async () => {
    fetchMock.mockRejectedValueOnce(new TypeError("blocked"));
    expect(await fetchCampaigns("site_wide")).toEqual([]);
    fetchMock.mockResolvedValueOnce(new Response("not json", { status: 200 }));
    expect(await fetchCampaigns("site_wide")).toEqual([]);
  });

  it("رابط النقرة يمرّ بالخادم ليعدّها", () => {
    expect(campaignClickUrl(9)).toMatch(/\/campaigns\/9\/click\/$/);
  });
});

describe("detectPlatform", () => {
  const ua = (userAgent: string, maxTouchPoints = 0) =>
    vi.stubGlobal("navigator", { userAgent, maxTouchPoints });

  it("أندرويد وآيفون من وكيل المتصفّح", () => {
    ua("Mozilla/5.0 (Linux; Android 14; Pixel 8)");
    expect(detectPlatform()).toBe("android");
    ua("Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)");
    expect(detectPlatform()).toBe("ios");
  });

  it("آيباد يتنكّر Macintosh فيكشفه اللمس، والماك بلا لمس كمبيوتر", () => {
    ua("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)", 5);
    expect(detectPlatform()).toBe("ios");
    ua("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)", 0);
    expect(detectPlatform()).toBe("desktop");
    ua("Mozilla/5.0 (Windows NT 10.0; Win64; x64)");
    expect(detectPlatform()).toBe("desktop");
  });
});
