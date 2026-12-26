"use client";

import * as AppIcons from "@/lib/core/themes/app_icons";
import { ButtonHTMLAttributes, forwardRef } from "react";
import { buttonClass, type ButtonSize, type ButtonVariant } from "./buttonClass";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  fullWidth?: boolean;
}

/** <Button variant="gold" loading={saving}>حفظ</Button>. وللروابط: `buttonClass`. */
export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, loading, fullWidth, disabled, children, ...props }, ref) => (
    <button ref={ref} disabled={disabled || loading} className={buttonClass({ variant, size, fullWidth, className })} {...props}>
      {loading && <AppIcons.restart className="h-4 w-4 animate-spin" />}
      {children}
    </button>
  )
);

Button.displayName = "Button";
