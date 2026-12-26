import { cn } from "@/lib/utils";

const variants = {
  primary: "bg-primary text-onPrimary hover:bg-primaryLight active:bg-primaryDark",
  gold: "bg-gold text-onGold hover:bg-goldLight active:bg-gold",
  secondary: "bg-gold text-onGold hover:bg-goldLight active:bg-gold",
  soft: "bg-primary/[.09] text-primary hover:bg-primary-200",
  white: "bg-surface text-textPrimary hover:bg-primary-100",
  outline: "border-1.5 border-primary text-primary hover:bg-primary-50 active:bg-primary-100",
  ghost: "text-primary hover:bg-primary-50 active:bg-primary-100",
  danger: "bg-danger text-surface hover:bg-danger-700 active:bg-danger-700",
  success: "bg-success text-surface hover:bg-success-700 active:bg-success-700",
};

const sizes = {
  sm: "min-h-10 px-3.5 text-caption rounded-lg",
  md: "min-h-13 px-5 text-body rounded-xl",
  lg: "min-h-14 px-5 text-body rounded-xl",
  icon: "h-11 w-11 p-0 text-body rounded-xl",
};

export type ButtonVariant = keyof typeof variants;
export type ButtonSize = keyof typeof sizes;

/** شكل الزرّ لرابطٍ أو زرّ، من مكان واحد. نصّه لا ينكسر أبداً. */
export function buttonClass({ variant = "primary", size = "md", fullWidth, className }: { variant?: ButtonVariant; size?: ButtonSize; fullWidth?: boolean; className?: string } = {}) {
  return cn(
    "inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap font-bold transition-colors duration-200 disabled:cursor-not-allowed disabled:opacity-50",
    variants[variant], sizes[size], fullWidth && "w-full", className,
  );
}
