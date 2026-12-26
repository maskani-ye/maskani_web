import type { Metadata } from "next";
import { PageBackdrop } from "@/components/layout/PageMarket";
import { Shell } from "@/components/layout/PageShell";
import Link from "@/components/nav/MarketLink";
import { STREET_NOTE } from "@/components/tools/Street";
import { buttonClass } from "@/components/ui/buttonClass";

export const metadata: Metadata = { title: "الصفحة غير موجودة | مسكني", robots: { index: false } };

/** نقطة على خريطة الليل لا شيء عليها: رابط حُذف أو تغيّر. */
export default function NotFound() {
  return (
    <div dir="rtl" className="relative flex min-h-lost flex-1 flex-col text-onPrimary">
      <PageBackdrop />
      <div aria-hidden className="absolute inset-x-0 -top-22 bottom-0 overflow-hidden bg-mapNight">
        <img src="/map/lost.webp" alt="" className="absolute left-1/2 top-1/2 h-225 w-640 max-w-none -translate-x-1/2 -translate-y-1/2" />
        <span className="absolute bottom-2 left-3 text-tiny text-onDark">{STREET_NOTE}</span>
      </div>
      <Shell className="relative flex flex-1 flex-col items-center justify-center pb-15 pt-5 text-center">
        <div aria-hidden className="absolute left-1/2 top-1/2 h-155 w-full max-w-225 -translate-x-1/2 -translate-y-1/2 bg-nightGlow" />
        <span aria-hidden className="relative flex h-57.5 w-57.5 items-center justify-center rounded-full border-3 border-dashed border-gold bg-gold/[.12]">
          <i className="absolute inset-4.5 rounded-full border border-gold/[.35]" />
          <b className="text-lost">404</b>
        </span>
        <h1 className="relative mt-6.5 text-display">لا شيء على هذه النقطة</h1>
        <p className="relative mb-6.5 mt-2 text-body-lg text-primary-200">ربما حُذف الإعلان أو تغيّر رابطه.</p>
        <div className="relative flex flex-wrap justify-center gap-3">
          <Link href="/properties" className={buttonClass({ variant: "gold", size: "lg", className: "px-7" })}>تصفّح العقارات</Link>
          <Link href="/" className={buttonClass({ variant: "white", size: "lg", className: "px-7" })}>الرئيسية</Link>
        </div>
      </Shell>
    </div>
  );
}
