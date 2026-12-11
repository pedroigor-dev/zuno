"use client";
import { useState } from "react";
import { useProfile, avatarUrl } from "./profile-provider";
import { useExperience } from "./experience-provider";
const palettes = [
  ["#e4b4db", "#613557", "#f6d5bf"],
  ["#a6d0df", "#2c445c", "#dca47d"],
  ["#d1bded", "#513563", "#bd8060"],
  ["#bfdab5", "#424b36", "#edc19e"],
  ["#f2c6a7", "#663b3c", "#e7b99b"],
];

export function Avatar({
  index = 0,
  size = "normal",
  online = false,
}: {
  index?: number;
  size?: "small" | "normal" | "large";
  online?: boolean;
}) {
  const { avatar } = useProfile();
  const { reducedMotion, effects } = useExperience();
  const [hover, setHover] = useState(false);
  const [failed, setFailed] = useState("");
  const photo = index === 4 ? avatar : null;
  const key =
    photo && hover && !reducedMotion && effects !== "minimal"
      ? photo.animated || photo.still
      : photo?.still;
  const [bg, hair, skin] = palettes[index % palettes.length];
  return (
    <span
      className={`avatar avatar-${size}`}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
    >
      {key && failed !== key ? (
        <img
          src={avatarUrl(key)}
          alt=""
          loading="lazy"
          decoding="async"
          onError={() => setFailed(key)}
        />
      ) : (
        <svg viewBox="0 0 48 48" aria-hidden="true">
          <rect width="48" height="48" rx="17" fill={bg} />
          <ellipse cx="24" cy="45" rx="18" ry="14" fill={hair} />
          <path d="M10 24c0-15 28-19 28 0v16H10Z" fill={hair} />
          <ellipse cx="24" cy="25" rx="11" ry="13" fill={skin} />
          <path
            d={
              index % 2
                ? "M12 23q-1-17 14-14 14 0 11 18l-6-11q-8 8-19 7"
                : "M12 22q-2-15 12-15 16 0 14 18l-9-12q-7 8-17 9"
            }
            fill={hair}
          />
          <circle cx="20" cy="26" r="1.2" fill="#35283c" />
          <circle cx="29" cy="26" r="1.2" fill="#35283c" />
          <path
            d="M22 32q3 2 5-1"
            fill="none"
            stroke="#815449"
            strokeWidth="1.4"
            strokeLinecap="round"
          />
        </svg>
      )}
      {online && <i className="presence" />}
    </span>
  );
}
