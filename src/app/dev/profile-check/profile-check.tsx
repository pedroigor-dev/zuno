"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { StudioRoom } from "@/components/studio/studio-room";
import { VoiceChannelMembers } from "@/components/studio/voice-channel-members";
import { VoiceMediaContext } from "@/components/studio/voice-media-context";
import { ProfilePhoto } from "@/components/profile-provider";
import { useStudioAuth } from "@/components/studio/studio-auth";
import { API_URL } from "@/lib/studio-client";
import { requestStudioTour } from "@/components/studio/studio-tour";

export function ProfileCheck() {
  const { account } = useStudioAuth();
  const [room, setRoom] = useState<{ id: string; token: string }>();
  const [name, setName] = useState("");
  const [nick, setNick] = useState("");
  const [tone, setTone] = useState(false);
  const context = useRef<AudioContext | null>(null);
  const gain = useRef<GainNode | null>(null);
  const enabled = useRef(false);
  const source = useCallback(async () => {
    const audio = context.current ?? new AudioContext();
    context.current = audio;
    await audio.resume();
    const oscillator = audio.createOscillator();
    const volume = audio.createGain();
    const destination = audio.createMediaStreamDestination();
    oscillator.frequency.value = 330;
    volume.gain.value = enabled.current ? 0.12 : 0;
    oscillator.connect(volume).connect(destination);
    oscillator.start();
    gain.current = volume;
    return destination.stream;
  }, []);
  useEffect(() => {
    if (!account?.user) return;
    setName(account.user.name);
    setNick(account.user.name);
    void fetch(`${API_URL}/qa/room`, { credentials: "include" })
      .then((r) => r.json())
      .then(setRoom);
  }, [account?.user?.id]);
  useEffect(
    () => () => {
      void context.current?.close();
    },
    [],
  );
  return (
    <VoiceMediaContext.Provider value={source}>
      <header style={{ padding: 16, display: "flex", gap: 20, flexWrap: "wrap" }}>
        <strong>Diagnóstico isolado · duas contas · áudio sintético</strong>
        <label>
          Nick{" "}
          <input
            aria-label="Nick de diagnóstico"
            value={nick}
            onChange={(e) => setNick(e.target.value)}
          />
        </label>
        <button onClick={() => setName(nick.trim())} disabled={nick.trim().length < 2}>
          Atualizar nick
        </button>
        <button
          onClick={() => {
            enabled.current = !enabled.current;
            setTone(enabled.current);
            if (gain.current) gain.current.gain.value = enabled.current ? 0.12 : 0;
          }}
        >
          Tom {tone ? "ligado" : "desligado"}
        </button>
        <button onClick={requestStudioTour}>Rever tutorial</button>
      </header>
      <div style={{ display: "grid", gridTemplateColumns: "230px minmax(0,1fr)", gap: 12 }}>
        <aside style={{ padding: 16 }}>
          <ProfilePhoto />
          <h3>Sala de estar</h3>
          <VoiceChannelMembers channel="lounge" />
        </aside>
        <div>
          {room && name && (
            <StudioRoom
              roomId={room.id}
              embeddedToken={room.token}
              embeddedName={name}
              voiceChannel="lounge"
            />
          )}
        </div>
      </div>
    </VoiceMediaContext.Provider>
  );
}
