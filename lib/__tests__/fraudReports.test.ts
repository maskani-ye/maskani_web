import { describe, expect, it } from "vitest";
import { credibility, fraudLabel, initialsOf, maskPhone, stepsOf } from "@/lib/fraudReports";
import type { FraudType } from "@/types";

describe("البلاغات", () => {
  it("الاسم والرقم لا يظهران كاملين", () => {
    expect(initialsOf("سالم أحمد العبدي")).toBe("س. أ.");
    expect(maskPhone("+967 712 345 678")).toBe("71X XXX X78");
    expect(maskPhone("+967 712 345 678")).not.toContain("345");
    expect(maskPhone("123")).toBe("");
  });

  it("النسبة من الأصوات، ولا نسبة قبل أوّل صوت", () => {
    expect(credibility({ votes_credible: 3, votes_not_credible: 1 })).toEqual({ votes: 4, percent: 75 });
    expect(credibility({ votes_credible: 0, votes_not_credible: 0 }).percent).toBeNull();
  });

  it("النوع غير المعروف يُكتب «أخرى»", () => {
    expect(fraudLabel("fake_photos")).toBe("صور ليست للعقار");
    expect(fraudLabel("new_kind" as FraudType)).toBe("أخرى");
  });

  it("كل سطر أو جملة خطوة، والجملة الواحدة تبقى نصًّا", () => {
    expect(stepsOf("طلب عربونًا\nثم أغلق هاتفه")).toEqual(["طلب عربونًا", "ثم أغلق هاتفه"]);
    expect(stepsOf("أرسل صورًا. طلب التحويل. اختفى.")).toHaveLength(3);
    expect(stepsOf("طلب عربونًا")).toEqual([]);
  });
});
