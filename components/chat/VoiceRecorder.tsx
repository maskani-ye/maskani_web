"use client";

// رسالة صوتية: زرّ خامل، ثم شريط بالمؤقّت ومستوى الصوت أثناء التسجيل. يُبنى ملفّ
// بصيغة المتصفّح ويُسلَّم لـ`onSend`، ورفض الميكروفون يُقال بلا كسر الصفحة.
import { useCallback, useEffect, useRef, useState } from "react";
import * as AppIcons from "@/lib/core/themes/app_icons";
import { toast } from "sonner";
import { formatClock } from "@/lib/chatAttachments";
import { cssVars } from "@/lib/utils";

interface VoiceRecorderProps {
  onSend: (file: File, durationMs: number) => void;
  onRecordingChange?: (recording: boolean) => void;
  disabled?: boolean;
}

const BAR_COUNT = 24;

function pickMimeType(): string {
  if (typeof MediaRecorder === "undefined") return "";
  const candidates = ["audio/webm;codecs=opus", "audio/webm", "audio/ogg;codecs=opus", "audio/mp4"];
  return candidates.find((t) => MediaRecorder.isTypeSupported(t)) ?? "";
}

export function VoiceRecorder({ onSend, onRecordingChange, disabled }: VoiceRecorderProps) {
  const [recording, setRecording] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [levels, setLevels] = useState<number[]>(() => new Array(BAR_COUNT).fill(0.08));
  const [supported, setSupported] = useState(true);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const startTimeRef = useRef(0);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const rafRef = useRef<number | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const cancelledRef = useRef(false);

  useEffect(() => {
    setSupported(
      typeof MediaRecorder !== "undefined" &&
        typeof navigator !== "undefined" &&
        !!navigator.mediaDevices?.getUserMedia,
    );
  }, []);

  const cleanup = useCallback(() => {
    if (timerRef.current) clearInterval(timerRef.current);
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    timerRef.current = null;
    rafRef.current = null;
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    if (audioCtxRef.current && audioCtxRef.current.state !== "closed") {
      void audioCtxRef.current.close().catch(() => {});
    }
    audioCtxRef.current = null;
    analyserRef.current = null;
    mediaRecorderRef.current = null;
  }, []);

  useEffect(() => cleanup, [cleanup]);

  const tickLevels = useCallback(() => {
    const analyser = analyserRef.current;
    if (!analyser) return;
    const data = new Uint8Array(analyser.frequencyBinCount);
    analyser.getByteFrequencyData(data);
    let sum = 0;
    for (let i = 0; i < data.length; i += 1) sum += data[i];
    const avg = sum / data.length / 255; // 0..1
    const level = Math.max(0.08, Math.min(1, avg * 2.2));
    setLevels((prev) => [...prev.slice(1), level]);
    rafRef.current = requestAnimationFrame(tickLevels);
  }, []);

  const start = useCallback(async () => {
    if (disabled || recording) return;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      const mimeType = pickMimeType();
      const recorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);
      mediaRecorderRef.current = recorder;
      chunksRef.current = [];
      cancelledRef.current = false;

      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) chunksRef.current.push(e.data);
      };
      recorder.onstop = () => {
        const durationMs = Date.now() - startTimeRef.current;
        const wasCancelled = cancelledRef.current;
        const type = recorder.mimeType || mimeType || "audio/webm";
        const blob = new Blob(chunksRef.current, { type });
        cleanup();
        setRecording(false);
        onRecordingChange?.(false);
        setElapsed(0);
        setLevels(new Array(BAR_COUNT).fill(0.08));
        if (!wasCancelled && blob.size > 0 && durationMs >= 500) {
          const ext = type.includes("mp4") ? "m4a" : type.includes("ogg") ? "ogg" : "webm";
          const file = new File([blob], `voice.${ext}`, { type });
          onSend(file, durationMs);
        }
      };

      // مؤشّر المستوى الحيّ.
      try {
        const AudioCtx =
          window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        const ctx = new AudioCtx();
        audioCtxRef.current = ctx;
        const source = ctx.createMediaStreamSource(stream);
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 256;
        source.connect(analyser);
        analyserRef.current = analyser;
        rafRef.current = requestAnimationFrame(tickLevels);
      } catch {
        /* المؤشّر البصري اختياري */
      }

      startTimeRef.current = Date.now();
      recorder.start();
      setRecording(true);
      onRecordingChange?.(true);
      timerRef.current = setInterval(() => {
        setElapsed(Date.now() - startTimeRef.current);
      }, 200);
    } catch (err) {
      cleanup();
      const denied =
        err instanceof DOMException && (err.name === "NotAllowedError" || err.name === "PermissionDeniedError");
      toast.error(denied ? "اسمح للموقع بالميكروفون من إعدادات المتصفّح" : "لم يبدأ التسجيل، أعد المحاولة");
    }
  }, [disabled, recording, cleanup, onRecordingChange, onSend, tickLevels]);

  const stopAndSend = useCallback(() => {
    const recorder = mediaRecorderRef.current;
    if (!recorder || recorder.state === "inactive") return;
    cancelledRef.current = false;
    recorder.stop();
  }, []);

  const cancel = useCallback(() => {
    const recorder = mediaRecorderRef.current;
    if (!recorder || recorder.state === "inactive") {
      cleanup();
      setRecording(false);
      onRecordingChange?.(false);
      setElapsed(0);
      return;
    }
    cancelledRef.current = true;
    recorder.stop();
  }, [cleanup, onRecordingChange]);

  if (!supported) return null;

  if (!recording) {
    return (
      <button type="button" onClick={start} disabled={disabled} aria-label="سجّل رسالة صوتية" className="-me-2.5 inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-primary hover:bg-primary-100 disabled:opacity-50">
        <AppIcons.microphone className="h-5.5 w-5.5" />
      </button>
    );
  }

  return (
    <div className="flex min-w-0 flex-1 items-center gap-2">
      <button type="button" onClick={cancel} aria-label="ألغِ التسجيل" className="inline-flex h-13 w-13 shrink-0 items-center justify-center rounded-full bg-danger-50 text-danger">
        <AppIcons.trashBinMinimalistic className="h-6 w-6" />
      </button>
      <div className="flex min-h-13 min-w-0 flex-1 items-center gap-3 rounded-full bg-primary-100 px-4.5 text-primary">
        <span className="shrink-0 text-body font-semibold tabular-nums">{formatClock(elapsed / 1000)}</span>
        <span aria-hidden className="flex h-8 min-w-0 flex-1 items-center gap-0.5 overflow-hidden">
          {levels.map((lvl, i) => <span key={i} style={cssVars({ level: `${Math.round(lvl * 100)}%` })} className="h-[var(--level)] w-0.75 shrink-0 rounded-full bg-primary" />)}
        </span>
      </div>
      <button type="button" onClick={stopAndSend} aria-label="أرسل التسجيل" className="inline-flex h-13 w-13 shrink-0 items-center justify-center rounded-full bg-gold text-onGold hover:bg-goldLight">
        <AppIcons.plain2 weight="Bold" className="h-6 w-6" />
      </button>
    </div>
  );
}
