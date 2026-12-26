"use client";

import { useState } from "react";
import * as AppIcons from "@/lib/core/themes/app_icons";
import { buttonClass } from "@/components/ui/buttonClass";

/** مشاركة الصفحة: التطبيقات التي يتداول الناس فيها الروابط، ونسخ الرابط. */
export function ShareBar({ url, title, label = "شاركها" }: { url: string; title: string; label?: string }) {
  const [copied, setCopied] = useState(false);
  const u = encodeURIComponent(url), t = encodeURIComponent(title);
  const links = [
    { name: "واتساب", href: `https://wa.me/?text=${t}%20${u}` },
    { name: "تيليجرام", href: `https://t.me/share/url?url=${u}&text=${t}` },
    { name: "فيسبوك", href: `https://www.facebook.com/sharer/sharer.php?u=${u}` },
    { name: "إكس", href: `https://twitter.com/intent/tweet?text=${t}&url=${u}` },
  ];
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch { /* المتصفّح منع النسخ */ }
  };
  const pill = buttonClass({ variant: "soft", size: "sm", className: "min-h-11 rounded-full px-4 font-semibold" });
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="me-1 text-body font-semibold text-textPrimary">{label}</span>
      {links.map((l) => <a key={l.name} href={l.href} target="_blank" rel="noopener noreferrer" className={pill}>{l.name}</a>)}
      <button type="button" onClick={copy} className={pill}>
        {copied ? <AppIcons.checkCircle weight="Bold" className="h-4 w-4" /> : <AppIcons.link className="h-4 w-4" />} {copied ? "نُسخ" : "انسخ الرابط"}
      </button>
    </div>
  );
}
