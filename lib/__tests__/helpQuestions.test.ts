import { describe, expect, it } from "vitest";
import { HELP_QUESTIONS } from "@/lib/helpQuestions";

describe("أسئلة المساعدة", () => {
  it("لكل سؤال جواب، ولا سؤال يتكرّر", () => {
    expect(HELP_QUESTIONS.every(({ q, a }) => q.length > 5 && a.length > 10)).toBe(true);
    expect(new Set(HELP_QUESTIONS.map(({ q }) => q)).size).toBe(HELP_QUESTIONS.length);
  });
});
