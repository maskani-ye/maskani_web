"use client";
import { useEffect, useState } from "react";
import { AppDecorationStyles } from "@/lib/core/themes/app_decoration_styles";

/** هل الشاشة بعمودين (xl)؟ لما لا يُحلّ بالأصناف وحدها: خريطة واحدة تُحمَّل لا اثنتان. */
export function useWide() {
  const [wide, setWide] = useState(true);
  useEffect(() => {
    const m = window.matchMedia(`(min-width: ${AppDecorationStyles.desktop})`);
    const sync = () => setWide(m.matches);
    sync();
    m.addEventListener("change", sync);
    return () => m.removeEventListener("change", sync);
  }, []);
  return wide;
}
