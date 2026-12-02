"use client";

import * as React from "react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

function scoreColor(value: number) {
  if (value >= 80) return "#20736e"; // teal
  if (value >= 60) return "#b45309"; // amber-700
  return "#dc2626"; // red-600
}

export function ScoreRing({
  value,
  size = 96,
  stroke = 8,
  label,
  className,
}: {
  value: number;
  size?: number;
  stroke?: number;
  label?: string;
  className?: string;
}) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const off = c * (1 - Math.min(100, Math.max(0, value)) / 100);
  const color = scoreColor(value);

  return (
    <div
      className={cn("relative inline-grid place-items-center", className)}
      style={{ width: size, height: size }}
    >
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="currentColor"
          className="text-border"
          strokeWidth={stroke}
        />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          initial={{ strokeDashoffset: c }}
          animate={{ strokeDashoffset: off }}
          transition={{ duration: 0.9, ease: "easeOut" }}
        />
      </svg>
      <div className="absolute inset-0 grid place-items-center">
        <div className="text-center leading-none">
          <span
            className="font-semibold tabular-nums text-foreground"
            style={{ fontSize: size * 0.3 }}
          >
            {Math.round(value)}
          </span>
          <span
            className="text-muted-foreground"
            style={{ fontSize: size * 0.14 }}
          >
            /100
          </span>
          {label ? (
            <div
              className="mt-1 font-medium text-muted-foreground"
              style={{ fontSize: size * 0.125 }}
            >
              {label}
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
