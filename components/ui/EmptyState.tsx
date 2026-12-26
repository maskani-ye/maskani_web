"use client";

// ─── EmptyState ─────────────────────────────────────────────────────────────
// حالة فارغة بأيقونة Solar وعنوان ورسالة وزر إجراء اختياري.
// usage: <EmptyState icon={Box} title="لا توجد بيانات" message="ابدأ بإضافة عنصر" actionLabel="إضافة" onAction={add} />

import { Button } from "./Button";
import { cn } from "@/lib/utils";
import { ComponentType } from "react";

interface SolarIconProps {
  className?: string;
  size?: string | number;
  weight?: string;
}

interface EmptyStateProps {
  icon?: ComponentType<SolarIconProps>;
  title: string;
  message?: string;
  actionLabel?: string;
  onAction?: () => void;
  className?: string;
}

export function EmptyState({
  icon: Icon,
  title,
  message,
  actionLabel,
  onAction,
  className,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center text-center py-12 px-6",
        className
      )}
    >
      {Icon && (
        <span className="inline-flex items-center justify-center mb-5 h-17 w-17 rounded-2xl bg-primary-100 text-primary">
          <Icon className="h-8 w-8" />
        </span>
      )}
      <h3 className="text-h2 text-textPrimary">{title}</h3>
      {message && <p className="mt-1.5 max-w-search text-body-lg text-textSecondary">{message}</p>}
      {actionLabel && onAction && (
        <Button variant="gold" className="mt-6" onClick={onAction}>
          {actionLabel}
        </Button>
      )}
    </div>
  );
}
