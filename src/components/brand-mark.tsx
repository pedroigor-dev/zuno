"use client";

import { useId } from "react";
import { useExperience } from "./experience-provider";
import { Z_MARK, palettes, type Theme } from "@/lib/z-art";

export function ZGlyph({
  theme = "violet",
  size = 40,
  haze = true,
}: {
  theme?: Theme;
  size?: number;
  haze?: boolean;
}) {
  const { reducedMotion, effects } = useExperience();
  const animate = haze && !reducedMotion && effects === "full";
  const id = useId().replace(/:/g, "");
  const c = palettes[theme];
  const stroke = (color: string, width: number, dx = 0, dy = 0) => (
    <path
      transform={`translate(${dx} ${dy})`}
      d={Z_MARK}
      fill="none"
      stroke={color}
      strokeWidth={width}
      strokeLinecap="butt"
      strokeLinejoin="miter"
      strokeMiterlimit={8}
    />
  );
  return (
    <svg
      className="z-glyph"
      width={size}
      height={size}
      viewBox="10 10 180 180"
      aria-hidden="true"
      overflow="visible"
    >
      <defs>
        <filter id={`${id}h`} x="-30%" y="-30%" width="160%" height="160%">
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.018 0.07"
            numOctaves="2"
            seed="4"
            result="n"
          >
            {animate && (
              <animate
                attributeName="baseFrequency"
                dur="6s"
                values="0.018 0.07;0.024 0.1;0.018 0.07"
                repeatCount="indefinite"
              />
            )}
          </feTurbulence>
          <feDisplacementMap
            in="SourceGraphic"
            in2="n"
            scale={haze ? 5 : 0}
            xChannelSelector="R"
            yChannelSelector="G"
          />
        </filter>
        <filter id={`${id}g`} x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="14" />
        </filter>
      </defs>
      <g filter={`url(#${id}g)`} opacity="0.8">
        {stroke(c.glow, 52)}
      </g>
      <g filter={`url(#${id}h)`}>
        {stroke(c.outer, 46, -5, -6)}
        {stroke(c.mid, 32, -1.5, -1.5)}
        {stroke(c.core, 20, 2.5, 3)}
      </g>
    </svg>
  );
}

export function Brand({ theme, small = false }: { theme: Theme; small?: boolean }) {
  return (
    <span className={`brand ${small ? "brand-small" : ""}`}>
      <span className="brand-symbol">
        <ZGlyph theme={theme} size={small ? 30 : 38} />
      </span>
      {!small && (
        <span className="brand-word">
          zuno<span className="brand-period">.</span>
        </span>
      )}
    </span>
  );
}
