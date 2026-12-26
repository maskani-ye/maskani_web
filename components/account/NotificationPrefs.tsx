"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { MoreFields } from "@/components/forms/fields";
import { Panel, PanelTitle } from "@/components/layout/PageShell";
import { Tiles } from "@/components/ui/Choice";
import { Switch } from "@/components/ui/Switch";
import { api, getErrorMessage } from "@/lib/api";

type Prefs = Record<string, boolean | string>;
const PATH = "/notifications/preferences/";

const MAIN = [
  { key: "messages", title: "الرسائل", note: "كل رسالة جديدة" },
  { key: "properties", title: "أبحاثي المحفوظة", note: "عقار جديد يطابقها" },
  { key: "favorites", title: "المفضلة", note: "عند انخفاض السعر" },
  { key: "offers", title: "طلباتي", note: "عند وصول عرض" },
  { key: "reports", title: "البلاغات", note: "تحديث على بلاغ رفعته" },
];
const REST = [
  { key: "social", title: "المتابعة والتقييم", note: "من تابعك أو قيّمك أو علّق" },
  { key: "verification", title: "التوثيق", note: "نتيجة طلبك" },
  { key: "system", title: "أخبار مسكني", note: "ما يرسله الفريق للجميع" },
];
/** الاستيراد ينشر مئة عقار في الدفعة، فإشعار لكل واحد يُطفئ الإشعارات كلها: الأصل ملخّص واحد. */
const CITY = [{ value: "daily", label: "ملخّص يومي" }, { value: "instant", label: "كل عقار" }, { value: "off", label: "لا شيء" }];

export function NotificationPrefs() {
  const [prefs, setPrefs] = useState<Prefs | null>(null);
  useEffect(() => { api.get<Prefs>(PATH).then((r) => setPrefs(r.data)).catch(() => setPrefs({})); }, []);

  const set = async (key: string, value: boolean | string) => {
    const before = prefs?.[key] ?? true;
    setPrefs((p) => ({ ...p, [key]: value }));
    try { await api.put(PATH, { [key]: value }); }
    catch (err) { setPrefs((p) => ({ ...p, [key]: before })); toast.error(getErrorMessage(err)); }
  };
  const row = ({ key, title, note }: (typeof MAIN)[number]) => (
    <div key={key} className="flex min-h-19 flex-1 items-center justify-between gap-3 border-t border-divider first:border-t-0">
      <div className="min-w-0">
        <b className="block text-label text-textPrimary">{title}</b>
        <span className="text-caption text-textSecondary">{note}</span>
      </div>
      <Switch label={title} checked={prefs?.[key] !== false} disabled={!prefs} onChange={(on) => set(key, on)} />
    </div>
  );

  return (
    <Panel className="flex flex-col">
      <PanelTitle note="الإيقاف يمنع تنبيه الجهاز فقط، ويبقى الإشعار هنا.">ما الذي يصلك؟</PanelTitle>
      <div className="mt-3 flex flex-1 flex-col">{MAIN.map(row)}</div>
      <MoreFields title="تنبيهات أخرى">
        <div>
          <b className="block text-label text-textPrimary">عقارات جديدة في مدينتي</b>
          <Tiles label="عقارات مدينتي" options={CITY} value={String(prefs?.city_new_properties ?? "daily")} onChange={(v) => set("city_new_properties", v)} small className="mt-2.5" />
        </div>
        <div className="flex flex-col">{REST.map(row)}</div>
      </MoreFields>
    </Panel>
  );
}
