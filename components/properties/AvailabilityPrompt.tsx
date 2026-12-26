"use client";

import { useState } from "react";
import { api, getErrorMessage } from "@/lib/api";
import { endpoints } from "@/lib/endpoints";
import { Button } from "@/components/ui/Button";
import { Panel, PanelTitle } from "@/components/layout/PageShell";
import { countText } from "@/lib/utils";
import { toast } from "sonner";

/** «هل ما زال متاحًا؟» — يظهر لصاحب العقار حين يقترب انتهاء العرض.
 *
 *  يغلق حلقة الطزاجة من طرفيها: العقار المباع لا يبقى منشورًا شهرين، والعقار
 *  الحيّ لا ينطفئ صامتًا. القرار بضغطة واحدة — لا شاشة تحرير كاملة. */
export function AvailabilityPrompt({
  propertyId,
  expiresAt,
  onDone,
}: {
  propertyId: number;
  expiresAt?: string | null;
  onDone?: () => void;
}) {
  const [busy, setBusy] = useState<"confirm" | "sold" | null>(null);
  const [done, setDone] = useState(false);

  if (done || !expiresAt) return null;

  const daysLeft = Math.ceil(
    (new Date(expiresAt).getTime() - Date.now()) / (1000 * 60 * 60 * 24),
  );
  // لا نزعج المالك إلا في آخر أسبوع — قبل ذلك لا قيمة للسؤال.
  if (daysLeft > 7) return null;

  const confirm = async () => {
    setBusy("confirm");
    try {
      await api.post(endpoints.confirmPropertyAvailability(propertyId));
      toast.success("أُكّد توفّر العقار");
      setDone(true);
      onDone?.();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusy(null);
    }
  };

  const markSold = async () => {
    setBusy("sold");
    try {
      await api.patch(endpoints.propertyStatus(propertyId), { status: "sold_rented" });
      toast.success("سُجّل أن العقار بيع أو أُجّر");
      setDone(true);
      onDone?.();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusy(null);
    }
  };

  return (
    <Panel className="flex flex-col">
      <PanelTitle note={daysLeft > 0 ? `ينتهي عرضه خلال ${countText(daysLeft, ["يوم واحد", "يومين", "أيام", "يومًا"])}. أكّد توفّره ليبقى ظاهرًا.` : "انتهى عرضه. أكّد توفّره ليعود للظهور."}>
        هل ما زال العقار متاحًا؟
      </PanelTitle>
      <div className="mt-auto flex flex-wrap gap-2.5 pt-5">
        <Button variant="gold" onClick={confirm} loading={busy === "confirm"} disabled={busy !== null}>نعم، ما زال متاحًا</Button>
        <Button variant="soft" onClick={markSold} loading={busy === "sold"} disabled={busy !== null}>بيع أو أُجّر</Button>
      </div>
    </Panel>
  );
}
