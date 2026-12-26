import { formatPrice } from "@/lib/utils";
import type { MarketContextData } from "@/types";
import { Panel, PanelTitle } from "@/components/layout/PageShell";

/**
 * سياق السوق حول هذا العقار — حقائق محسوبة من مخزون المنصّة.
 *
 * ⚠️ **الغرض قيمةٌ للقارئ أوّلاً، وهو ما يجعله مقبولاً لدى جوجل ثانياً.** صفحة
 * العقار كانت بضع عشرات من الكلمات الفريدة فوق قالبٍ مكرّر — وهذا تعريف
 * «المحتوى منخفض القيمة» الذي أوقف أدسنس. والعلاج ليس حشواً مولَّداً (هو
 * بعينه ما عوقبنا عليه) بل **أرقاماً لا توجد في المصدر الأصليّ**: موقع السعر
 * من وسيط الحيّ والمدينة، وسعر المتر، والعائد الإيجاريّ المقدَّر.
 *
 * ⚠️ **ولا يُعرض شيءٌ لا نثق به.** الخادم يحجب كل مستوى عيّنته دون العتبة،
 * ويُلغي أي فرقٍ يتجاوز الحدّ المعقول (خطأ إدخالٍ غالباً). فغياب القسم هنا
 * سلامةٌ لا نقص.
 */
export function MarketContext({
  data, cityName, neighborhoodName, offerType,
}: {
  data?: MarketContextData | null;
  cityName?: string | null;
  neighborhoodName?: string | null;
  offerType?: string | null;
}) {
  if (!data) return null;

  const cur = data.currency;
  const rent = offerType !== "sale";
  const unit = rent ? "الإيجار" : "السعر";

  // مقارنةٌ واحدة تُصدَّر للعنوان: الحيّ أدقّ من المدينة حين يتوفّر.
  const ref = data.neighborhood ?? data.city;
  const refName = data.neighborhood ? neighborhoodName : cityName;
  const diff = ref?.diff_pct ?? null;

  const rows: { label: string; value: string }[] = [];

  if (data.city?.median != null) {
    rows.push({
      label: `وسيط ${unit} في ${cityName || "المدينة"}`,
      value: `${formatPrice(data.city.median, cur)} (${data.city.count} عقاراً مشابهاً)`,
    });
  }
  if (data.neighborhood?.median != null) {
    rows.push({
      label: `وسيط ${unit} في ${neighborhoodName || "الحيّ"}`,
      value: `${formatPrice(data.neighborhood.median, cur)} (${data.neighborhood.count} عقاراً)`,
    });
  }
  if (data.price_per_m2 != null) {
    const refM2 = data.neighborhood?.median_per_m2 ?? data.city?.median_per_m2;
    rows.push({
      label: "سعر المتر المربّع لهذا العقار",
      value: formatPrice(data.price_per_m2, cur)
        + (refM2 != null ? ` · الوسيط ${formatPrice(refM2, cur)}` : ""),
    });
  }
  if (data.rental_yield_pct != null) {
    rows.push({
      label: "العائد الإيجاريّ المقدَّر",
      value: `${data.rental_yield_pct}% سنوياً`
        + (data.median_annual_rent != null
            ? ` (وسيط الإيجار ${formatPrice(data.median_annual_rent, cur)})` : ""),
    });
  }

  if (rows.length === 0) return null;

  return (
    <Panel>
      <PanelTitle note={diff != null && refName ? `${unit} هنا ${diff === 0 ? "مطابق لوسيط" : `${Math.abs(diff)}% ${diff > 0 ? "أعلى من" : "أقل من"} وسيط`} العقارات المشابهة في ${refName}.` : undefined}>
        موقع السعر من السوق
      </PanelTitle>
      <dl className="mt-4 grid gap-x-10 md:grid-cols-2">
        {rows.map((r) => (
          <div key={r.label} className="flex min-h-14 items-center justify-between gap-4 border-b border-divider py-2.5">
            <dt className="text-body text-textSecondary">{r.label}</dt>
            <dd className="text-body font-semibold text-textPrimary">{r.value}</dd>
          </div>
        ))}
      </dl>
      {/* رقم محسوب من عيّنة يجب أن يُعرف مصدره وحدّه. */}
      <p className="mt-4 text-caption text-textHint">محسوبة من عقارات مسكني المعروضة الآن بالنوع والعرض نفسيهما، بالوسيط لا المتوسط، وبلا الأسعار الشاذة.</p>
    </Panel>
  );
}
