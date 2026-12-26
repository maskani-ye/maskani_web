"use client";

// ─── خريطة أيقونات أصناف الخدمات ────────────────────────────────────────────
// الـ backend يُرسل `icon` كنص (Solar icon-key) مثل: "buildings" | "waterdrop"
// نحوّل المفتاح إلى مكوّن Solar المطابق. أي مفتاح غير معروف → أيقونة افتراضية.

import type { IconProps } from "@solar-icons/react";
import type { ComponentType } from "react";
import * as AppIcons from "@/lib/core/themes/app_icons";

// كل أيقونات Solar تشترك في نفس نوع الـ props
type SolarIcon = ComponentType<IconProps>;

const DEFAULT_ICON: SolarIcon = AppIcons.widget;

// ─── القائمة المنسّقة للأيقونات (تُعرض في IconPicker) ───────────────────────
// هذه المفاتيح متزامنة مع solar_icon_for_key.dart في تطبيق Flutter — أي مفتاح
// هنا يجب أن يُرسم في التطبيق أيضاً. الترتيب هو ترتيب العرض في الشبكة.
export const ICON_KEYS: string[] = [
  "buildings",
  "home",
  "home-smile",
  "map-point",
  "shop",
  "city",
  "garage",
  "key",
  "sofa",
  "bed",
  "bath",
  "tree",
  "ruler-pen",
  "user-hard-hat",
  "hammer",
  "wrench",
  "paint-roller",
  "broom",
  "bolt",
  "waterdrop",
  "wind",
  "lightbulb",
  "settings",
  "scale",
  "shield",
  "wallet",
  "phone",
  "star",
  "checklist",
  "widget",
];

// المفاتيح مُطبَّعة (حروف صغيرة، الفراغات/الشرطات السفلية → شرطة)
const ICON_MAP: Record<string, SolarIcon> = {
  // مباني / مقاولات
  buildings: AppIcons.buildings2, building: AppIcons.buildings2, contractor: AppIcons.buildings2, construction: AppIcons.buildings2,
  // سباكة
  waterdrop: AppIcons.waterdrop, water: AppIcons.waterdrop, plumber: AppIcons.waterdrop, plumbing: AppIcons.waterdrop,
  // كهرباء
  bolt: AppIcons.bolt, electric: AppIcons.bolt, electrician: AppIcons.bolt, electricity: AppIcons.bolt,
  plug: AppIcons.plugCircle,
  // دهان
  "paint-roller": AppIcons.paintRoller, paint: AppIcons.paintRoller, painter: AppIcons.paintRoller,
  palette: AppIcons.palette, "interior-designer": AppIcons.palette, designer: AppIcons.palette,
  // تصميم / هندسة
  ruler: AppIcons.ruler, architect: AppIcons.ruler, design: AppIcons.ruler, engineer: AppIcons.ruler,
  // تنظيف
  broom: AppIcons.broom, clean: AppIcons.broom, cleaner: AppIcons.broom, cleaning: AppIcons.broom,
  washing: AppIcons.washingMachine, laundry: AppIcons.washingMachine,
  // تكييف / تبريد
  snowflake: AppIcons.snowflake, ac: AppIcons.snowflake, "ac-technician": AppIcons.snowflake, cooling: AppIcons.snowflake,
  // صيانة / أدوات
  wrench: AppIcons.settings, maintenance: AppIcons.settings, repair: AppIcons.settings, tools: AppIcons.settings, settings: AppIcons.settings,
  // إشراف
  supervisor: AppIcons.clipboardList, clipboard: AppIcons.clipboardList, checklist: AppIcons.clipboardList,
  // إضاءة / غاز
  bulb: AppIcons.lightbulb, light: AppIcons.lightbulb, lightbulb: AppIcons.lightbulb,
  fire: AppIcons.fire, gas: AppIcons.fire, heating: AppIcons.fire,
  // عام
  home: AppIcons.home2, house: AppIcons.home2, property: AppIcons.home2, apartment: AppIcons.home2,
  "map-point": AppIcons.mapPoint, map: AppIcons.mapPoint, location: AppIcons.mapPoint, land: AppIcons.mapPoint,
  shop: AppIcons.shop, store: AppIcons.shop, commercial: AppIcons.shop,
  pen: AppIcons.penNewSquare, case: AppIcons.case, work: AppIcons.case, widget: AppIcons.widget,
  // مفاتيح القائمة المنسّقة (ICON_KEYS)
  "home-smile": AppIcons.homeSmile,
  "ruler-pen": AppIcons.rulerPen,
  wind: AppIcons.wind, ventilation: AppIcons.wind,
  scale: AppIcons.scale, legal: AppIcons.scale, notary: AppIcons.scale,
  "user-hard-hat": AppIcons.userHandUp, worker: AppIcons.userHandUp, labor: AppIcons.userHandUp,
  hammer: AppIcons.sledgehammer, sledgehammer: AppIcons.sledgehammer, carpenter: AppIcons.sledgehammer,
  key: AppIcons.key, rent: AppIcons.key, keys: AppIcons.key,
  sofa: AppIcons.sofa, furniture: AppIcons.sofa, "living-room": AppIcons.sofa,
  bed: AppIcons.bed, bedroom: AppIcons.bed, room: AppIcons.bed,
  bath: AppIcons.bath, bathroom: AppIcons.bath, wc: AppIcons.bath,
  tree: AppIcons.leaf, leaf: AppIcons.leaf, garden: AppIcons.leaf, nature: AppIcons.leaf,
  city: AppIcons.city, town: AppIcons.city,
  garage: AppIcons.garage, parking: AppIcons.garage,
  shield: AppIcons.shieldCheck, security: AppIcons.shieldCheck, guard: AppIcons.shieldCheck,
  wallet: AppIcons.wallet, price: AppIcons.wallet, budget: AppIcons.wallet, finance: AppIcons.wallet,
  phone: AppIcons.phone, call: AppIcons.phone, contact: AppIcons.phone,
  star: AppIcons.star, rating: AppIcons.star, featured: AppIcons.star,
};

/** يُرجع مكوّن أيقونة Solar المطابق للمفتاح، أو الافتراضي إن لم يوجد. */
export function getServiceIcon(key?: string | null): SolarIcon {
  if (!key) return DEFAULT_ICON;
  const normalized = key.trim().toLowerCase().replace(/[\s_]+/g, "-");
  return ICON_MAP[normalized] ?? DEFAULT_ICON;
}

/** ما يدلّ على مهنة لا على مبنى: «مقاول» مطرقة، و«تكييف» ميزان حرارة. */
const TRADE: Record<string, SolarIcon> = { buildings: AppIcons.sledgehammer, wind: AppIcons.temperature, broom: AppIcons.homeSmile };
export const getTradeIcon = (key?: string | null): SolarIcon => TRADE[key ?? ""] ?? getServiceIcon(key);

/** مكوّن جاهز لعرض أيقونة الصنف مباشرةً من المفتاح. */
export function ServiceIcon({ icon, className }: { icon?: string | null; className?: string }) {
  const Icon = getServiceIcon(icon);
  return <Icon className={className} />;
}

// ─── صورة المهنة ────────────────────────────────────────────────────────────
// صورة عامّة للتخصص تظهر في بطاقة المزوّد وطلب الخدمة. ليست من أعمال المزوّد.
const PHOTO: [RegExp, string][] = [
  [/كهرب/, "electric"], [/سباك/, "plumb"], [/مهندس|مشرف/, "plans"], [/داخلي/, "living"],
  [/مقاول|بناء/, "site"], [/تنظيف/, "bright"],
];

export function servicePhoto(category: unknown): string {
  const name = typeof category === "string" ? category : (category as { name_ar?: string } | null)?.name_ar ?? "";
  return `/photos/${PHOTO.find(([rule]) => rule.test(name))?.[1] ?? "worker"}.webp`;
}
