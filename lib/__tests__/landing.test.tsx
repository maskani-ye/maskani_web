// @vitest-environment jsdom
// بوّابة الأسواق: النقر وحده يختار. كان مرور المؤشّر يختار، فيتبدّل السوق في
// الطريق من القائمة إلى زرّ الدخول وينتهي الجميع في آخر سوق فيها.
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import LandingClient, { type Market } from "@/app/LandingClient";
import { MARKETS } from "@/lib/markets";

let cityId = "";
vi.mock("@/context/CityContext", () => ({ useCity: () => ({ cityId }) }));
vi.mock("@/context/CountryContext", () => ({ useCountry: () => ({ code: "YE" }) }));

const markets: Market[] = MARKETS.map((code) => ({ code, nameAr: `سوق-${code}`, nameEn: code, citiesAr: "", citiesEn: "", count: 0 }));
const row = (code: string) => screen.getByRole("link", { name: new RegExp(`^سوق-${code}`) });
const enter = () => screen.getByRole("link", { name: /^ادخل سوق/ });
const plate = (code: string) => document.querySelector(`.markets-plate[href$="#${code}"]`)!;

afterEach(() => { cleanup(); cityId = ""; });

describe("بوّابة الأسواق", () => {
  it("يبقى السوق المختار مهما مرّ المؤشّر على غيره", () => {
    render(<LandingClient markets={markets} />);
    fireEvent.click(row("jo"));
    for (const code of ["eg", "iq", "om"]) {
      fireEvent.mouseEnter(row(code));
      fireEvent.pointerEnter(plate(code), { pointerType: "mouse" });
    }
    expect(enter().textContent).toContain("سوق-jo");
    expect(row("jo").getAttribute("aria-current")).toBe("true");
  });

  it.each([...MARKETS])("النقر على أرض %s في الخريطة أو على اسمها يختارها", (code) => {
    render(<LandingClient markets={markets} />);
    fireEvent.click(plate(code));
    expect(enter().getAttribute("href")).toBe(`/location?market=${code}&next=/${code}`);
    fireEvent.click(row(code === "ye" ? "sa" : "ye"));
    fireEvent.click(document.querySelector(`.markets-name-${code}`)!);
    expect(enter().textContent).toContain(`سوق-${code}`);
  });

  it("كل سوق رابط يعمل قبل وصول الكود، ومن له مدينة يدخل سوقه مباشرة", () => {
    cityId = "5";
    render(<LandingClient markets={markets} />);
    expect(row("ye").getAttribute("href")).toBe("/ye");
    expect(row("sa").getAttribute("href")).toBe("/location?market=sa&next=/sa");
    expect(plate("eg").closest("a")!.getAttribute("href")).toBe("/location?market=eg&next=/eg");
  });
});
