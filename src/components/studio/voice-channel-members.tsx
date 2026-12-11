"use client";
import { useSyncExternalStore } from "react";
import { MicOff, HeadphoneOff } from "lucide-react";
import type { VoiceChannel } from "../../../shared/studio";
import { liveRoom } from "@/lib/live-room";
import { ParticipantAvatar } from "../participant-avatar";

export function VoiceChannelMembers({ channel }: { channel: VoiceChannel }) {
  const state = useSyncExternalStore(
    liveRoom.subscribe,
    liveRoom.getSnapshot,
    liveRoom.getServerSnapshot,
  );
  const members = state.channels[channel];
  if (!members.length) return null;
  return (
    <ul
      className="sidebar-voice-members"
      aria-label={`Participantes em ${channel === "lounge" ? "Sala de estar" : "Foco & companhia"}`}
    >
      {members.map((member) => (
        <li key={member.id}>
          <ParticipantAvatar
            name={member.name}
            avatar={member.avatar}
            speaking={
              !member.muted && !member.deafened && !!state.voice?.speaking.includes(member.id)
            }
          />
          <span className="sidebar-voice-name" title={member.name}>
            {member.name}
            {member.id === state.selfId && <small>você</small>}
          </span>
          {member.deafened ? (
            <HeadphoneOff size={14} aria-label="Áudio desativado" />
          ) : member.muted ? (
            <MicOff size={14} aria-label="Microfone silenciado" />
          ) : null}
        </li>
      ))}
    </ul>
  );
}
