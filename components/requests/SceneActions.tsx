import { offersText } from "@/components/cards/shell";
import { ShareButton } from "@/components/ui/ShareButton";

/** فوق مشهد الطلب: كم عرضًا وصله، ومشاركته. */
export function SceneActions({ offers, title, text }: { offers: number; title: string; text: string }) {
  return (
    <div className="absolute end-4 top-4 flex items-center gap-2">
      {offers > 0 && <span className="rounded-full bg-surface px-4 py-2 text-caption font-semibold text-textPrimary shadow-e2">{offersText(offers)}</span>}
      <ShareButton title={title} text={text} className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-surface text-textPrimary shadow-e2" />
    </div>
  );
}
