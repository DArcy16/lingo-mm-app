"use client";

import React from "react";
import { LogoMark } from "./LogoMark";
import { AppIconBadge } from "./AppIconBadge";

export interface LogoFullProps {
  variant?: "light" | "dark" | "monochrome" | "auto";
  showSubtitle?: boolean;
  showBadge?: boolean;
  size?: "sm" | "md" | "lg";
  className?: string;
}

const TEXT_SIZES = {
  sm: { title: "text-base", sub: "text-[10px]", mark: "h-7 w-7", badge: "sm" as const },
  md: { title: "text-[18px]", sub: "text-[11px]", mark: "h-8 w-8", badge: "md" as const },
  lg: { title: "text-2xl", sub: "text-xs", mark: "h-11 w-11", badge: "lg" as const },
};

/**
 * Combined Lingo MM brand logo: LogoMark (or AppIconBadge) + "Lingo MM" geometric sans wordmark.
 */
export function LogoFull({
  variant = "auto",
  showSubtitle = false,
  showBadge = false,
  size = "md",
  className = "",
}: LogoFullProps) {
  const s = TEXT_SIZES[size];

  const lingoClass =
    variant === "light"
      ? "text-[#1A2E35]"
      : variant === "dark"
      ? "text-[#F9F8F5]"
      : variant === "monochrome"
      ? "text-current"
      : "text-[#1A2E35] dark:text-[#F9F8F5]";

  const mmClass =
    variant === "monochrome" ? "text-current opacity-85" : "text-[#00B4D8]";

  const subtitleClass =
    variant === "light"
      ? "text-[#466068]"
      : variant === "dark"
      ? "text-slate-300"
      : variant === "monochrome"
      ? "text-current opacity-70"
      : "text-foreground-muted";

  const markColorMode =
    variant === "monochrome" ? "monochrome" : "gradient";

  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      {showBadge ? (
        <AppIconBadge size={s.badge} />
      ) : (
        <LogoMark colorMode={markColorMode} className={s.mark} />
      )}
      <span className="flex flex-col leading-none">
        <span
          className={`font-extrabold tracking-tight ${s.title}`}
        >
          <span className={lingoClass}>Lingo</span>{" "}
          <span className={mmClass}>MM</span>
        </span>
        {showSubtitle && (
          <span className={`mt-1 font-semibold tracking-wide ${s.sub} ${subtitleClass}`}>
            English Learning Platform
          </span>
        )}
      </span>
    </span>
  );
}
