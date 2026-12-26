import type { ReactNode } from "react";
import Link from "@/components/nav/MarketLink";
import { ToolVisual } from "@/components/tools/ToolCard";
import * as AppIcons from "@/lib/core/themes/app_icons";
import { buttonClass } from "@/components/ui/buttonClass";
import { cn } from "@/lib/utils";

interface Promo { title: string; text: string; cta: string; href: string; visual: ReactNode; night?: boolean }

const Vote = ({ on, icon, children }: { on?: boolean; icon: ReactNode; children: string }) => (
  <span className={cn("inline-flex items-center gap-2 rounded-full px-4.5 py-2.5 text-body", on ? "bg-gold font-bold text-onGold" : "bg-surface/[.14] font-semibold text-onPrimary")}>{icon}{children}</span>
);

/** ما يفعله القارئ في كل تصنيف قبل أن يقرأ أو بعده. */
const PROMOS: Record<string, Promo> = {
  buying: {
    title: "احسب قسطك قبل أن تقرأ", text: "كل مربع شهر، والأصفر حصّة الربح.", cta: "حاسبة الأقساط", href: "/tools/installment", night: true,
    visual: (
      <span className="flex flex-1 items-center px-7 pt-7">
        <span className="mx-auto grid w-full max-w-search grid-cols-12 gap-[7px]">
          {Array.from({ length: 36 }, (_, i) => <i key={i} className={cn("aspect-square rounded-md", i > 31 ? "bg-gold" : "bg-surface/20")} />)}
        </span>
      </span>
    ),
  },
  renting: { title: "كم إيجارًا يناسب دخلك؟", text: "اكتب دخلك، وترى حدّك والشقق التي تحته.", cta: "حاسبة الإيجار", href: "/tools/rent-affordability", visual: <ToolVisual slug="rent-affordability" /> },
  market: { title: "متى يستردّ العقار ثمنه؟", text: "كل عمود سنة، والأبيض ما بعد الاسترداد.", cta: "حاسبة العائد", href: "/tools/rental-yield", visual: <ToolVisual slug="rental-yield" /> },
  tips: { title: "كم يكلّف بناء بيتك؟", text: "العظم والتشطيب والطوارئ، بأسعار منطقتك.", cta: "حاسبة البناء", href: "/tools/construction-cost", visual: <ToolVisual slug="construction-cost" />, night: true },
  city_guide: { title: "كم مترًا في أرضك؟", text: "لكل بلد وحداته، وهذه كلها بالمتر.", cta: "محوّل المساحات", href: "/tools/area-converter", visual: <ToolVisual slug="area-converter" /> },
  safety: {
    title: "شُكّ قبل أن تدفع", text: "بلاغات يكتبها المستخدمون ويصوّتون عليها.", cta: "بلاغات الاحتيال", href: "/reports", night: true,
    visual: (
      <span className="m-auto flex flex-col items-start gap-3.5 p-7">
        <b className="text-title text-onPrimary">طلب عربونًا قبل المعاينة</b>
        <span className="flex flex-wrap gap-2">
          <Vote on icon={<AppIcons.like weight="Bold" className="h-5 w-5" />}>صحيح</Vote>
          <Vote icon={<AppIcons.dislike className="h-5 w-5" />}>غير صحيح</Vote>
        </span>
      </span>
    ),
  },
};

/** بطاقة الأداة بجانب المقال الأوّل. */
export function BlogPromo({ category }: { category: string }) {
  const p = PROMOS[category] ?? PROMOS.buying;
  return (
    <Link href={p.href} className="group flex flex-col overflow-hidden rounded-3xl bg-primary text-onPrimary">
      <span aria-hidden className={cn("relative flex min-h-60 flex-1 overflow-hidden", p.night && "bg-mapNight")}>{p.visual}</span>
      <span className="block px-7 pb-7 pt-6.5">
        <b className="block text-h2">{p.title}</b>
        <span className="mb-4 mt-1 block text-body text-onDark">{p.text}</span>
        <span className={buttonClass({ variant: "gold", fullWidth: true })}>{p.cta}</span>
      </span>
    </Link>
  );
}
