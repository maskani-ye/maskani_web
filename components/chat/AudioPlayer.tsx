"use client";

import { useEffect, useRef, useState } from "react";
import { formatClock } from "@/lib/chatAttachments";
import * as AppIcons from "@/lib/core/themes/app_icons";
import { cn, cssVars } from "@/lib/utils";

/**
 * رسالة صوتية: تشغيل وشريط يُسحب ومدّة. المدّة من الخادم أوّلًا، لأن تسجيلات
 * المتصفّح تقول «لا نهاية» قبل أن تُشغَّل.
 */
export function AudioPlayer({ src, durationMs, mine }: { src: string; durationMs?: number | null; mine: boolean }) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [current, setCurrent] = useState(0);
  const [duration, setDuration] = useState(durationMs != null ? durationMs / 1000 : 0);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    const on: Record<string, () => void> = {
      timeupdate: () => setCurrent(audio.currentTime),
      loadedmetadata: () => { if (Number.isFinite(audio.duration) && audio.duration > 0) setDuration(audio.duration); },
      ended: () => { setPlaying(false); setCurrent(0); },
      play: () => setPlaying(true),
      pause: () => setPlaying(false),
    };
    on.durationchange = on.loadedmetadata;
    Object.entries(on).forEach(([k, f]) => audio.addEventListener(k, f));
    return () => Object.entries(on).forEach(([k, f]) => audio.removeEventListener(k, f));
  }, []);

  const toggle = () => {
    const audio = audioRef.current;
    if (!audio) return;
    if (audio.paused) void audio.play().catch(() => setPlaying(false));
    else audio.pause();
  };
  const seek = (t: number) => { if (audioRef.current) audioRef.current.currentTime = t; setCurrent(t); };

  return (
    <div className="flex w-60 max-w-full items-center gap-2.5">
      <audio ref={audioRef} src={src} preload="metadata" />
      <button type="button" onClick={toggle} aria-label={playing ? "أوقف" : "شغّل الرسالة الصوتية"} className={cn("inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full", mine ? "bg-surface/20" : "bg-primary text-onPrimary")}>
        {playing ? <AppIcons.pause weight="Bold" className="h-5 w-5" /> : <AppIcons.play weight="Bold" className="h-5 w-5" />}
      </button>
      <span className="min-w-0 flex-1">
        <span className="relative flex h-5 items-center">
          <span className={cn("h-1.5 w-full overflow-hidden rounded-full", mine ? "bg-surface/30" : "bg-primary-200")}>
            <span style={cssVars({ done: `${duration ? (current / duration) * 100 : 0}%` })} className={cn("block h-full w-[var(--done)] rounded-full", mine ? "bg-gold" : "bg-primary")} />
          </span>
          <input type="range" min={0} max={duration || 0} step={0.1} value={Math.min(current, duration || 0)} onChange={(e) => seek(Number(e.target.value))} aria-label="موضع التشغيل" className="absolute inset-0 w-full cursor-pointer opacity-0" />
        </span>
        <span className="block text-caption tabular-nums opacity-80">{formatClock(playing || current ? current : duration)}</span>
      </span>
    </div>
  );
}
