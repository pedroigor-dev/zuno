"use client";
import { useState } from "react";
import { useProfile, avatarUrl } from "./profile-provider";
import { useExperience } from "./experience-provider";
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
          <rect width="48" height="48" rx="17" fill="#463660" />
          <circle cx="24" cy="18" r="8" fill="#c9b9df" />
          <path d="M9 43c0-18 30-18 30 0" fill="#c9b9df" />
        </svg>
      )}
      {online && <i className="presence" />}
    </span>
  );
}
