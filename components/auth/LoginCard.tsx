"use client";

import { useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { GoogleSignInButton } from "@/components/auth/GoogleSignInButton";
import { LogoMark } from "@/components/brand/Logo";
import { useAuth } from "@/context/AuthContext";

/** ما يُقال ويُفعل عند الدخول، في الصفحة وفي النافذة. */
export function LoginCard({ onDone, onSkip, as: Title = "h1" }: { onDone: () => void; onSkip: () => void; as?: "h1" | "h2" }) {
  const { loginWithGoogle } = useAuth();
  const [busy, setBusy] = useState(false);

  const enter = async (idToken: string) => {
    setBusy(true);
    try {
      await loginWithGoogle(idToken);
      toast.success("تم تسجيل الدخول");
      onDone();
    } catch {
      toast.error("تعذّر تسجيل الدخول، حاول مرة أخرى");
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <LogoMark className="h-16 w-16" />
      <Title className="mt-5.5 text-h1 text-textPrimary">سجّل الدخول لتكمل</Title>
      <p className="mb-6.5 mt-1.5 text-body-lg text-textSecondary">تحفظ عقاراتك، وتراسل أصحابها، وتنشر إعلانك.</p>
      <GoogleSignInButton onCredential={enter} disabled={busy} />
      <button type="button" onClick={onSkip} className="mt-2 flex min-h-13 w-full items-center justify-center rounded-xl text-body font-bold text-primary hover:bg-primary-50">تصفّح دون تسجيل</button>
      <p className="mt-3 text-center text-caption text-textSecondary">
        بالمتابعة توافق على <Link href="/terms" className={LEGAL}>الشروط</Link> <Link href="/privacy" className={LEGAL}>وسياسة الخصوصية</Link>
      </p>
    </>
  );
}

const LEGAL = "whitespace-nowrap font-semibold text-primary underline";
