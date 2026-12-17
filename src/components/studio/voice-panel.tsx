"use client";
import { useContext, useEffect, useRef, useState } from "react";
import { VoiceSettings } from "../voice-settings";
import { Modal } from "../modal";
import { ShieldCheck, Radio, AudioLines } from "lucide-react";
import { useStudioAuth } from "./studio-auth";
import { VoiceMediaContext } from "./voice-media-context";
import { voicePreferences } from "@/lib/voice-preferences";
import type { Socket } from "socket.io-client";
import {
  Settings,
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
  const options = useStudioAuth().account?.options;
  const direct = options?.directVoice === true,
    relay = options?.socketVoice === true;
  const [invite, setInvite] = useState<VoiceChannel | null>(null);
  const media = useContext(VoiceMediaContext);
  const [view, setView] = useState<VoiceView>(emptyVoice);
  const [channel, setChannel] = useState<VoiceChannel>(requestedChannel || "lounge");
  const [devicesOpen, setDevicesOpen] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const viewRef = useRef(view);
  viewRef.current = view;
  const session = useRef<VoiceSession | null>(null);
  useEffect(() => {
    setInvite(null);
    setView(emptyVoice);
    if (!socket) return;
    const current = new VoiceSession(socket, {
      media,
      direct,
      relay,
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
  }, [socket, media, direct, relay]);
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
      const target = requestedChannel || "lounge";
      if (viewRef.current.status !== "idle" && viewRef.current.channel === target) return;
      if (direct || relay) setInvite(target);
      else void current.enter(target);
    }, 0);
    return () => clearTimeout(timer);
  }, [joinRequest, connected, socket, requestedChannel, direct, relay]);
  const devicesButton = (
    <button
      type="button"
      className="voice-gear"
      aria-label="Configurações de voz"
      title="Configurações de voz"
      aria-haspopup="dialog"
      onClick={() => setDevicesOpen(true)}
    >
      <Settings size={18} />
    </button>
  );
  const active = view.status === "joined",
    pending = view.status === "joining";
  return (
    <section className={`voice-dock ${active ? "is-connected" : ""}`} aria-label="Áudio da sala">
      {invite && connected && (
        <Modal
          title={active ? "Trocar de canal?" : "Entrar na voz?"}
          onClose={() => setInvite(null)}
        >
          <div className="voice-invite">
            <div className="voice-destination">
              <span>
                <Headphones size={22} />
              </span>
              <div>
                <small>ZUNO STUDIO</small>
                <strong>{invite === "lounge" ? "Sala de estar" : "Foco & companhia"}</strong>
              </div>
              <AudioLines size={28} aria-hidden />
            </div>
            <div className="voice-notice">
              {relay ? <ShieldCheck size={20} /> : <Radio size={20} />}
              <div>
                <strong>
                  {relay
                    ? "Seu IP fica oculto dos participantes"
                    : "Conexão direta entre participantes"}
                </strong>
                <p>
                  {relay
                    ? "O áudio passa pelo servidor do Zuno com criptografia em trânsito. O servidor recebe o áudio e não grava a chamada."
                    : "Quem está na chamada ou entrar depois pode descobrir seu IP público. Usamos o STUN do Google. Algumas redes bloqueiam a conexão."}
                </p>
              </div>
            </div>
            <div className="voice-notice">
              <Mic size={20} />
              <div>
                <strong>Microfone ligado ao entrar</strong>
                <p>
                  Você pode silenciar ou sair a qualquer momento.
                  {relay ? " Se a franquia acabar, a chamada termina." : ""}
                </p>
              </div>
            </div>
            <div className="voice-invite-actions">
              <button type="button" className="button ghost" onClick={() => setInvite(null)}>
                Cancelar
              </button>
              <button
                type="button"
                className="button primary"
                onClick={() => {
                  setInvite(null);
                  void session.current?.enter(invite, true);
                }}
              >
                <Mic size={17} />
                {active ? "Trocar de canal" : "Entrar com áudio"}
              </button>
            </div>
          </div>
        </Modal>
      )}
      {devicesOpen && (
        <Modal title="Configurações de voz" wide onClose={() => setDevicesOpen(false)}>
          <div className="voice-quick-settings">
            {active && (
              <p className="voice-call-state">
                <Headphones size={16} />
                {view.muted || view.deafened
                  ? "Seu microfone está silenciado na chamada."
                  : "A chamada continua com o microfone ligado durante o teste."}
              </p>
            )}
            <VoiceSettings />
            {view.error && <p role="alert">{view.error}</p>}
            {view.playbackBlocked && (
              <button className="button ghost" onClick={() => void session.current?.resumeAudio()}>
                Tentar ativar a saída de áudio
              </button>
            )}
            <button type="button" className="button primary" onClick={() => setDevicesOpen(false)}>
              Concluído
            </button>
          </div>
        </Modal>
      )}
      <div className="voice-toolbar">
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
                ? relay
                  ? `${view.members.length}/6 na voz · via Zuno`
                  : `${view.members.length}/6 na voz · ${Object.values(view.connections).filter((s) => s === "connected").length} conexões de áudio`
                : relay
                  ? "Voz via Zuno · IP oculto na sala"
                  : "Voz ao vivo · somente nesta bancada"}
            </small>
          </span>
          <ChevronDown size={15} />
        </button>
        {!active && !pending && (
          <>
            {devicesButton}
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
                if (direct || relay) setInvite(channel);
                else void session.current?.join(channel);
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
            {devicesButton}
            <button className="voice-leave" onClick={() => session.current?.leave()}>
              <PhoneOff size={17} />
              Sair da voz
            </button>
          </div>
        )}
      </div>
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
                          : relay
                            ? "via Zuno"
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
