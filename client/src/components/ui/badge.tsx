"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: "default" | "outline";
}

export const Badge = React.forwardRef<HTMLSpanElement, BadgeProps>(
  ({ className, variant = "default", ...props }, ref) => {
    const base =
      variant === "outline"
        ? "border border-slate-300 text-slate-700 bg-white"
        : "bg-slate-900 text-white";
    return (
      <span
        ref={ref}
        className={cn(
          "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium",
          base,
          className,
        )}
        {...props}
      />
    );
  },
);

Badge.displayName = "Badge";
