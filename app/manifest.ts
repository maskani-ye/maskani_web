import type { MetadataRoute } from "next";
import { AppLightColors } from "@/lib/core/themes/app_colors";

// بيان تطبيق الويب (PWA) — يجعل الموقع قابلاً للتثبيت على الهواتف ويُحسّن إشارات
// الجوّال في محرّكات البحث. الألوان من هوية مسكني.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "مسكني — المنصة العقارية الاجتماعية",
    short_name: "مسكني",
    description:
      "منصة عقارية اجتماعية في ستّة أسواق عربية — بيع وإيجار العقارات، خدمات، طلبات، ومجتمع لمكافحة الاحتيال العقاري.",
    start_url: "/",
    display: "standalone",
    background_color: AppLightColors.background,
    theme_color: AppLightColors.primary,
    lang: "ar",
    dir: "rtl",
    categories: ["business", "shopping", "lifestyle"],
    icons: [
      // ⚠️ **مصدران لا مصدرٌ واحد.** `any` تقبل الشفّافة وتُعرض كما هي، أمّا
      // `maskable` فيقصّها أندرويد دائرياً ويفرض عليها خلفية — فالشفّافة تخرج
      // مشوّهة. لكلٍّ ملفُّها: المُفرَّغة للمتصفّح، والمصمتة بهامش أمان للتثبيت.
      { src: "/icon.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icon-maskable.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
