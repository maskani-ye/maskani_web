"use client";

import { useEffect, useSyncExternalStore } from "react";

/** ما تصرّح به الصفحة المفتوحة للترويسة التي فوقها. */
const page: { market: string | null; backdrop: string | null } = { market: null, backdrop: null };
type Key = keyof typeof page;

const listeners = new Set<() => void>();
const set = (key: Key, value: string | null) => { page[key] = value; listeners.forEach((l) => l()); };
const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };

function useDeclare(key: Key, value: string) {
  useEffect(() => { set(key, value); return () => set(key, null); }, [key, value]);
}

const usePage = (key: Key) => useSyncExternalStore(subscribe, () => page[key], () => null);

/** بلد الصفحة المفتوحة حين تكون عن بلد بعينه: ترويستها بخريطته، لا بخريطة سوق الزائر. */
export function PageMarket({ code }: { code: string }) {
  useDeclare("market", code);
  return null;
}

/** صفحة تفرش خريطتها خلف الترويسة، فتقف أزرارها على أرضية بيضاء. */
export function PageBackdrop() {
  useDeclare("backdrop", "map");
  return null;
}

export const usePageMarket = () => usePage("market");
export const usePageBackdrop = () => usePage("backdrop") !== null;
