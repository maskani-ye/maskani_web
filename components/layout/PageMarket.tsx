"use client";

import { useEffect, useSyncExternalStore } from "react";

let current: string | null = null;
const listeners = new Set<() => void>();
const set = (code: string | null) => { current = code; listeners.forEach((l) => l()); };
const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };

/** بلد الصفحة المفتوحة حين تكون عن بلد بعينه: ترويستها بخريطته، لا بخريطة سوق الزائر. */
export function PageMarket({ code }: { code: string }) {
  useEffect(() => { set(code); return () => set(null); }, [code]);
  return null;
}

export const usePageMarket = () => useSyncExternalStore(subscribe, () => current, () => null);
