"use client";

import { useEffect, useRef, useState } from "react";

/** هل العنصر قريب من الشاشة؟ لخرائط القوائم: تُرسم حين تُرى وتُزال حين تبتعد. */
export function useInView<T extends HTMLElement>(margin = "300px") {
  const ref = useRef<T>(null);
  const [inView, setInView] = useState(false);
  useEffect(() => {
    if (!ref.current) return;
    const io = new IntersectionObserver(([e]) => setInView(e.isIntersecting), { rootMargin: margin });
    io.observe(ref.current);
    return () => io.disconnect();
  }, [margin]);
  return { ref, inView };
}
