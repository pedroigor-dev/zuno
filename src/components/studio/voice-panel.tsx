"use client";
import { useContext, useEffect, useRef, useState } from "react";
import { VoiceMediaContext } from "./voice-media-context";
import { VoiceSettings } from "../voice-settings";
import { voicePreferences } from "@/lib/voice-preferences";
import type { Socket } from "socket.io-client";
import {
  Headphones,
  HeadphoneOff,
  Mic,
  MicOff,
  PhoneOff,
  Volume2,
  ChevronDown,
} from "lucide-react";
import { ParticipantAvatar } from "../participant-avatar";
import { liveRoom } from "@/lib/live-room";
import { VoiceSession, emptyVoice, type VoiceView } from "@/lib/voice-session";
import type { VoiceChannel } from "../../../shared/studio";

export function VoicePanel({
  socket,
  requestedChannel,
  joinRequest,
  connected,
}: {
  socket: Socket | null;
  requestedChannel?: VoiceChannel;
  joinRequest?: number;
  connected: boolean;
}) {
  const media = useContext(VoiceMediaContext);
  const [view, setView] = useState<VoiceView>(emptyVoice);
  const [channel, setChannel] = useState<VoiceChannel>(requestedChannel || "lounge");
  const [expanded, setExpanded] = useState(false);
  const [devicesOpen, setDevicesOpen] = useState(false);
  const viewRef = useRef(view);
  viewRef.current = view;
  const session = useRef<VoiceSession | null>(null);
  useEffect(() => {
    setView(emptyVoice);
    if (!socket) return;
    const current = new VoiceSession(socket, {
      media,
      changed: (next) => {
        setView(next);
        liveRoom.voice(socket, next);
      },
    });
    session.current = current;
    liveRoom.controls(socket, {
      mute: () => current.setMuted(!viewRef.current.muted),
      deafen: () => current.setDeafened(!viewRef.current.deafened),
    });
    return () => {
      current.dispose();
      liveRoom.controls(socket, null);
      session.current = null;
    };
  }, [socket, media]);
  useEffect(() => {
    if (requestedChannel) {
      setChannel(requestedChannel);
      setExpanded(true);
    }
  }, [requestedChannel]);
  const handledRequest = useRef<number | undefined>(undefined);
  useEffect(() => {
    if (!joinRequest || !connected || !session.current || handledRequest.current === joinRequest)
      return;
    const timer = setTimeout(() => {
      const current = session.current;
      if (!current) return;
      handledRequest.current = joinRequest;
      setExpanded(true);
      void current.enter(requestedChannel || "lounge");
    }, 0);
    return () => clearTimeout(timer);
  }, [joinRequest, connected, socket, requestedChannel]);
  const active = view.status === "joined",
    pending = view.status === "joining";
  return (
    <section className={`voice-dock ${active ? "is-connected" : ""}`} aria-label="Áudio da sala">
      <div className="voice-toolbar">
        <button
          className="voice-device-button"
          aria-expanded={devicesOpen}
          onClick={() => setDevicesOpen(!devicesOpen)}
        >
          Dispositivos de voz
        </button>
        <button
          className="voice-summary"
          aria-expanded={expanded}
          onClick={() => setExpanded(!expanded)}
        >
          <span className="voice-emblem">
            <Headphones size={18} />
          </span>
          <span>
            <strong>
              {active
                ? view.channel === "lounge"
                  ? "Sala de estar"
                  : "Foco & companhia"
                : "Conversem enquanto criam"}
            </strong>
            <small>
              {active
                ? `${view.members.length}/6 na voz · ${Object.values(view.connections).filter((s) => s === "connected").length} conexões de áudio`
                : "Voz ao vivo · somente nesta bancada"}
            </small>
          </span>
          <ChevronDown size={15} />
        </button>
        {!active && !pending && (
          <>
            <select
              aria-label="Canal de voz"
              value={channel}
              onChange={(e) => setChannel(e.target.value as VoiceChannel)}
            >
              <option value="lounge">Sala de estar</option>
              <option value="focus">Foco & companhia</option>
            </select>
            <button
              className="studio-primary"
              disabled={!connected || !socket}
              onClick={() => {
                setExpanded(true);
                void session.current?.join(channel);
              }}
            >
              <Mic size={15} />
              Entrar na voz
            </button>
          </>
        )}
        {pending && (
          <>
            <span role="status">Aguardando microfone e conexão…</span>
            <button className="voice-leave" onClick={() => session.current?.leave()}>
              Cancelar
            </button>
          </>
        )}
        {active && (
          <div className="voice-controls">
            <button
              aria-label={
                view.muted ? "Ativar microfone da chamada" : "Silenciar microfone da chamada"
              }
              aria-pressed={view.muted}
              disabled={view.deafened}
              onClick={() => session.current?.setMuted(!view.muted)}
            >
              {view.muted || view.deafened ? <MicOff size={18} /> : <Mic size={18} />}
            </button>
            <button
              aria-label={
                view.deafened ? "Ativar áudio da chamada" : "Silenciar áudio e microfone da chamada"
              }
              aria-pressed={view.deafened}
              onClick={() => session.current?.setDeafened(!view.deafened)}
            >
              {view.deafened ? <HeadphoneOff size={18} /> : <Headphones size={18} />}
            </button>
            <button className="voice-leave" onClick={() => session.current?.leave()}>
              <PhoneOff size={17} />
              Sair da voz
            </button>
          </div>
        )}
      </div>
      {devicesOpen && <VoiceSettings />}
      {view.error && (
        <p role="alert" className="voice-error">
          {view.error}
        </p>
      )}
      {view.playbackBlocked && (
        <button className="voice-playback" onClick={() => void session.current?.resumeAudio()}>
          <Volume2 size={16} />
          Clique para liberar o áudio dos participantes
        </button>
      )}
      {expanded && (
        <div className="voice-details">
          {active ? (
            <>
              <ul className="voice-members" aria-label="Participantes na voz">
                {view.members.map((m) => (
                  <li
                    key={m.id}
                    className={view.speaking.includes(m.id) && !m.muted ? "speaking" : ""}
                  >
                    <ParticipantAvatar
                      name={m.name}
                      avatar={m.avatar}
                      speaking={view.speaking.includes(m.id) && !m.muted && !m.deafened}
                    />
                    <span>
                      {m.name}
                      <small>
                        {m.id === socket?.id
                          ? "você"
                          : view.connections[m.id] === "connected"
                            ? "conectado"
                            : view.connections[m.id] === "failed"
                              ? "falha de conexão"
                              : "conectando…"}
                      </small>
                    </span>
                    {m.deafened ? (
                      <HeadphoneOff size={14} />
                    ) : m.muted ? (
                      <MicOff size={14} />
                    ) : (
                      <Mic size={14} />
                    )}
                  </li>
                ))}
              </ul>
              <label className="voice-volume">
                <Volume2 size={15} />
                Volume{" "}
                <input
                  aria-label="Volume da chamada"
                  type="range"
                  min="0"
                  max="100"
                  value={view.volume}
                  onChange={(e) => voicePreferences.set({ outputVolume: Number(e.target.value) })}
                />
                <output>{view.volume}%</output>
              </label>
            </>
          ) : (
            <p>
              Compartilhe o convite desta bancada para encontrar sua turma no mesmo canal. O
              microfone só abre ao entrar; nenhum áudio é gravado pelo Zuno.
            </p>
          )}
          <small>
            Ao sair do Studio, a chamada termina. Cada sessão dura até 1 hora; depois, basta entrar
            novamente.
          </small>
        </div>
      )}
    </section>
  );
}
