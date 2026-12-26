/**
 * الخريطة البارزة لكل سوق: مواضع المدن والأسماء. الرسم نفسه في
 * `public/map/relief-<سوق>.svg` فيُحمَّل مرّة واحدة لكل الصفحات.
 *
 * الحدود من Overture Maps وOpenStreetMap (رخصة ODbL).
 */
import type { MarketCode } from "@/lib/markets";

export interface ReliefCity {
  /** وسط اللوحة */
  c: [number, number];
  /** التكبير الذي يملأ به شكل المدينة الإطار */
  s: number;
  /** نقطة المدينة */
  p: [number, number];
  /** موضع الاسم ونصف قطر ما يتّسع له */
  l?: [number, number, number];
  n?: string;
}

export interface Relief {
  /** اسم المنطقة، موضعه، ما يتّسع له، ورقم مدينتها في النظام إن كانت مدينةً عندنا */
  names: [string, number, number, number, number][];
  /** البحار والجيران */
  around: [string, number, number][];
  cities: Record<string, ReliefCity>;
}

const FILES: Record<MarketCode, () => Promise<{ default: unknown }>> = {
  ye: () => import("./ye.json"),
  sa: () => import("./sa.json"),
  jo: () => import("./jo.json"),
  eg: () => import("./eg.json"),
  iq: () => import("./iq.json"),
  om: () => import("./om.json"),
};

export async function getRelief(market: MarketCode): Promise<Relief> {
  return (await FILES[market]()).default as Relief;
}
