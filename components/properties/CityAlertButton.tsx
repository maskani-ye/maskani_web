"use client";

import { useState } from "react";
import { api } from "@/lib/api";
import { getPushToken } from "@/lib/push";
import { toast } from "sonner";
import * as AppIcons from "@/lib/core/themes/app_icons";
import { buttonClass } from "@/components/ui/buttonClass";

// اشتراك الزائر في تنبيهات مدينة — بلا تسجيل دخول.
//
// الأرقام التي أوجبته: 2,335 زيارة أسبوعياً · مستخدم واحد عاد · صفر بحث محفوظ
// (لأن حفظ البحث يشترط حساباً). هذا الزرّ يطلب إذن المتصفّح فقط: نقرة واحدة،
// بلا اسم ولا هاتف ولا بريد — ويعود الزائر من تلقائه حين ينزل عقار يخصّه.
export default function CityAlertButton({
  cityId, cityName, offerType,
}: { cityId: number | string; cityName: string; offerType?: string }) {
  const [state, setState] = useState<"idle" | "busy" | "done">("idle");

  async function subscribe() {
    setState("busy");
    const token = await getPushToken();
    if (!token) {
      // الرفض قرارُ مستخدم لا عطل — نوضّح بلا لوم ولا تكرار للطلب.
      toast.error("لتفعيل التنبيه اسمح بالإشعارات من إعدادات المتصفّح");
      setState("idle");
      return;
    }
    try {
      await api.post("/notifications/guest-alerts/", {
        registration_id: token, city: cityId, offer_type: offerType || "",
      });
      toast.success(`سنُنبّهك بأي عقار جديد في ${cityName}`);
      setState("done");
    } catch {
      toast.error("تعذّر تفعيل التنبيه، حاول مرّة أخرى");
      setState("idle");
    }
  }

  return (
    <button type="button" onClick={subscribe} disabled={state !== "idle"} className={buttonClass({ variant: "white", className: "shadow-e2 disabled:opacity-100" })}>
      {state === "done" ? <AppIcons.checkCircle weight="Bold" className="h-5 w-5 text-success" /> : <AppIcons.bell className="h-5 w-5" />}
      {state === "done" ? "سننبّهك بالجديد" : state === "busy" ? "نفعّل التنبيه…" : "نبّهني بالجديد"}
    </button>
  );
}
