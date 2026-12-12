"use client";
import { ChevronDown, Hash } from "lucide-react";
import type { Channel, Community } from "@/lib/model";
import type { Theme } from "@/lib/z-art";
import { CommunityImage } from "./community-media";
import { RadiantZ } from "./radiant-z";

export function ServerBanner({
  community,
  theme,
  reduced,
  onOpen,
  expanded,
}: {
  community: Community;
  theme: Theme;
  reduced: boolean;
  onOpen: () => void;
  expanded?: boolean;
}) {
  return (
    <button
      className="server-banner"
      data-still={reduced || undefined}
      onClick={onOpen}
      aria-label={`Menu de ${community.name}`}
      aria-expanded={expanded}
    >
      {community.banner ? (
        <CommunityImage asset={community.banner} alt="" className="community-cover-image" />
      ) : (
        <>
          <span className="server-banner-art" aria-hidden="true">
            <span className="aura aura-a" />
            <span className="aura aura-b" />
          </span>
          <RadiantZ
            theme={theme}
            reduced={reduced}
            className="server-banner-z"
            scale={1.15}
            streaks={0.5}
            smear={0.8}
            bands={6}
            center={[0.46, 0.58]}
          />
        </>
      )}
      <span className="server-banner-name">
        <strong>{community.name}</strong>
        <ChevronDown size={18} />
      </span>
    </button>
  );
}

export function ChannelStart({ channel }: { channel: Channel; theme: Theme }) {
  return (
    <div className="channel-start">
      <span className="channel-start-icon" aria-hidden="true">
        <Hash size={36} />
      </span>
      <h2>
        Bem-vindo a <span className="channel-universe">#{channel.name}</span>
      </h2>
      <p>
        Este é o começo do canal #{channel.name}. {channel.description}
      </p>
    </div>
  );
}
