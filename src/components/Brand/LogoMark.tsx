"use client";

import React, { useId } from "react";

export interface LogoMarkProps {
  className?: string;
  colorMode?: "gradient" | "white" | "dark" | "monochrome";
  title?: string;
}

/**
 * Interlocking "LM" open-book + speech bubble emblem for Lingo MM.
 * Scales smoothly via className and supports brand gradient, white, dark, or currentColor fills.
 */
export function LogoMark({
  className = "h-8 w-8",
  colorMode = "gradient",
  title = "Lingo MM logo",
}: LogoMarkProps) {
  const uid = useId().replace(/:/g, "");
  const gradLeftId = `lm-left-${uid}`;
  const gradRightId = `lm-right-${uid}`;

  const leftFill =
    colorMode === "gradient"
      ? `url(#${gradLeftId})`
      : colorMode === "white"
      ? "#FFFFFF"
      : colorMode === "dark"
      ? "#1A2E35"
      : "currentColor";

  const rightFill =
    colorMode === "gradient"
      ? `url(#${gradRightId})`
      : colorMode === "white"
      ? "#FFFFFF"
      : colorMode === "dark"
      ? "#1A2E35"
      : "currentColor";

  return (
    <svg
      viewBox="0 0 100 100"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label={title}
      className={className}
    >
      {colorMode === "gradient" && (
        <defs>
          <linearGradient
            id={gradLeftId}
            x1="12"
            y1="20"
            x2="58"
            y2="78"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="#006D77" />
            <stop offset="100%" stopColor="#008C99" />
          </linearGradient>
          <linearGradient
            id={gradRightId}
            x1="32"
            y1="20"
            x2="88"
            y2="82"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="#008E9B" />
            <stop offset="58%" stopColor="#00B4D8" />
            <stop offset="100%" stopColor="#00E5A3" />
          </linearGradient>
        </defs>
      )}

      {/* Left interlocking "L" (left open book page) */}
      <path
        d="M15.5 34.5C15.5 26.2 21.8 21.8 29.8 19.6C30.4 19.4 31 19.9 31 20.6V58.2H47.6C55.4 58.2 60.4 63.4 61 70.6C61.1 71.3 60.5 71.9 59.8 71.9H23.2C18.9 71.9 15.5 68.5 15.5 64.2V34.5Z"
        fill={leftFill}
      />

      {/* Right interlocking "M" + open book arches + speech bubble tail */}
      <path
        d="M35.2 20.1C35.2 19.4 35.8 18.8 36.5 18.8C46.5 18.6 55.4 23.2 60.6 29.2C66.4 22.8 73.8 18.8 81.2 18.9C87.4 19 91.6 23.1 91.6 29.2V60.2C91.6 64.8 88.2 68.1 83.6 68.1H76.2L65.4 79.6C64.6 80.5 63.1 79.9 63.1 78.7V67.8C63.1 61.5 68.8 57.6 77.6 57.4H79.4V33.4C79.4 32.7 78.8 32.2 78.1 32.2C72.2 32.3 66.2 35.2 61.3 39.4C60.9 39.8 60.2 39.8 59.8 39.4C54.9 35.3 49.4 32.4 44.3 32.3C43.6 32.3 43.1 32.8 43.1 33.5V54.2H35.2V20.1Z"
        fill={rightFill}
      />
    </svg>
  );
}
