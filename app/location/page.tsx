import type { Metadata } from "next";
import { Suspense } from "react";
import LocationClient from "./LocationClient";

/** اختيار المدينة. `noindex`: خطوة إعداد لا محتوى، والروابط منها تُتبع. */
export const metadata: Metadata = {
  title: "اختر مدينتك",
  description: "حدّد دولتك ومدينتك لعرض العقارات والخدمات المتاحة حولك.",
  robots: { index: false, follow: true },
};

export default function LocationPage() {
  // `useSearchParams` في المكوّن تلزمه `Suspense` وإلا فشل توليد الصفحة.
  return (
    <Suspense fallback={<div className="location" />}>
      <LocationClient />
    </Suspense>
  );
}
