"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { PhotoDrop } from "@/components/forms/fields";
import { Panel, PanelTitle } from "@/components/layout/PageShell";
import { Avatar } from "@/components/ui/Avatar";
import { Button } from "@/components/ui/Button";
import { Note } from "@/components/ui/Note";
import { api, getErrorMessage } from "@/lib/api";
import * as AppIcons from "@/lib/core/themes/app_icons";
import { compressImage } from "@/lib/imageCompression";
import type { User } from "@/types";

interface Request { status: "pending" | "approved" | "rejected"; review_note: string }

/** توثيق الحساب: كيف سيظهر الاسم، ومستند تراه الإدارة وحدها. */
export function VerifyPanel({ user }: { user: User }) {
  const [request, setRequest] = useState<Request | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  // 404 يعني أنه لم يطلب بعد.
  useEffect(() => { if (!user.is_verified) api.get<Request>("/verification/my/").then((r) => setRequest(r.data?.status ? r.data : null)).catch(() => {}); }, [user.is_verified]);
  const pending = request?.status === "pending";

  const send = async () => {
    if (!file) return void toast.error("أرفق المستند أولًا");
    setBusy(true);
    try {
      const body = new FormData();
      body.append("document", file.type.startsWith("image/") ? await compressImage(file) : file);
      const { data } = await api.post<Request>("/verification/request/", body, { headers: { "Content-Type": "multipart/form-data" } });
      setRequest(data);
      setFile(null);
    } catch (err) { toast.error(getErrorMessage(err)); }
    finally { setBusy(false); }
  };

  return (
    <Panel className="flex flex-col">
      <div id="verify" className="flex scroll-mt-5 flex-wrap items-center justify-between gap-3.5">
        <PanelTitle>{user.is_verified ? "حسابك موثّق" : "وثّق حسابك"}</PanelTitle>
        <span className="flex items-center gap-2 rounded-pill bg-background py-1.5 pe-3.5 ps-2 text-body font-semibold text-textPrimary">
          <Avatar src={user.avatar} name={user.full_name} className="h-8 w-8" />
          {user.full_name}
          <AppIcons.verifiedCheck weight="Bold" aria-hidden className="h-5 w-5 text-primary" />
        </span>
      </div>
      <p className="mb-4 mt-1 text-body text-textSecondary">{user.is_verified ? "هكذا يظهر اسمك على كل إعلان ومحادثة." : "هكذا يظهر اسمك بعد المراجعة."}</p>
      {request?.status === "rejected" && <Note className="mb-4">لم يُقبل طلبك السابق{request.review_note && `: ${request.review_note}`}. أرفق مستندًا آخر.</Note>}
      {!user.is_verified && (
        <>
          <PhotoDrop accept="image/*,application/pdf" Icon={file || pending ? AppIcons.checkCircle : AppIcons.documentText} busy={busy}
            title={pending ? "وصل مستندك" : file?.name ?? "أرفق مستندًا يثبت هويتك"} note={pending ? "نراجعه ونخبرك في الإشعارات" : "تراه إدارة مسكني فقط"}
            onFiles={([f]) => setFile(f)} className="min-h-37.5 flex-1" />
          <Button onClick={send} loading={busy} disabled={pending} fullWidth className="mt-4">{pending ? "طلبك قيد المراجعة" : "إرسال الطلب"}</Button>
        </>
      )}
    </Panel>
  );
}
