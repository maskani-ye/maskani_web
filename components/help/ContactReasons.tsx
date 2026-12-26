"use client";

import { useState } from "react";
import Link from "@/components/nav/MarketLink";
import { buttonClass } from "@/components/ui/buttonClass";
import * as AppIcons from "@/lib/core/themes/app_icons";
import { cn } from "@/lib/utils";

interface Reason { label: string; Icon: AppIcons.Icon; title: string; text: string; cta: string; href: string; photo: string }

const REASONS: Reason[] = [
  { label: "عندي سؤال أو مشكلة", Icon: AppIcons.questionCircle, title: "مركز المساعدة", text: "القناة الأسرع. أسئلة بأجوبة جاهزة، وإن لم تجد جوابك كتبت لنا ويردّ عليك الفريق.", cta: "افتح مركز المساعدة", href: "/help", photo: "living" },
  { label: "تعرّضت لاحتيال", Icon: AppIcons.shieldWarning, title: "ارفع بلاغًا", text: "يظهر بلاغك للجميع ويصوّت عليه المستخدمون، ويراجعه فريقنا.", cta: "ارفع بلاغًا الآن", href: "/reports/create", photo: "tower" },
  { label: "أريد إزالة محتوى", Icon: AppIcons.documentText, title: "إزالة محتوى أو حقوق", text: "أرسل رابط الصفحة وسبب الطلب، ونردّ عليك في الإشعارات.", cta: "أرسل الطلب", href: "/help#write", photo: "cream" },
];

/** سبب التواصل يختار القناة: لا رسالة عامّة تضيع بين الأقسام. */
export function ContactReasons({ phone }: { phone: string }) {
  const [at, setAt] = useState(0);
  const reasons = phone
    ? [...REASONS, { label: "أفضّل الاتصال", Icon: AppIcons.phone, title: "هاتف الفريق", text: "متاح أيضًا على واتساب، على الرقم نفسه.", cta: "اتصل بالفريق", href: `tel:${phone}`, photo: "ibb" }]
    : REASONS;
  const { title, text, cta, href, photo } = reasons[at];
  const action = { className: buttonClass({ variant: "gold" }), children: <>{cta}<AppIcons.arrowLeft aria-hidden className="h-5 w-5" /></> };

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)]">
      <div role="tablist" aria-label="سبب التواصل" className="flex min-w-0 flex-col gap-3.5">
        {reasons.map(({ label, Icon }, i) => (
          <button key={label} type="button" role="tab" aria-selected={i === at} aria-controls="reason" onClick={() => setAt(i)}
            className={cn("flex min-h-24 flex-1 items-center gap-4.5 rounded-tab border px-6.5 py-4.5 text-start transition-colors", i === at ? "border-primary bg-primary text-onPrimary" : "border-divider bg-surface text-textPrimary hover:bg-primary-200")}>
            <Icon aria-hidden className="h-7.5 w-7.5 shrink-0" />
            <b className="flex-1 text-h3">{label}</b>
            <AppIcons.altArrowLeft aria-hidden className="h-5 w-5 shrink-0" />
          </button>
        ))}
      </div>
      <section id="reason" role="tabpanel" className="flex min-w-0 flex-col overflow-hidden rounded-2xl border border-divider bg-surface text-textPrimary md:rounded-3xl">
        <div className="relative min-h-75 flex-1"><img key={photo} src={`/photos/${photo}.webp`} alt="" className="absolute inset-0 h-full w-full object-cover" /></div>
        <div className="px-7.5 pb-7.5 pt-7">
          <h2 className="text-h1">{title}</h2>
          <p className="mb-5 mt-2 min-h-14.5 text-body-lg text-textSecondary">{text}</p>
          {href.startsWith("tel:") ? <a href={href} {...action} /> : <Link href={href} {...action} />}
        </div>
      </section>
    </div>
  );
}
