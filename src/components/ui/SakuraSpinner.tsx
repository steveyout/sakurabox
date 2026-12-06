import React from "react";
import { cn } from "@/lib/utils";

interface SakuraSpinnerProps {
  size?: "sm" | "md" | "lg";
  className?: string;
}

export function SakuraSpinner({ size = "md", className }: SakuraSpinnerProps) {
  const dims =
    size === "sm"
      ? "h-4 w-4"
      : size === "lg"
      ? "h-10 w-10"
      : "h-6 w-6";

  const ringWidth = size === "lg" ? "border-[3px]" : "border-2";

  return (
    <span
      role="status"
      aria-label="Loading"
      className={cn(
        "relative inline-flex items-center justify-center shrink-0 rounded-full",
        dims,
        className
      )}
    >
      <span
        className={cn(
          "absolute inset-0 rounded-full border-white/15 border-t-[#ff6b9d] border-r-[#a78bfa] motion-safe:animate-spin",
          ringWidth
        )}
      />
      <span className="sr-only">Loading...</span>
    </span>
  );
}
