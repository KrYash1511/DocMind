"use client";

import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

export function ProgressBar({
  value,
  className,
  indeterminate = false,
  tone = "accent",
}: {
  value?: number;
  className?: string;
  indeterminate?: boolean;
  tone?: "accent" | "success" | "danger";
}) {
  const toneClass = {
    accent: "bg-accent",
    success: "bg-success",
    danger: "bg-danger",
  }[tone];

  return (
    <div
      className={cn("h-1.5 w-full overflow-hidden rounded-full bg-surface-2", className)}
      role="progressbar"
      aria-valuenow={indeterminate ? undefined : Math.round(value ?? 0)}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      {indeterminate ? (
        <motion.div
          className={cn("h-full w-1/3 rounded-full", toneClass)}
          animate={{ x: ["-100%", "220%"] }}
          transition={{ duration: 1.1, repeat: Infinity, ease: "easeInOut" }}
        />
      ) : (
        <motion.div
          className={cn("h-full rounded-full", toneClass)}
          initial={{ width: 0 }}
          animate={{ width: `${Math.min(100, Math.max(0, value ?? 0))}%` }}
          transition={{ duration: 0.25, ease: "easeOut" }}
        />
      )}
    </div>
  );
}
