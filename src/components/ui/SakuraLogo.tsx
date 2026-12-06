import React, { useId } from "react";
import { cn } from "@/lib/utils";

interface SakuraLogoProps {
  className?: string;
}

/**
 * Custom SakuraBox anime emblem: a 5-petal notched cherry blossom
 * cradling a frosted obsidian core and glowing play-triangle.
 */
export function SakuraLogo({ className }: SakuraLogoProps) {
  const uid = useId().replace(/:/g, "");
  const petalGrad = `sakura-petal-${uid}`;
  const coreGrad = `sakura-core-${uid}`;
  const playGrad = `sakura-play-${uid}`;

  const petalPath =
    "M 32 25 C 23 19, 22 9.5, 28 6.5 L 32 10.5 L 36 6.5 C 42 9.5, 41 19, 32 25 Z";

  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={cn("h-9 w-9 shrink-0", className)}
    >
      <defs>
        <linearGradient id={petalGrad} x1="12" y1="6" x2="52" y2="58" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#ff85b3" />
          <stop offset="55%" stopColor="#ff6b9d" />
          <stop offset="100%" stopColor="#a78bfa" />
        </linearGradient>
        <radialGradient id={coreGrad} cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(32 32) rotate(90) scale(13)">
          <stop offset="0%" stopColor="#1b1830" />
          <stop offset="100%" stopColor="#080812" />
        </radialGradient>
        <linearGradient id={playGrad} x1="28" y1="26" x2="40" y2="38" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="100%" stopColor="#ffd6e7" />
        </linearGradient>
      </defs>

      {/* Subtle glass outer halo */}
      <circle
        cx="32"
        cy="32"
        r="30"
        fill="#0d0e1a"
        fillOpacity="0.85"
        stroke={`url(#${petalGrad})`}
        strokeOpacity="0.45"
        strokeWidth="1.5"
      />

      {/* 5 Notched Sakura Petals */}
      {[0, 72, 144, 216, 288].map((deg) => (
        <g key={deg} transform={`rotate(${deg} 32 32)`}>
          <path
            d={petalPath}
            fill={`url(#${petalGrad})`}
            fillOpacity="0.92"
            stroke="#ffd6e7"
            strokeOpacity="0.35"
            strokeWidth="0.75"
          />
          {/* Delicate anime petal vein */}
          <path
            d="M 32 23 L 32 13.5"
            stroke="#ffffff"
            strokeOpacity="0.45"
            strokeWidth="0.9"
            strokeLinecap="round"
          />
        </g>
      ))}

      {/* Inner Obsidian Core & Play Triangle */}
      <circle
        cx="32"
        cy="32"
        r="10.2"
        fill={`url(#${coreGrad})`}
        stroke="#ff85b3"
        strokeOpacity="0.65"
        strokeWidth="1.25"
      />
      <path
        d="M 29.4 27.6 L 37.2 32 L 29.4 36.4 Z"
        fill={`url(#${playGrad})`}
        stroke={`url(#${playGrad})`}
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
    </svg>
  );
}
