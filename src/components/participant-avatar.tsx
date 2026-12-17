"use client";
import { useState, useSyncExternalStore } from "react";
import { liveRoom } from "@/lib/live-room";
import type { ProfileAvatar } from "../../shared/studio";
import { avatarUrl } from "./profile-provider";
import { useExperience } from "./experience-provider";

export function ParticipantAvatar({
  name,
  avatar,
  speaking,
  id,
}: {
  name: string;
  avatar?: ProfileAvatar | null;
  speaking?: boolean;
  id?: string;
}) {
  const supplied = speaking;
  const active = useSyncExternalStore(
    liveRoom.subscribe,
    () => {
      if (supplied !== undefined || !id) return false;
      const voice = liveRoom.getSnapshot().voice;
      return (
        !!voice?.speaking.includes(id) &&
        voice.members.some((m) => m.id === id && !m.muted && !m.deafened)
      );
    },
    () => false,
  );
  const isSpeaking = supplied ?? active;
  const { reducedMotion, effects } = useExperience();
  const [hover, setHover] = useState(false);
  const [failed, setFailed] = useState("");
  const key =
    hover && !reducedMotion && effects !== "minimal"
      ? avatar?.animated || avatar?.still
      : avatar?.still;
  return (
    <span
      className={`participant-avatar${isSpeaking ? " is-speaking" : ""}`}
      title={isSpeaking ? `${name} está falando` : name}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
    >
      {key && key !== failed ? (
        <img
          src={avatarUrl(key)}
          alt=""
          loading="lazy"
          decoding="async"
          onError={() => setFailed(key)}
        />
      ) : (
        <span aria-hidden="true">{name.slice(0, 2).toUpperCase()}</span>
      )}
      {isSpeaking && <span className="sr-only">Falando</span>}
    </span>
  );
}
