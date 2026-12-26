"use client";

import * as AppIcons from "@/lib/core/themes/app_icons";
import { cn } from "@/lib/utils";

interface StarRatingProps {
  rating: number;
  max?: number;
  size?: "sm" | "md" | "lg";
  interactive?: boolean;
  onChange?: (rating: number) => void;
}

const sizes = { sm: "h-3.5 w-3.5", md: "h-5 w-5", lg: "h-6 w-6" };

export function StarRating({ rating, max = 5, size = "md", interactive, onChange }: StarRatingProps) {
  return (
    <div className="flex items-center gap-0.5">
      {Array.from({ length: max }, (_, i) => i + 1).map((star) => (
        <AppIcons.star
          key={star}
          className={cn(
            sizes[size],
            star <= Math.round(rating)
              ? "fill-warning-500 text-warning-500"
              : "fill-muted-200 text-muted-200",
            interactive && "cursor-pointer hover:scale-110 transition-transform"
          )}
          onClick={() => interactive && onChange?.(star)}
        />
      ))}
    </div>
  );
}
