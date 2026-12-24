"use client";

import React from "react";
import { LogoMark } from "./LogoMark";

export interface AppIconBadgeProps {
  size?: "sm" | "md" | "lg";
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<AppIconBadgeProps["size"]>, { box: string; mark: string }> = {
  sm: { box: "h-8 w-8 rounded-[9px]", mark: "h-5 w-5" },
  md: { box: "h-10 w-10 rounded-[11px]", mark: "h-6 w-6" },
  lg: { box: "h-14 w-14 rounded-[16px]", mark: "h-9 w-9" },
};

/**
 * Mobile App Icon squircle badge:
 * Lush deep-teal -> electric-turquoise -> mint gradient with white dimensional LM emblem.
 */
export function AppIconBadge({ size = "md", className = "" }: AppIconBadgeProps) {
  const dims = SIZE_CLASSES[size];

  return (
    <span
      className={`relative inline-flex shrink-0 items-center justify-center overflow-hidden shadow-md ring-1 ring-white/25 ${dims.box} ${className}`}
      style={{
        background:
          "linear-gradient(135deg, #006D77 0%, #00B4D8 65%, #00E5A3 100%)",
        boxShadow: "0 6px 18px -4px rgba(0, 109, 119, 0.42)",
      }}
    >
      {/* Subtle top-left glass sheen */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-b from-white/20 via-transparent to-black/10"
      />
      <LogoMark
        colorMode="white"
        className={`relative drop-shadow-[0_2px_4px_rgba(0,42,48,0.35)] ${dims.mark}`}
      />
    </span>
  );
}
