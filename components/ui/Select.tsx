"use client";

import { cn } from "@/lib/utils";
import { forwardRef, SelectHTMLAttributes } from "react";
import * as AppIcons from "@/lib/core/themes/app_icons";

interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  error?: string;
  options: { value: string | number; label: string }[];
  placeholder?: string;
}

export const Select = forwardRef<HTMLSelectElement, SelectProps>(
  ({ className, label, error, options, placeholder, id, ...props }, ref) => {
    const selectId = id || label?.replace(/\s/g, "-").toLowerCase();
    return (
      <div className="flex flex-col gap-1.5 w-full">
        {label && (
          <label htmlFor={selectId} className="text-caption font-semibold text-textPrimary">
            {label}
            {props.required && <span className="ms-1 text-danger">*</span>}
          </label>
        )}
        <div className="relative">
          <select
            ref={ref}
            id={selectId}
            className={cn(
              "w-full min-h-13 rounded-xl border bg-surface pe-11 ps-4 text-body text-textPrimary",
              "appearance-none transition-all duration-200",
              "focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary",
              error ? "border-danger-500" : "border-divider",
              className
            )}
            {...props}
          >
            {placeholder && <option value="">{placeholder}</option>}
            {options.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
          <AppIcons.altArrowDown className="absolute end-4 top-1/2 h-4 w-4 -translate-y-1/2 text-textHint pointer-events-none" />
        </div>
        {error && <p className="text-caption text-danger-500">{error}</p>}
      </div>
    );
  }
);

Select.displayName = "Select";
