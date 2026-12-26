"use client";

// بوّابة الأفعال المحمية: الزائر يتصفّح بحرّية، وتظهر نافذة الدخول حين يطلب
// فعلاً يحتاج حساباً. الصفحات الخاصّة تُحوَّل إلى `/login` عبر `useRequireUser`.
import React, { createContext, useCallback, useContext, useRef, useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { Dialog } from "@/components/ui/Dialog";
import { LoginCard } from "@/components/auth/LoginCard";

interface AuthGateType {
  /** يُعيد true إن كان مسجّلاً (ويشغّل onSuccess)، وإلا يفتح نافذة الدخول ويُعيد false. */
  requireAuth: (onSuccess?: () => void, onCancel?: () => void) => boolean;
}

const AuthGateContext = createContext<AuthGateType | null>(null);

export function AuthGateProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const pending = useRef<{ onSuccess?: () => void; onCancel?: () => void }>({});

  const requireAuth = useCallback(
    (onSuccess?: () => void, onCancel?: () => void) => {
      if (user) {
        onSuccess?.();
        return true;
      }
      if (open) return false; // النافذة مفتوحة بالفعل — لا تُعِد فتحها
      pending.current = { onSuccess, onCancel };
      setOpen(true);
      return false;
    },
    [user, open]
  );

  const close = () => {
    setOpen(false);
    const cb = pending.current.onCancel;
    pending.current = {};
    cb?.();
  };

  const done = () => {
    const cb = pending.current.onSuccess;
    pending.current = {};
    setOpen(false);
    cb?.();
  };

  return (
    <AuthGateContext.Provider value={{ requireAuth }}>
      {children}
      <Dialog open={open} onClose={close} className="max-w-search px-8 pb-7 pt-9 md:px-8 md:pb-7 md:pt-9" hideClose>
        <LoginCard as="h2" onDone={done} onSkip={close} />
      </Dialog>
    </AuthGateContext.Provider>
  );
}

export function useAuthGate() {
  const ctx = useContext(AuthGateContext);
  if (!ctx) throw new Error("useAuthGate must be used within AuthGateProvider");
  return ctx;
}
