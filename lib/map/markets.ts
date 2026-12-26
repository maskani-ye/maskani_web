/**
 * خريطة الأسواق في بوّابة مسكني: موضع كل اسم ومدينة، والصورة التي تظهر معه.
 * الرسم في `public/map/markets.svg` بمقاس 1440 في 900. الحدود من Natural Earth.
 *
 * فتح سوق سابع يحتاج شكله في الملفّ وسطراً هنا؛ بلا ذلك يبقى في القائمة وحدها.
 */
import type { MarketCode } from "@/lib/markets";

type Text = { ar: string; en: string };

export interface MarketShape {
  /** موضع اسم الدولة */
  name: [number, number];
  /** المدن: موضعها، واسمها، وجهة الاسم منها */
  cities: [number, number, Text, "right" | "left"][];
  /** الصورة: موضعها وتعليقها وصاحبها */
  photo: { at: [number, number]; caption: Text; credit?: string };
}

export const MARKET_SHAPES: Record<MarketCode, MarketShape> = {
  ye: {
    name: [628, 714],
    cities: [
      [548, 720, { ar: "صنعاء", en: "Sana'a" }, "right"], [569, 788, { ar: "عدن", en: "Aden" }, "left"],
      [548, 757, { ar: "إب", en: "Ibb" }, "right"], [674, 742, { ar: "حضرموت", en: "Hadramout" }, "left"],
    ],
    photo: { at: [742, 738], caption: { ar: "شبام، حضرموت", en: "Shibam, Hadramout" }, credit: "Jialiang Gao, CC BY-SA 3.0" },
  },
  sa: {
    name: [540, 500],
    cities: [
      [613, 465, { ar: "الرياض", en: "Riyadh" }, "left"], [420, 555, { ar: "جدة", en: "Jeddah" }, "right"],
      [699, 416, { ar: "الدمام", en: "Dammam" }, "left"], [352, 359, { ar: "تبوك", en: "Tabuk" }, "right"],
      [504, 644, { ar: "أبها", en: "Abha" }, "right"],
    ],
    photo: { at: [128, 600], caption: { ar: "برج المملكة، الرياض", en: "Kingdom Centre, Riyadh" } },
  },
  jo: {
    name: [338, 262],
    cities: [[336, 254, { ar: "عمّان", en: "Amman" }, "right"]],
    photo: { at: [64, 112], caption: { ar: "وسط عمّان", en: "Central Amman" } },
  },
  eg: {
    name: [196, 410],
    cities: [
      [216, 311, { ar: "القاهرة", en: "Cairo" }, "left"], [182, 277, { ar: "الإسكندرية", en: "Alexandria" }, "right"],
      [259, 482, { ar: "أسوان", en: "Aswan" }, "left"],
    ],
    photo: { at: [64, 610], caption: { ar: "أهرامات الجيزة", en: "Giza pyramids" } },
  },
  iq: {
    name: [540, 236],
    cities: [
      [553, 213, { ar: "بغداد", en: "Baghdad" }, "left"], [640, 298, { ar: "البصرة", en: "Basra" }, "left"],
      [521, 118, { ar: "الموصل", en: "Mosul" }, "left"],
    ],
    photo: { at: [716, 96], caption: { ar: "ساحة قلعة أربيل", en: "Erbil Citadel square" } },
  },
  om: {
    name: [876, 588],
    cities: [
      [916, 496, { ar: "مسقط", en: "Muscat" }, "left"], [801, 676, { ar: "صلالة", en: "Salalah" }, "right"],
      [869, 475, { ar: "صحار", en: "Sohar" }, "left"],
    ],
    photo: { at: [748, 740], caption: { ar: "قصر العلم، مسقط", en: "Al Alam Palace, Muscat" } },
  },
};
