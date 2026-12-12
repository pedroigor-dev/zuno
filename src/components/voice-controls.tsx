"use client";
import { useSyncExternalStore } from "react";
import { Mic, MicOff, Headphones, HeadphoneOff } from "lucide-react";
import { liveRoom } from "@/lib/live-room";
export function SidebarVoiceControls({ onOpen }: { onOpen: () => void }) {
  const { voice } = useSyncExternalStore(
    liveRoom.subscribe,
    liveRoom.getSnapshot,
    liveRoom.getServerSnapshot,
  );
  const active = voice?.status === "joined";
  return (
    <>
      <button
        className="icon-button small-icon"
        aria-label={
          active
            ? voice.muted
              ? "Ativar microfone"
              : "Silenciar microfone"
            : "Abrir voz no Studio"
        }
        aria-pressed={!!voice?.muted}
        disabled={active && voice.deafened}
        onClick={() => (active ? liveRoom.control("mute") : onOpen())}
      >
        {voice?.muted || voice?.deafened ? <MicOff size={18} /> : <Mic size={18} />}
      </button>
      <button
        className={`icon-button small-icon ${voice?.deafened ? "off" : ""}`}
        aria-label={voice?.deafened ? "Ativar áudio e microfone" : "Silenciar áudio e microfone"}
        aria-pressed={!!voice?.deafened}
        disabled={!active}
        onClick={() => liveRoom.control("deafen")}
      >
        {voice?.deafened ? <HeadphoneOff size={18} /> : <Headphones size={18} />}
      </button>
    </>
  );
}
