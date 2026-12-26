import type { Metadata } from "next";
import { Suspense } from "react";
import LoginClient from "./LoginClient";

/** الدخول بحساب Google. الصفحات الخاصّة تحوّل إليها وتعود بعد النجاح. */
export const metadata: Metadata = {
  title: "تسجيل الدخول",
  robots: { index: false, follow: true },
};

export default function LoginPage() {
  // `useSearchParams` في المكوّن تلزمه `Suspense` وإلا فشل توليد الصفحة.
  return (
    <Suspense fallback={<div className="min-h-dvh bg-mapLand" />}>
      <LoginClient />
    </Suspense>
  );
}
