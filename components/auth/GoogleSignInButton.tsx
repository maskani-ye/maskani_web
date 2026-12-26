"use client";

import { useEffect, useRef, useState } from "react";
import { buttonClass } from "@/components/ui/buttonClass";
import { cn } from "@/lib/utils";

const GSI_SRC = "https://accounts.google.com/gsi/client";
// مفتاح الويب عام (يُضمَّن في كل تطبيق ويب) — قيمة احتياطية تضمن عمل الزر دائماً
const CLIENT_ID =
  process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID ||
  "949638322663-9obmv221sp4upceq3b5gsmre70urnemi.apps.googleusercontent.com";

// نُحمّل سكربت GIS مرة واحدة فقط عبر promise مشترك على مستوى الوحدة
let gsiPromise: Promise<void> | null = null;

function loadGsi(): Promise<void> {
  if (typeof window === "undefined") return Promise.resolve();
  if (window.google?.accounts?.id) return Promise.resolve();
  if (gsiPromise) return gsiPromise;

  gsiPromise = new Promise<void>((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(`script[src="${GSI_SRC}"]`);
    if (existing) {
      if (window.google?.accounts?.id) return resolve();
      existing.addEventListener("load", () => resolve());
      existing.addEventListener("error", () => reject(new Error("gsi-load-failed")));
      return;
    }
    const script = document.createElement("script");
    script.src = GSI_SRC;
    script.async = true;
    script.defer = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error("gsi-load-failed"));
    document.head.appendChild(script);
  });

  return gsiPromise;
}

interface GoogleSignInButtonProps {
  /** يُستدعى مع الـ id_token (JWT) عند نجاح تسجيل الدخول عبر جوجل */
  onCredential: (idToken: string) => void;
  /** تعطيل التفاعل أثناء المعالجة */
  disabled?: boolean;
}

export function GoogleSignInButton({ onCredential, disabled }: GoogleSignInButtonProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const callbackRef = useRef(onCredential);
  callbackRef.current = onCredential;

  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    if (!CLIENT_ID) {
      setError("لم يتم ضبط معرّف جوجل (Google Client ID)");
      return;
    }

    loadGsi()
      .then(() => {
        if (cancelled || !window.google || !containerRef.current) return;

        window.google.accounts.id.initialize({
          client_id: CLIENT_ID,
          callback: (response) => {
            if (response?.credential) callbackRef.current(response.credential);
          },
          cancel_on_tap_outside: true,
        });

        window.google.accounts.id.renderButton(containerRef.current, {
          type: "standard", theme: "outline", size: "large", text: "continue_with", shape: "rectangular", locale: "ar",
          width: Math.min(400, containerRef.current.clientWidth),
        });

        setReady(true);
      })
      .catch(() => {
        if (!cancelled) setError("تعذّر تحميل خدمة جوجل، تحقّق من اتصالك بالإنترنت");
      });

    return () => {
      cancelled = true;
      window.google?.accounts?.id?.cancel();
    };
  }, []);

  // زرّ Google إطارٌ من عندهم لا يقبل تصميماً: يقع شفّافاً فوق زرّنا ويلتقط النقر.
  return (
    <>
      <div className={cn("relative h-13 overflow-hidden rounded-xl focus-within:ring-4 focus-within:ring-gold", disabled && "pointer-events-none opacity-60")}>
        <span aria-hidden className={buttonClass({ fullWidth: true, className: !ready ? "opacity-60" : undefined })}>
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-surface"><img src="/google.svg" alt="" width={20} height={20} /></span>
          المتابعة بحساب Google
        </span>
        <div ref={containerRef} className="absolute inset-0 origin-top scale-y-[1.3] opacity-0" />
      </div>
      {error && <p role="alert" className="mt-2 text-center text-caption text-danger-700">{error}</p>}
    </>
  );
}
