// @vitest-environment jsdom
// البطاقة: شريحة لكل إعلان، تتناوب وحدها، ويُعدّ ظهور كلٍّ حين يأتي دوره لا قبله.
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CampaignDeck } from "@/components/campaigns/CampaignDeck";
import { CampaignFloat } from "@/components/campaigns/CampaignFloat";
import type { Campaign } from "@/lib/campaigns";

const ad = (id: number, over: Partial<Campaign> = {}): Campaign => ({
  id, label: "إعلان", advertiser: `معلن ${id}`, headline: `عنوان ${id}`, body: "", cta_label: "حمّله",
  image: null, target_url: "https://example.com", spotlight_every_hours: 24, ...over,
});
const fetchMock = vi.fn();
const counted = () => fetchMock.mock.calls.map(([u]) => String(u)).filter((u) => u.endsWith("/impression/")).map((u) => Number(u.match(/campaigns\/(\d+)/)![1]));
const now = () => document.querySelector('[data-at="now"]')!.textContent;
// jsdom بلا AnimationEvent، فيستمع React إلى الاسم المسبوق.
const endFill = () => fireEvent(document.querySelector(".deck-fill")!, new Event("webkitAnimationEnd", { bubbles: true }));

beforeEach(() => {
  fetchMock.mockReset().mockResolvedValue(new Response("[]", { status: 200 }));
  vi.stubGlobal("fetch", fetchMock);
  localStorage.clear();
});
afterEach(() => { cleanup(); vi.unstubAllGlobals(); vi.useRealTimers(); });

describe("CampaignDeck", () => {
  it("تتناوب وتعود إلى الأولى، ويُعدّ ظهور كل إعلان مرّة حين يأتي دوره", () => {
    render(<CampaignDeck campaigns={[ad(1), ad(2)]} variant="float" live />);
    expect(now()).toContain("عنوان 1");
    expect(counted()).toEqual([1]);
    endFill();
    expect(now()).toContain("عنوان 2");
    expect(counted()).toEqual([1, 2]);
    endFill();
    expect(now()).toContain("عنوان 1");
    expect(counted()).toEqual([1, 2]);
  });

  it("خارج الشاشة تقف ولا تعدّ", () => {
    const { container } = render(<CampaignDeck campaigns={[ad(1), ad(2)]} variant="page" live={false} />);
    expect(container.querySelector("[data-held]")).not.toBeNull();
    expect(counted()).toEqual([]);
  });

  it("من اختار شريحة بيده وقف التناوب، والسحب ينقل", () => {
    const { container } = render(<CampaignDeck campaigns={[ad(1), ad(2), ad(3)]} variant="float" live />);
    fireEvent.click(screen.getByRole("button", { name: /الإعلان 3 من 3/ }));
    expect(now()).toContain("عنوان 3");
    expect(document.querySelector(".deck-fill")).toBeNull();
    const deck = container.querySelector(".deck")!;
    const drag = (from: number, to: number) => {
      fireEvent.touchStart(deck, { touches: [{ clientX: from }] });
      fireEvent.touchEnd(deck, { changedTouches: [{ clientX: to }] });
    };
    drag(200, 100);
    expect(now()).toContain("عنوان 2");
    drag(100, 200);
    expect(now()).toContain("عنوان 3");
    drag(100, 110);
    expect(now()).toContain("عنوان 3");
  });

  it("إعلان واحد بلا مؤشّر، ووسمه ظاهر دائماً، ونقرته تمرّ بالعدّاد", () => {
    render(<CampaignDeck campaigns={[ad(7, { label: "" })]} variant="page" live />);
    expect(screen.queryAllByRole("button")).toHaveLength(0);
    const a = screen.getByRole("link");
    expect(a.textContent).toContain("إعلان");
    expect(a.getAttribute("href")).toMatch(/\/campaigns\/7\/click\/$/);
    expect(a.getAttribute("rel")).toContain("sponsored");
  });

  it("معاينة اللوحة لا تعدّ ولا تمرّ بالعدّاد", () => {
    render(<CampaignDeck preview campaigns={[ad(7)]} variant="float" live />);
    expect(counted()).toEqual([]);
    expect(screen.getByRole("link").getAttribute("href")).toBe("https://example.com");
  });
});

describe("CampaignFloat", () => {
  const open = async () => {
    vi.useFakeTimers();
    const r = render(<CampaignFloat country="ye" />);
    await act(() => vi.advanceTimersByTimeAsync(2100));
    return r;
  };

  it("تظهر بعد ثانيتين، ومن أغلقها لا تعود إليه قبل المدّة الأقصر", async () => {
    const list = () => Promise.resolve(new Response(JSON.stringify([ad(1), ad(2, { spotlight_every_hours: 5 })]), { status: 200 }));
    fetchMock.mockImplementation(list);
    const first = await open();
    expect(now()).toContain("عنوان 1");
    fireEvent.click(screen.getByRole("button", { name: "إغلاق الإعلان" }));
    expect(document.querySelector(".deck")).toBeNull();
    first.unmount();

    (await open()).unmount();
    expect(document.querySelector(".deck")).toBeNull();
    vi.setSystemTime(Date.now() + 5 * 3600_000);
    await open();
    expect(document.querySelector(".deck")).not.toBeNull();
  });

  it("لا إعلان = لا شيء على الشاشة", async () => {
    const { container } = await open();
    expect(container.innerHTML).toBe("");
  });
});
