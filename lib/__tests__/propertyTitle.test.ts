import { expect, it } from "vitest";
import { titleAndPlace } from "@/lib/propertyTitle";

it("العنوان سطر والمكان سطر، بأرقام الواجهة", () => {
  expect(titleAndPlace({ title: "شقة ٤ غرف للإيجار — خلف فندق الفخامة، إب", city_name: "إب" })).toEqual({ title: "شقة 4 غرف للإيجار", place: "خلف فندق الفخامة، إب" });
  expect(titleAndPlace({ title: "أرض للبيع", city_name: "إب", neighborhood_name: "السبل" })).toEqual({ title: "أرض للبيع", place: "السبل، إب" });
  expect(titleAndPlace({ title: "بيت (مستعجل) للبيع" })).toEqual({ title: "بيت للبيع", place: "" });
});
