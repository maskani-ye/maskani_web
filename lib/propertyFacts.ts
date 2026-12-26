import type { ComponentType } from "react";
import * as AppIcons from "@/lib/core/themes/app_icons";
import { westernDigits } from "@/lib/digits";
import { formatNumber, furnishingLabels, offerTypeLabels, propertyTypeName } from "@/lib/utils";
import type { Property } from "@/types";

type Icon = ComponentType<{ className?: string }>;
export interface Fact { key: string; Icon: Icon; value: string; label: string }

const FLOORS = "الأرضي|الأول|الثاني|الثالث|الرابع|الخامس|السادس|السابع|الثامن|التاسع|العاشر|الأخير";
const FEATURES: [keyof Property, string][] = [
  ["has_elevator", "مصعد"], ["has_parking", "موقف سيارة"], ["has_garden", "حديقة"], ["has_pool", "مسبح"], ["has_security", "أمن وحراسة"],
  ["has_internet", "إنترنت"], ["has_ac", "تكييف"], ["has_generator", "مولد كهربائي"], ["has_storage", "غرفة تخزين"], ["pets_allowed", "يسمح بالحيوانات"],
];

const count = (n: number, one: string, two: string, few: string, many: string) => ({ value: n === 1 ? "1" : formatNumber(n), label: n === 1 ? one : n === 2 ? two : n <= 10 ? few : many });

/** ما كتبه المعلن في الوصف ولا حقل له: الدور والمداخل. يُقرأ من كلامه ولا يُستنتج. */
function written(text: string): Fact[] {
  const out: Fact[] = [];
  const floor = text.match(new RegExp(`الدور\\s+(${FLOORS})(?![\\u0600-\\u06FF])`))?.[1];
  if (floor) out.push({ key: "floor", Icon: AppIcons.layers, value: floor, label: "الدور" });
  if (/مدخل مستقل/.test(text)) out.push({ key: "entrance", Icon: AppIcons.key, value: "مستقل", label: "المدخل" });
  else if (/مدخلان/.test(text)) out.push({ key: "entrance", Icon: AppIcons.key, value: "مدخلان", label: "المداخل" });
  return out;
}

/** الحقائق بترتيب أهمّيتها. ما لا قيمة له لا يظهر. */
export function propertyFacts(p: Property): Fact[] {
  const text = westernDigits(p.description ?? "");
  const facts: (Fact | null)[] = [
    p.rooms ? { key: "rooms", Icon: AppIcons.bed, ...count(p.rooms, "غرفة", "غرفتان", "غرف", "غرفة") } : null,
    p.bathrooms ? { key: "baths", Icon: AppIcons.bath, ...count(p.bathrooms, "حمّام", "حمّام", "حمّامات", "حمّامًا") } : null,
    Number(p.area) ? { key: "area", Icon: AppIcons.ruler, value: `${formatNumber(Number(p.area))} م²`, label: "المساحة" } : null,
    p.floor != null ? { key: "floor", Icon: AppIcons.layers, value: formatNumber(p.floor), label: "الدور" } : null,
    ...written(text).filter((f) => p.floor == null || f.key !== "floor"),
    p.furnishing ? { key: "furnishing", Icon: AppIcons.armchair, value: furnishingLabels[p.furnishing], label: "التأثيث" } : null,
    { key: "type", Icon: AppIcons.buildings2, value: propertyTypeName(p.property_type).split(" أو ")[0], label: "النوع" },
    { key: "offer", Icon: AppIcons.tagPrice, value: offerTypeLabels[p.offer_type] ?? "", label: "العرض" },
    { key: "city", Icon: AppIcons.mapPoint, value: p.neighborhood || p.city_name || "", label: p.neighborhood ? "الحي" : "المدينة" },
  ];
  return facts.filter((f): f is Fact => !!f?.value);
}

/** أربع حقائق في صفّ واحد ممتلئ، وما زاد يُذكر مع الوصف. */
export const FACTS_ROW = 4;

const plain = (s: string) => s.replace(/[^\u0600-\u06FF0-9 ]/g, " ").replace(/[،؛؟]/g, " ").split(/\s+/).map((w) => w.replace(/^(و?ال|بال|لل|ب|ل|و|في)(?=.{2})/, "")).filter(Boolean);

/**
 * الوصف نقاطاً كما كتبها المعلن. تُحذف سطور تكرّر ما في الصفحة: الدور (في
 * الحقائق)، والسعر (في لوحته)، والجملة التي كلّ كلماتها في العنوان.
 */
export function describe(p: Property): { points: string[]; text: string } {
  const facts = propertyFacts(p);
  const lines = westernDigits(p.description ?? "").split("\n").map((l) => l.trim()).filter(Boolean);
  const bulleted = lines.some((l) => l.startsWith("•"));
  const shown = new Set(plain(`${westernDigits(p.title)} ${p.city_name ?? ""}`));
  const extra = [
    ...FEATURES.filter(([k]) => p[k]).map(([, label]) => label),
    ...facts.slice(FACTS_ROW).filter((f) => !["type", "offer", "city"].includes(f.key)).map((f) => `${f.label}: ${f.value}`),
  ];
  const clean = (l: string) => l.replace(/^[•\-]\s*/, "").replace(/\.$/, "");
  if (!bulleted) return { points: [...(lines.length > 1 ? lines.map(clean) : []), ...extra], text: lines.length > 1 ? "" : lines.join("\n") };
  const repeated = (l: string) =>
    (/^الدور\s/.test(l) && facts.slice(0, FACTS_ROW).some((f) => f.key === "floor") && !/[()]/.test(l)) ||
    (Number(p.price) > 0 && /^(الإيجار|السعر)\s*:/.test(l)) ||
    plain(l).every((w) => shown.has(w));
  return { points: [...lines.map(clean).filter((l) => !repeated(l)), ...extra], text: "" };
}

/** «متاحة» للشقة والأرض، و«متاح» للبيت والمحل. */
export function statusText(p: Property): string {
  const type = propertyTypeName(p.property_type).split(" أو ")[0];
  const f = /ة$|^أرض|^غرف/.test(type);
  return ({ available: f ? "متاحة" : "متاح", reserved: f ? "محجوزة" : "محجوز", sold_rented: p.offer_type === "sale" ? (f ? "مباعة" : "مباع") : (f ? "مؤجّرة" : "مؤجّر") } as Record<string, string>)[p.status] ?? "";
}
