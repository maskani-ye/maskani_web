"use client";

import { useState } from "react";
import { toast } from "sonner";
import { PhotoPanel } from "@/components/cards/PhotoPanel";
import { PanelTitle } from "@/components/layout/PageShell";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { offersText } from "@/components/cards/shell";
import { api, getErrorMessage } from "@/lib/api";

/** ما يفعله صاحب الطلب في طلبه: يرى ما وصل، ويطلب الترشيح، ويغلق. */
export function OwnerPanel({ path, photo, offers, open, onClosed, matchLabel, matching, onMatch }: {
  /** `/requests/5` أو `/jobs/5` */
  path: string; photo: string; offers: number; open: boolean; onClosed: () => void; matchLabel: string; matching: boolean; onMatch: () => void;
}) {
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);
  const close = async () => {
    setBusy(true);
    try {
      await api.post(`${path}/close/`);
      onClosed();
      setAsking(false);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };
  return (
    <PhotoPanel photo={photo}>
      <PanelTitle note={!open ? "لا يستقبل عروضًا جديدة." : offers ? `وصلك ${offersText(offers)}، وتجدها أسفل الصفحة.` : "نخبرك فور وصول أول عرض."}>{open ? "طلبك منشور" : "طلبك مغلق"}</PanelTitle>
      <div className="mt-5 flex flex-col gap-2.5">
        <Button variant="gold" fullWidth loading={matching} onClick={onMatch}>{matchLabel}</Button>
        {open && <Button variant="outline" fullWidth onClick={() => setAsking(true)}>أغلق الطلب</Button>}
      </div>
      <ConfirmDialog open={asking} title="إغلاق الطلب" message="لن يصلك عليه عرض جديد، وتبقى العروض التي وصلتك." confirmLabel="أغلق الطلب" loading={busy} onConfirm={close} onCancel={() => setAsking(false)} />
    </PhotoPanel>
  );
}
