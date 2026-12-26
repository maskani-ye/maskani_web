"use client";

import { useState } from "react";
import { Bubble } from "@/components/chat/Bubble";
import { AudioPlayer } from "@/components/chat/AudioPlayer";
import { Lightbox } from "@/components/ui/Lightbox";
import { fileNameFromUrl, formatBytes } from "@/lib/chatAttachments";
import * as AppIcons from "@/lib/core/themes/app_icons";
import { cn } from "@/lib/utils";
import type { Attachment } from "@/types";

const Spinner = ({ className }: { className?: string }) => <AppIcons.refresh aria-hidden className={cn("animate-spin", className)} />;

/** حال المرفق قبل أن يصل: يُرفع، أو لم يُرسل. */
function Covered({ a }: { a: Attachment }) {
  if (a.status !== "uploading" && a.status !== "failed") return null;
  return <span className="absolute inset-0 grid place-items-center bg-primaryDark/55 text-caption font-semibold text-surface">{a.status === "failed" ? "لم تُرسل" : <Spinner className="h-6 w-6" />}</span>;
}

/** مرفقات رسالة: الصور معًا في إطار واحد، وما سواها في فقاعة. */
export function MessageAttachments({ attachments, mine }: { attachments: Attachment[]; mine: boolean }) {
  const [open, setOpen] = useState<number | null>(null);
  const pictures = attachments.filter((a) => a.type === "image" || a.type === "video");
  const images = pictures.filter((a) => a.type === "image" && a.url).map((a) => a.url);
  const rest = attachments.filter((a) => a.type === "audio" || a.type === "file");
  return (
    <>
      {pictures.length > 0 && (
        <div className={cn("grid w-full max-w-pictures gap-1.5 rounded-2xl p-1.5", pictures.length > 1 && "grid-cols-2", mine ? "self-start rounded-es-lg bg-primary" : "self-end rounded-ee-lg bg-background")}>
          {pictures.map((a) => (
            <span key={a.id} className={cn("relative overflow-hidden rounded-tile bg-divider", pictures.length > 1 ? "h-35" : "h-60")}>
              {a.type === "video"
                ? <video src={a.url || a.local_url} poster={a.thumbnail_url ?? undefined} controls playsInline className="h-full w-full object-cover" />
                : <button type="button" aria-label="كبّر الصورة" disabled={!a.url} onClick={() => setOpen(images.indexOf(a.url))} className="block h-full w-full"><img src={a.local_url || a.thumbnail_url || a.url} alt="صورة مرفقة" className="h-full w-full object-cover" /></button>}
              <Covered a={a} />
            </span>
          ))}
        </div>
      )}
      {rest.map((a) => (
        <Bubble key={a.id} mine={mine}>
          {a.status === "failed" ? <span>لم يُرسل</span>
            : a.status === "uploading" || !a.url ? <span className="flex items-center gap-2"><Spinner className="h-4.5 w-4.5" />يُرسل الآن…</span>
              : a.type === "audio" ? <AudioPlayer src={a.url} durationMs={a.duration_ms} mine={mine} /> : <FileLink a={a} />}
        </Bubble>
      ))}
      {open !== null && <Lightbox images={images} index={open} onIndex={setOpen} title="صور المحادثة" label={(i) => `صورة ${i + 1} من المحادثة`} />}
    </>
  );
}

function FileLink({ a }: { a: Attachment }) {
  return (
    <a href={a.url} target="_blank" rel="noopener noreferrer" download className="flex items-center gap-3">
      <AppIcons.documentText aria-hidden className="h-6 w-6 shrink-0" />
      <span className="min-w-0"><span className="block truncate font-semibold">{fileNameFromUrl(a.url) || "ملف"}</span>{!!a.size_bytes && <span className="block text-caption opacity-80">{formatBytes(a.size_bytes)}</span>}</span>
    </a>
  );
}
