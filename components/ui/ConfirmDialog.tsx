"use client";

// ─── ConfirmDialog ──────────────────────────────────────────────────────────
// سؤال قبل فعل لا يُتراجع عنه: ورقة من أسفل الشاشة على الجوّال، ونافذة في وسطها على ما هو أوسع.
// usage: <ConfirmDialog open={o} title="حذف؟" message="لا يمكن التراجع" variant="danger" onConfirm={del} onCancel={close} />

import { Button } from "./Button";
import { ReactNode, useCallback, useEffect, useRef } from "react";

interface ConfirmDialogProps {
  open: boolean;
  title: ReactNode;
  message?: ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: "danger" | "primary";
  onConfirm: () => void;
  onCancel: () => void;
  loading?: boolean;
  /** أيقونة اختيارية أعلى العنوان */
  icon?: ReactNode;
}

const FOCUSABLE =
  'a[href], button:not([disabled]), textarea, input, select, [tabindex]:not([tabindex="-1"])';

export function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = "تأكيد",
  cancelLabel = "إلغاء",
  variant = "primary",
  onConfirm,
  onCancel,
  loading = false,
  icon,
}: ConfirmDialogProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const previouslyFocused = useRef<HTMLElement | null>(null);

  const requestClose = useCallback(() => {
    if (!loading) onCancel();
  }, [loading, onCancel]);

  // قفل تمرير الجسم أثناء الفتح
  useEffect(() => {
    if (!open) return;
    const original = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = original;
    };
  }, [open]);

  // التركيز داخل النافذة عند الفتح، وإعادته عند الإغلاق
  useEffect(() => {
    if (!open) return;
    previouslyFocused.current = document.activeElement as HTMLElement | null;
    const panel = panelRef.current;
    const first = panel?.querySelector<HTMLElement>(FOCUSABLE);
    (first ?? panel)?.focus();
    return () => previouslyFocused.current?.focus?.();
  }, [open]);

  // Escape + حبس التركيز (Tab)
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        requestClose();
        return;
      }
      if (e.key !== "Tab") return;
      const panel = panelRef.current;
      if (!panel) return;
      const nodes = Array.from(panel.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
        (n) => n.offsetParent !== null
      );
      if (nodes.length === 0) {
        e.preventDefault();
        panel.focus();
        return;
      }
      const first = nodes[0];
      const last = nodes[nodes.length - 1];
      const active = document.activeElement as HTMLElement;
      if (e.shiftKey && active === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && active === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKey, true);
    return () => document.removeEventListener("keydown", onKey, true);
  }, [open, requestClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[60] flex items-end justify-center bg-primaryDark/45 sm:items-center sm:p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) requestClose();
      }}
    >
      <div
        ref={panelRef}
        role="alertdialog"
        aria-modal="true"
        aria-label={typeof title === "string" ? title : undefined}
        tabIndex={-1}
        className="w-full max-w-md animate-sheet-up rounded-t-3xl bg-surface p-5 pb-8 shadow-float outline-none sm:rounded-3xl md:p-6.5"
      >
        {icon && <div className="mb-4 text-primary">{icon}</div>}
        <h2 className="text-balance text-h2 text-textPrimary">{title}</h2>
        {message && <p className="mt-2 text-body text-textSecondary">{message}</p>}
        <div className="mt-6 grid gap-2.5 sm:grid-cols-2">
          <Button variant={variant === "danger" ? "danger" : "primary"} onClick={onConfirm} loading={loading} fullWidth>{confirmLabel}</Button>
          <Button variant="soft" onClick={onCancel} disabled={loading} fullWidth>{cancelLabel}</Button>
        </div>
      </div>
    </div>
  );
}
