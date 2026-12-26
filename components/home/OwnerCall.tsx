import Link from "@/components/nav/MarketLink";
import { NightMap } from "@/components/map/NightMap";
import { buttonClass } from "@/components/ui/buttonClass";

/** دعوة صاحب العقار: خريطة ليلية ودبّوس مسكني في المكان الذي ينتظر عقاره. */
export function OwnerCall() {
  return (
    <section className="relative min-h-call-sm overflow-hidden rounded-3xl text-onPrimary sm:min-h-call">
      <NightMap className="absolute inset-0" fade />
      <div className="relative px-8 pt-8.5">
        <h2 className="text-balance text-call">عندك عقار؟ ضعه على الخريطة</h2>
        <p className="mt-2 text-body-lg text-onDark">تنشره في دقائق، ويصل إليك الباحثون على رقمك مباشرة.</p>
      </div>
      <div className="absolute inset-x-8 bottom-7 flex flex-wrap gap-2.5">
        <Link href="/properties/create" className={buttonClass({ variant: "gold" })}>أضف عقارك</Link>
        <Link href="/offices" className={buttonClass({ variant: "white" })}>للمكاتب العقارية</Link>
      </div>
    </section>
  );
}
