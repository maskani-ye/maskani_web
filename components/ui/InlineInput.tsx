"use client";

import type { InputHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

/** حقل بعرض ما كُتب فيه، ليلتصق به ما بعده. نصّ مخفيّ يعطيه عرضه. */
export function InlineInput({ value, placeholder, className, ...props }: Omit<InputHTMLAttributes<HTMLInputElement>, "value"> & { value: string }) {
  return (
    <span className={cn("relative min-w-0", className)}>
      <span aria-hidden className="invisible block overflow-hidden whitespace-pre">{value || placeholder}</span>
      <input value={value} placeholder={placeholder} {...props} className="absolute inset-0 w-full border-0 bg-transparent p-0 text-start [font:inherit] outline-none placeholder:text-textHint" />
    </span>
  );
}
