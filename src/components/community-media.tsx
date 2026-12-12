"use client";
import { useState } from "react";
import { useExperience } from "./experience-provider";
import { API_URL } from "@/lib/studio-client";
import type { CommunityAsset } from "@/lib/model";

export function communityMediaUrl(asset: CommunityAsset, animate = false) {
  return `${API_URL}/communities/media/${encodeURIComponent(asset.id)}${animate && asset.animated ? "?animated=1" : ""}`;
}
export function CommunityImage({
  asset,
  alt,
  className = "",
}: {
  asset: CommunityAsset;
  alt: string;
  className?: string;
}) {
  const [hover, setHover] = useState(false);
  const { reducedMotion, effects } = useExperience();
  return (
    <img
      src={communityMediaUrl(asset, hover && !reducedMotion && effects !== "minimal")}
      alt={alt}
      className={className}
      loading="lazy"
      decoding="async"
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      onClick={() => setHover(!hover)}
    />
  );
}
export function CommunityText({ text, emojis = [] }: { text: string; emojis?: CommunityAsset[] }) {
  return (
    <>
      {text.split(/(:[a-z0-9_]{2,24}:)/g).map((part, i) => {
        const emoji = emojis.find((e) => `:${e.name}:` === part);
        return emoji ? (
          <CommunityImage key={i} asset={emoji} alt={part} className="custom-chat-emoji" />
        ) : (
          part
        );
      })}
    </>
  );
}
