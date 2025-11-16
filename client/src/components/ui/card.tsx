"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

export interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: "default" | "soft";
}

export const Card = React.forwardRef<HTMLDivElement, CardProps>(
  ({ className, variant = "default", ...props }, ref) => {
    const variantClass =
      variant === "soft"
        ? "border border-slate-200 bg-slate-50/80"
        : "border border-slate-200 bg-white";
    return (
      <div
        ref={ref}
        className={cn("rounded-lg p-4 shadow-sm", variantClass, className)}
        {...props}
      />
    );
  },
);

Card.displayName = "Card";
