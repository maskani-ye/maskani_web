import Link from "@/components/nav/MarketLink";
import { buttonClass } from "@/components/ui/buttonClass";

const CALLS: Record<string, { title: string; text: string; cta: string }> = {
  "area-converter": { title: "حوّل مساحة أرضك الآن", text: "بوحدات اليمن وبقية الأسواق.", cta: "محوّل المساحات" },
  "construction-cost": { title: "قدّر تكلفة بنائك الآن", text: "العظم والتشطيب والطوارئ، بأسعار منطقتك.", cta: "حاسبة البناء" },
  installment: { title: "احسب قسطك الآن", text: "كم تدفع كل شهر، وكم منه ربح.", cta: "حاسبة الأقساط" },
  "rental-yield": { title: "احسب عائد عقارك الآن", text: "ومتى يستردّ العقار ثمنه.", cta: "حاسبة العائد" },
  "rent-affordability": { title: "اعرف حدّ إيجارك الآن", text: "من دخلك، ومعه الشقق التي تحته.", cta: "حاسبة الإيجار" },
};

/** ختام المقال: الأداة التي تحسب ما شرحه، أو عقارات سوقه حين لا أداة له. */
export function ArticleTool({ tool, market, marketName }: { tool?: string; market: string | null; marketName: string }) {
  const call = tool ? CALLS[tool] : undefined;
  const { title, text, cta, href } = call
    ? { ...call, href: `/tools/${tool}` }
    : { title: marketName ? `شاهد عقارات ${marketName} على الخريطة` : "شاهد العقارات على الخريطة", text: "بأسعارها وأماكنها، وتكلّم أصحابها مباشرة.", cta: "تصفّح العقارات", href: market ? `/${market}/properties` : "/properties" };
  return (
    <div className="mt-8.5 flex flex-wrap items-center gap-4.5 rounded-2xl bg-primary px-6.5 py-5.5 text-onPrimary">
      <div className="min-w-55 flex-1">
        <b className="block text-h3">{title}</b>
        <span className="text-body text-onDark">{text}</span>
      </div>
      <Link href={href} className={buttonClass({ variant: "gold" })}>{cta}</Link>
    </div>
  );
}
