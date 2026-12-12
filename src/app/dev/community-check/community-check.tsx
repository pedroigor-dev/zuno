"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { ZunoApp } from "@/components/zuno-app";
import { VoiceMediaContext } from "@/components/studio/voice-media-context";
export function CommunityCheck() {
  const [tone, setTone] = useState(false);
  const enabled = useRef(false),
    context = useRef<AudioContext | undefined>(undefined),
    gains = useRef<GainNode[]>([]);
  const media = useCallback(async () => {
    const audio = context.current ?? new AudioContext();
    context.current = audio;
    await audio.resume();
    const oscillator = audio.createOscillator(),
      gain = audio.createGain(),
      destination = audio.createMediaStreamDestination();
    gain.gain.value = enabled.current ? 0.12 : 0;
    oscillator.connect(gain).connect(destination);
    oscillator.start();
    gains.current.push(gain);
    return destination.stream;
  }, []);
  useEffect(
    () => () => {
      void context.current?.close();
    },
    [],
  );
  return (
    <VoiceMediaContext.Provider value={media}>
      <button
        style={{ position: "fixed", top: 0, right: 20, zIndex: 100 }}
        onClick={() => {
          enabled.current = !enabled.current;
          setTone(enabled.current);
          gains.current.forEach((g) => (g.gain.value = enabled.current ? 0.12 : 0));
        }}
      >
        QA áudio {tone ? "ligado" : "desligado"}
      </button>
      <ZunoApp />
    </VoiceMediaContext.Provider>
  );
}
