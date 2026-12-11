"use client";
import { useEffect, useRef, useState } from "react";
import { io, type Socket } from "socket.io-client";
import { StudioAuthGate } from "@/components/studio/studio-auth";
import { API_URL, createStudioRoom } from "@/lib/studio-client";
import { VoiceSession, type VoiceView } from "@/lib/voice-session";

/** Opt-in authenticated media check using generated audio, never a microphone. */
export function VoiceCheck({ requireRelay = false }: { requireRelay?: boolean }) {
  const [log, setLog] = useState("Pronto para testar."),
    [busy, setBusy] = useState(false);
  const cleanup = useRef<() => void>(() => {});
  useEffect(() => () => cleanup.current(), []);
  async function run() {
    setBusy(true);
    setLog("Preparando dois participantes com áudio sintético…");
    const context = new AudioContext();
    const views: VoiceView[] = [];
    const sockets: Socket[] = [],
      sessions: VoiceSession[] = [],
      streams: MediaStream[] = [];
    let disposed = false;
    cleanup.current = () => {
      if (disposed) return;
      disposed = true;
      sessions.forEach((s) => s.dispose());
      sockets.forEach((s) => s.disconnect());
      streams.forEach((s) => s.getTracks().forEach((t) => t.stop()));
      void context.close();
    };
    const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
    const assertActive = () => {
      if (disposed) throw new Error("Verificação cancelada.");
    };
    try {
      await context.resume();
      assertActive();
      const result = await createStudioRoom("QA · transporte de áudio", "free");
      assertActive();
      const source = () => {
        assertActive();
        const oscillator = context.createOscillator(),
          gain = context.createGain(),
          target = context.createMediaStreamDestination();
        oscillator.frequency.value = 440;
        gain.gain.value = 0.15;
        oscillator.connect(gain).connect(target);
        oscillator.start();
        streams.push(target.stream);
        return Promise.resolve(target.stream);
      };
      for (const name of ["QA Áudio A", "QA Áudio B"]) {
        const socket = io(API_URL, {
          transports: ["websocket"],
          withCredentials: true,
          auth: { roomId: result.room.id, token: result.token, name },
        });
        sockets.push(socket);
        await new Promise<void>((resolve, reject) => {
          const timer = setTimeout(() => reject(new Error("Socket timeout")), 8000);
          socket.once("room.snapshot", () => {
            clearTimeout(timer);
            resolve();
          });
          socket.once("connect_error", (e) => {
            clearTimeout(timer);
            reject(e);
          });
        });
        assertActive();
        const index = sessions.length;
        const session = new VoiceSession(socket, {
          media: source,
          changed: (view) => {
            views[index] = view;
          },
        });
        session.setVolume(0);
        sessions.push(session);
      }
      await sessions[0].join("lounge");
      for (let i = 0; i < 20 && !views[0]?.speaking.includes(sockets[0].id!); i++) await delay(100);
      if (!views[0]?.speaking.includes(sockets[0].id!))
        throw new Error("Indicador local não detectou áudio sozinho na sala.");
      await sessions[1].join("lounge");
      let a = await sessions[0].stats(),
        b = await sessions[1].stats();
      for (let i = 0; i < 30 && !(a.received > 0 && b.received > 0); i++) {
        await delay(500);
        assertActive();
        a = await sessions[0].stats();
        b = await sessions[1].stats();
      }
      if (!a.received || !b.received)
        throw new Error(`Áudio não recebido: A=${a.received}, B=${b.received}`);
      if (
        requireRelay &&
        (!a.routes.length ||
          !b.routes.length ||
          [...a.routes, ...b.routes].some((r) => r !== "relay"))
      )
        throw new Error("O teste público exige relay nos dois participantes.");
      setLog(
        `Áudio bidirecional confirmado: A recebeu ${a.received} bytes; B recebeu ${b.received} bytes. Verificando controles…`,
      );
      for (let i = 0; i < 20 && !views[1]?.speaking.includes(sockets[0].id!); i++) await delay(100);
      if (!views[1]?.speaking.includes(sockets[0].id!))
        throw new Error("Indicador remoto não detectou a fala.");
      sessions[0].setMuted(true);
      if (views[0]?.speaking.includes(sockets[0].id!))
        throw new Error("Mute deixou indicador local ativo.");
      for (let i = 0; i < 20 && views[1]?.speaking.includes(sockets[0].id!); i++) await delay(100);
      if (views[1]?.speaking.includes(sockets[0].id!))
        throw new Error("Mute deixou indicador remoto ativo.");
      if ((await sessions[0].stats()).tracks.some((t) => t.enabled))
        throw new Error("Mute não desativou a faixa.");
      sessions[0].setMuted(false);
      sessions[0].setDeafened(true);
      if ((await sessions[0].stats()).tracks.some((t) => t.enabled))
        throw new Error("Deafen não desativou a faixa.");
      sessions[0].setDeafened(false);
      if ((await sessions[0].stats()).tracks.some((t) => !t.enabled))
        throw new Error("Áudio não foi restaurado.");
      const oldTrack = streams[0].getTracks()[0];
      sessions[0].leave();
      await delay(500);
      assertActive();
      if (oldTrack.readyState !== "ended" || (await sessions[1].stats()).peers !== 0)
        throw new Error("Saída não liberou recursos.");
      await sessions[0].join("lounge");
      let resumed = await sessions[0].stats();
      for (let i = 0; i < 30 && !resumed.received; i++) {
        await delay(500);
        assertActive();
        resumed = await sessions[0].stats();
      }
      if (!resumed.received) throw new Error("Reentrada não retomou o áudio.");
      sockets[0].disconnect();
      await delay(500);
      assertActive();
      if ((await sessions[0].stats()).tracks.length || (await sessions[1].stats()).peers)
        throw new Error("Desconexão não liberou recursos.");
      setLog(
        `PASSOU — WebRTC bidirecional (${a.received}/${b.received} bytes recebidos; rotas ${a.routes.join(",")}/${b.routes.join(",")}), indicador de fala local e remoto, mute, deafen, saída, reentrada e desconexão. Nenhum microfone foi capturado.`,
      );
    } catch (e) {
      if (!disposed) setLog(`FALHOU — ${e instanceof Error ? e.message : String(e)}`);
    } finally {
      if (!disposed) setBusy(false);
      cleanup.current();
    }
  }
  return (
    <StudioAuthGate>
      <main style={{ padding: 32, maxWidth: 800 }}>
        <h1>Verificação de voz · diagnóstico</h1>
        <p>
          Dois clientes reais WebRTC, com áudio gerado e saída silenciosa. Sem captar o microfone.
        </p>
        <button className="studio-primary" disabled={busy} onClick={() => void run()}>
          Testar áudio entre dois participantes
        </button>
        <p role="status" style={{ paddingTop: 24, lineHeight: 1.8 }}>
          {log}
        </p>
      </main>
    </StudioAuthGate>
  );
}
