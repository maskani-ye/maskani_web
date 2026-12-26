"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";

// ما يتنحّى له الإعلان العائم ما دام على الشاشة: إعلان داخل الصفحة (فلا يرى الزائر
// الإعلان نفسه مرّتين)، وآخر سطر في التذييل (فلا يبقى تحته رابط لا يُنقر).
let count = 0;
const listeners = new Set<() => void>();
const add = (n: number) => { count += n; listeners.forEach((l) => l()); };
const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };

/** يُعلن أنّ هذا العنصر على الشاشة حين يُرى نصفه. */
export function useOnScreen<T extends HTMLElement>(ready = true) {
  const ref = useRef<T>(null);
  const [seen, setSeen] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!ready || !el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver((entries) => setSeen(entries[entries.length - 1].isIntersecting), { threshold: 0.5 });
    io.observe(el);
    return () => { io.disconnect(); setSeen(false); };
  }, [ready]);

  useEffect(() => {
    if (!seen) return;
    add(1);
    return () => add(-1);
  }, [seen]);

  return { ref, seen };
}

export const useFloatBlocked = () => useSyncExternalStore(subscribe, () => count > 0, () => false);
