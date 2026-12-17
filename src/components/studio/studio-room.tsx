"use client";
import { StudioTour } from "./studio-tour";
import { ParticipantAvatar } from "../participant-avatar";
import {
  useCallback,
  useMemo,
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type MouseEvent,
} from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { javascript } from "@codemirror/lang-javascript";
import { python } from "@codemirror/lang-python";
import { useExperience } from "@/components/experience-provider";
import { playSound } from "@/lib/sounds";
import { oneDark } from "@codemirror/theme-one-dark";
import {
  ArrowLeft,
  Check,
  CheckCheck,
  ChevronRight,
  Code2,
  Copy,
  Download,
  MessageCircle,
  PencilRuler,
  Radio,
  Save,
  Send,
  Share2,
  Target,
  Users,
  WifiOff,
  X,
} from "lucide-react";
import { Brand } from "@/components/brand-mark";
import { AmbientBackground } from "@/components/ambient-background";
import { useStudioRoom } from "@/hooks/use-studio-room";
import { participantName, recentRooms } from "@/lib/studio-client";
import { Whiteboard } from "./advanced-whiteboard";
import { TaskBoard } from "./task-board";
import { StudioAuthGate, StudioAccount, useStudioAuth } from "./studio-auth";
import { VoicePanel } from "./voice-panel";
import type { VoiceChannel } from "../../../shared/studio";
import { CodeTools } from "./code-tools";
import { challenges, type Room } from "../../../shared/studio";

const CodeMirror = dynamic(() => import("@uiw/react-codemirror"), {
  ssr: false,
  loading: () => <p className="editor-loading">Preparando o editor…</p>,
});
const editorSetup = { lineNumbers: true, foldGutter: true, highlightActiveLine: true };
type Language = Room["state"]["language"];
type RoomProps = {
  voiceChannel?: VoiceChannel;
  voiceJoinRequest?: number;
  roomId: string;
  embeddedToken?: string;
  embeddedName?: string;
  onExit?: () => void;
};
export function StudioRoom(props: RoomProps) {
  return (
    <StudioAuthGate>
      <RoomEntry {...props} />
    </StudioAuthGate>
  );
}
function RoomEntry({
  roomId,
  embeddedToken,
  embeddedName,
  onExit,
  voiceChannel,
  voiceJoinRequest,
}: RoomProps) {
  const { guest, account } = useStudioAuth();
  const owner = account!.user!.id;
  const [token, setToken] = useState(""),
    [name, setName] = useState(""),
    [joined, setJoined] = useState(false),
    [loaded, setLoaded] = useState(false);
  useEffect(() => {
    const key =
      embeddedToken ||
      new URLSearchParams(window.location.hash.slice(1)).get("key") ||
      recentRooms(owner).find((r) => r.id === roomId)?.token ||
      "";
    setToken(key);
    setName(guest ? "Visitante" : embeddedName || participantName(owner));
    if (embeddedToken || guest) setJoined(true);
    setLoaded(true);
  }, [roomId, embeddedToken, embeddedName, guest, owner]);
  if (!loaded) return <div className="studio-loading">Abrindo sua bancada…</div>;
  if (!token)
    return (
      <div className="studio-gate">
        <Brand theme="violet" />
        <h1>Falta a chave desta sala.</h1>
        <p>Abra o convite completo compartilhado por alguém da sua turma.</p>
        <Link href="/studio" className="studio-primary">
          Voltar ao Studio
          <ArrowLeft size={16} />
        </Link>
      </div>
    );
  if (!joined)
    return (
      <div className="studio-gate">
        <Brand theme="violet" />
        <span className="studio-eyebrow">VAMOS CONSTRUIR JUNTOS</span>
        <h1>Seu lugar na bancada.</h1>
        <p>Escolha como quer aparecer para as outras pessoas.</p>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            try {
              localStorage.setItem("zuno.studio.name." + owner, name.trim());
            } catch {}
            setName(name.trim());
            setJoined(true);
          }}
        >
          <label>
            Seu nome
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              minLength={2}
              maxLength={32}
              required
              autoFocus
            />
          </label>
          <button className="studio-primary" disabled={name.trim().length < 2}>
            Entrar na sala
            <ChevronRight size={18} />
          </button>
        </form>
        <small>Entre com sua conta e use o convite para ver e editar esta sala.</small>
        <Link href="/studio">Voltar aos desafios</Link>
      </div>
    );
  return (
    <RoomWorkspace
      roomId={roomId}
      token={token}
      name={name}
      voiceChannel={voiceChannel}
      voiceJoinRequest={voiceJoinRequest}
      embedded={!!embeddedToken}
      onExit={onExit}
    />
  );
}

function RoomWorkspace({
  roomId,
  token,
  name,
  embedded,
  onExit,
  voiceChannel,
  voiceJoinRequest,
}: {
  roomId: string;
  token: string;
  name: string;
  embedded: boolean;
  voiceChannel?: VoiceChannel;
  voiceJoinRequest?: number;
  onExit?: () => void;
}) {
  const { room, status, error, people, send, socket, clearError } = useStudioRoom(
    roomId,
    token,
    name,
  );
  const [tab, setTab] = useState<"board" | "code" | "decisions" | "tasks">("board"),
    [side, setSide] = useState<"challenge" | "chat">("challenge"),
    [showSide, setShowSide] = useState(false);
  const [code, setCode] = useState(""),
    [language, setLanguage] = useState<Language>("typescript"),
    [codeBase, setCodeBase] = useState(0),
    [codeDirty, setCodeDirty] = useState(false),
    [codeBusy, setCodeBusy] = useState(false);
  // CodeMirror reconfigures its extensions when any of these references changes.
  const editorExtensions = useMemo(
    () => [
      language === "python" ? python() : javascript({ typescript: language === "typescript" }),
    ],
    [language],
  );
  const editCode = useCallback((value: string) => {
    setCode(value);
    setCodeDirty(true);
  }, []);
  const [notes, setNotes] = useState(""),
    [notesBase, setNotesBase] = useState(0),
    [notesDirty, setNotesDirty] = useState(false),
    [notesBusy, setNotesBusy] = useState(false),
    [chat, setChat] = useState(""),
    [chatBusy, setChatBusy] = useState(false),
    [notice, setNotice] = useState("");
  const chatEnd = useRef<HTMLDivElement>(null);
  const connected = status === "connected";
  const { appearance, reducedMotion, theme } = useExperience();
  useEffect(() => {
    if (room && !codeDirty) {
      setCode(room.state.code);
      setLanguage(room.state.language);
      setCodeBase(room.state.codeVersion);
    }
  }, [room, codeDirty]);
  useEffect(() => {
    if (room && !notesDirty) {
      setNotes(room.state.notes);
      setNotesBase(room.state.notesVersion);
    }
  }, [room, notesDirty]);
  useEffect(() => {
    if (!codeDirty && !notesDirty) return;
    const warn = (e: BeforeUnloadEvent) => {
      e.preventDefault();
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [codeDirty, notesDirty]);
  useEffect(() => {
    chatEnd.current?.scrollIntoView({ block: "nearest" });
  }, [room?.state.messages.length, side]);
  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(""), 5000);
    return () => clearTimeout(timer);
  }, [notice]);
  function downloadCode() {
    const ext = { typescript: "ts", javascript: "js", python: "py" }[language];
    const url = URL.createObjectURL(new Blob([code], { type: "text/plain" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `zuno-solution.${ext}`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  async function saveCode() {
    setCodeBusy(true);
    const result = await send({ type: "code.save", code, language, baseVersion: codeBase });
    setCodeBusy(false);
    if (result.ok) {
      setCodeDirty(false);
      setNotice("Código compartilhado com a sala.");
      playSound("success");
    }
  }
  async function saveNotes() {
    setNotesBusy(true);
    const result = await send({ type: "notes.save", notes, baseVersion: notesBase });
    setNotesBusy(false);
    if (result.ok) {
      setNotesDirty(false);
      setNotice("Decisões salvas.");
      playSound("success");
    }
  }
  async function sendChat(e: FormEvent) {
    e.preventDefault();
    if (!connected || chatBusy || !chat.trim()) return;
    setChatBusy(true);
    const result = await send({ type: "chat.send", text: chat });
    setChatBusy(false);
    if (result.ok) {
      setChat("");
      playSound("message");
    }
  }
  const { guest, requireLogin, account } = useStudioAuth();
  async function invite() {
    if (guest) return requireLogin();
    try {
      await navigator.clipboard.writeText(
        `${window.location.origin}/studio/${roomId}#key=${token}`,
      );
      setNotice("Convite copiado. Quem tiver o link poderá editar a sala.");
      playSound("success");
    } catch {
      setNotice("Não foi possível copiar. Use o endereço completo desta página como convite.");
    }
  }
  function guardNavigation(event: MouseEvent<HTMLAnchorElement>) {
    if (
      (codeDirty || notesDirty) &&
      !window.confirm("Há rascunhos não compartilhados. Sair sem salvar?")
    ) {
      event.preventDefault();
    }
  }
  const challenge = challenges.find((c) => c.id === room?.challengeId);
  const codeConflict = !!room && codeDirty && room.state.codeVersion !== codeBase;
  const notesConflict = !!room && notesDirty && room.state.notesVersion !== notesBase;
  return (
    <div className={`studio-shell room-shell ${embedded ? "is-embedded" : ""}`}>
      <StudioTour
        ready={connected && !!room}
        tab={tab}
        showSide={showSide}
        setTab={setTab}
        setShowSide={setShowSide}
      />
      {!embedded && <AmbientBackground reduced={reducedMotion} paused theme={theme} />}
      <header className="studio-top room-top">
        {embedded && (
          <button
            className="embedded-back"
            aria-label="Voltar à conversa"
            title="Voltar à conversa"
            onClick={() => {
              if (
                (!codeDirty && !notesDirty) ||
                window.confirm("Há rascunhos não compartilhados. Sair sem salvar?")
              )
                onExit?.();
            }}
          >
            <ArrowLeft size={18} />
          </button>
        )}
        {!embedded && (
          <>
            <Link
              href="/studio"
              className="studio-back"
              aria-label="Voltar aos desafios"
              onClick={guardNavigation}
            >
              <ArrowLeft size={18} />
            </Link>
            <Link href="/studio" aria-label="Zuno Studio" onClick={guardNavigation}>
              <Brand theme={theme} />
            </Link>
            <span className="studio-wordmark">STUDIO</span>
          </>
        )}
        <div className="room-title">
          <strong>{room?.title || "Conectando à sala…"}</strong>
          <span>{challenge?.category || "Sua bancada"}</span>
        </div>
        <span className={`connection-status ${connected ? "online" : ""}`}>
          {connected ? <Radio size={13} /> : <WifiOff size={13} />}
          <span>
            {connected ? "Ao vivo" : status === "connecting" ? "Conectando" : "Desconectado"}
          </span>
        </span>
        <StudioAccount />
        <div
          className="presence-stack"
          title={people.map((p) => p.name).join(", ")}
          aria-label={`${people.length} participantes conectados`}
        >
          {people.slice(0, 3).map((p) => (
            <ParticipantAvatar key={p.id} id={p.id} name={p.name} avatar={p.avatar} />
          ))}
          <small>{people.length}</small>
        </div>
        <button
          className="studio-primary invite-button"
          onClick={invite}
          disabled={!room}
          aria-label="Convidar para a sala"
        >
          <Share2 size={16} />
          <span>Convidar</span>
        </button>
      </header>
      {(error || notice) && (
        <div className={`studio-banner ${error ? "error" : ""}`} role={error ? "alert" : "status"}>
          <span>{error || notice}</span>
          <button
            aria-label="Fechar aviso"
            onClick={() => {
              clearError();
              setNotice("");
            }}
          >
            <X size={16} />
          </button>
        </div>
      )}
      {!room ? (
        <main className="studio-loading">
          <PencilRuler size={30} />
          <h1>
            {status === "error" ? "Ainda não conseguimos entrar." : "Preparando sua bancada…"}
          </h1>
          <p>{error || "Conectando quadro, código e conversa."}</p>
          <Link href="/studio">Voltar ao Studio</Link>
        </main>
      ) : (
        <main className="room-layout">
          <section className="workbench">
            {account?.options.voice !== false && (
              <VoicePanel
                socket={socket}
                connected={connected}
                requestedChannel={voiceChannel}
                joinRequest={voiceJoinRequest}
              />
            )}
            <div className="workbench-tabs" role="tablist" aria-label="Bancada">
              {[
                { id: "board", label: "Quadro", icon: PencilRuler },
                { id: "code", label: "Código", icon: Code2 },
                { id: "decisions", label: "Decisões", icon: CheckCheck },
                { id: "tasks", label: "Tarefas", icon: Target },
              ].map((t) => (
                <button
                  role="tab"
                  aria-selected={tab === t.id}
                  aria-controls={`panel-${t.id}`}
                  tabIndex={tab === t.id ? 0 : -1}
                  id={`tab-${t.id}`}
                  key={t.id}
                  onClick={() => setTab(t.id as typeof tab)}
                  onKeyDown={(event) => {
                    const tabs = Array.from(
                      event.currentTarget.parentElement!.querySelectorAll<HTMLButtonElement>(
                        '[role="tab"]',
                      ),
                    );
                    const current = tabs.indexOf(event.currentTarget);
                    const next =
                      event.key === "Home"
                        ? 0
                        : event.key === "End"
                          ? tabs.length - 1
                          : event.key === "ArrowRight"
                            ? (current + 1) % tabs.length
                            : event.key === "ArrowLeft"
                              ? (current - 1 + tabs.length) % tabs.length
                              : -1;
                    if (next < 0) return;
                    event.preventDefault();
                    tabs[next].focus();
                    tabs[next].click();
                  }}
                >
                  <t.icon size={17} />
                  {t.label}
                  {((t.id === "code" && codeDirty) || (t.id === "decisions" && notesDirty)) && (
                    <i className="unsaved-dot" />
                  )}
                </button>
              ))}
              <span className="workbench-saved">
                <Check size={12} />{" "}
                {codeDirty || notesDirty
                  ? "rascunho local"
                  : connected
                    ? "sala sincronizada"
                    : "offline"}
              </span>
              <button
                className="mobile-context-toggle"
                aria-label="Mostrar desafio e conversa"
                onClick={() => setShowSide(!showSide)}
              >
                <MessageCircle size={18} />
              </button>
            </div>
            <div
              className="workbench-panel"
              role="tabpanel"
              id={`panel-${tab}`}
              aria-labelledby={`tab-${tab}`}
            >
              {tab === "board" && (
                <Whiteboard
                  elements={room.state.board}
                  drawing={room.state.drawing}
                  roomId={roomId}
                  send={send}
                  connected={connected}
                />
              )}
              {tab === "code" && (
                <div className="code-panel">
                  <div className="editor-toolbar">
                    <span className="file-name">
                      <Code2 size={15} />
                      solution.
                      {language === "typescript" ? "ts" : language === "python" ? "py" : "js"}
                    </span>
                    <label className="sr-only" htmlFor="code-language">
                      Linguagem do código
                    </label>
                    <select
                      id="code-language"
                      value={language}
                      disabled={codeBusy}
                      onChange={(e) => {
                        setLanguage(e.target.value as Language);
                        setCodeDirty(true);
                      }}
                    >
                      <option value="typescript">TypeScript</option>
                      <option value="javascript">JavaScript</option>
                      <option value="python">Python</option>
                    </select>
                    <button
                      onClick={downloadCode}
                      title="Baixar seu rascunho"
                      aria-label="Baixar código"
                    >
                      <Download size={16} />
                    </button>
                    <button
                      className="studio-primary"
                      onClick={saveCode}
                      disabled={!codeDirty || codeBusy || !connected || codeConflict}
                    >
                      <Save size={15} />
                      {codeBusy ? "Salvando…" : "Compartilhar código"}
                    </button>
                  </div>
                  {codeConflict && (
                    <div className="conflict-panel" role="alert">
                      <strong>A versão compartilhada mudou.</strong>
                      <p>
                        Seu rascunho continua no editor. Compare abaixo, baixe uma cópia e escolha
                        qual versão continuar editando.
                      </p>
                      <details>
                        <summary>Ver código compartilhado (v{room.state.codeVersion})</summary>
                        <pre>{room.state.code}</pre>
                      </details>
                      <div>
                        <button
                          onClick={() => {
                            setCodeBase(room.state.codeVersion);
                            clearError();
                          }}
                        >
                          Continuar com meu rascunho
                        </button>
                        <button
                          onClick={() => {
                            downloadCode();
                            setCodeDirty(false);
                            clearError();
                          }}
                        >
                          Baixar meu rascunho e carregar versão da sala
                        </button>
                      </div>
                    </div>
                  )}
                  <CodeMirror
                    value={code}
                    onChange={editCode}
                    extensions={editorExtensions}
                    theme={appearance === "dark" ? oneDark : "light"}
                    height="100%"
                    editable={!codeBusy}
                    basicSetup={editorSetup}
                    aria-label="Editor de código da sala"
                  />
                  <CodeTools
                    code={code}
                    language={language}
                    roomId={roomId}
                    token={token}
                    connected={connected}
                  />
                  <div className="editor-foot">
                    <span>
                      {codeDirty
                        ? "Rascunho local · clique em compartilhar para salvar"
                        : "Sincronizado com a sala"}
                    </span>
                    <span>v{room.state.codeVersion} · TypeScript / JavaScript / Python</span>
                  </div>
                </div>
              )}
              {tab === "tasks" && <TaskBoard room={room} connected={connected} send={send} />}
              {tab === "decisions" && (
                <div className="decisions-panel">
                  <span className="studio-eyebrow">O PORQUÊ TAMBÉM IMPORTA</span>
                  <h2>Guardem o raciocínio.</h2>
                  <p>
                    O que decidiram? Quais alternativas descartaram? O que vale investigar depois?
                  </p>
                  <label htmlFor="room-notes">Decisões e próximos passos</label>
                  <textarea
                    id="room-notes"
                    value={notes}
                    maxLength={6000}
                    disabled={notesBusy}
                    onChange={(e) => {
                      setNotes(e.target.value);
                      setNotesDirty(true);
                    }}
                    placeholder="Escolhemos… porque…\nAinda precisamos validar…"
                  />
                  {notesConflict && (
                    <div className="conflict-panel">
                      <strong>As decisões foram atualizadas por outra pessoa.</strong>
                      <pre>{room.state.notes || "Sem anotações"}</pre>
                      <button
                        onClick={() => {
                          setNotesBase(room.state.notesVersion);
                          clearError();
                        }}
                      >
                        Revisei: continuar com meu rascunho
                      </button>
                      <button
                        onClick={() => {
                          navigator.clipboard
                            .writeText(notes)
                            .then(() => {
                              setNotesDirty(false);
                              clearError();
                            })
                            .catch(() =>
                              setNotice("Copie suas notas antes de substituir o rascunho."),
                            );
                        }}
                      >
                        Copiar meu rascunho e carregar versão compartilhada
                      </button>
                    </div>
                  )}
                  <div className="decisions-actions">
                    <span>
                      {notes.length}/6000 · {notesDirty ? "rascunho local" : "salvo"}
                    </span>
                    <button
                      className="studio-primary"
                      onClick={saveNotes}
                      disabled={!notesDirty || notesBusy || !connected || notesConflict}
                    >
                      <Save size={16} />
                      Salvar decisões
                    </button>
                  </div>
                </div>
              )}
            </div>
          </section>
          <aside className={`studio-context ${showSide ? "is-open" : ""}`}>
            <div className="context-tabs">
              <button
                className={side === "challenge" ? "active" : ""}
                onClick={() => setSide("challenge")}
              >
                <Target size={16} />
                Desafio
              </button>
              <button className={side === "chat" ? "active" : ""} onClick={() => setSide("chat")}>
                <MessageCircle size={16} />
                Conversa <span>{room.state.messages.length}</span>
              </button>
              <button
                className="context-close"
                aria-label="Fechar painel lateral"
                onClick={() => setShowSide(false)}
              >
                <X size={18} />
              </button>
            </div>
            {side === "challenge" ? (
              <div className="challenge-detail">
                <span className="studio-eyebrow">
                  {challenge?.category} · {challenge?.difficulty}
                </span>
                <h2>{challenge?.title}</h2>
                <p>{challenge?.description}</p>
                <TaskBoard
                  room={room}
                  connected={connected}
                  send={send}
                  compact
                  expand={() => {
                    setTab("tasks");
                    setShowSide(false);
                  }}
                />
                <div className="studio-tip">
                  <img src="/zuno-mascot.png" width={72} height={72} alt="Mascote Zuno" />
                  <p>
                    Antes de escrever código, mostre sua ideia no quadro. Uma boa pergunta também é
                    contribuição.
                  </p>
                </div>
                <p className="studio-label">
                  Tarefas organizadas pelo grupo. Não representam aprovação automática de uma
                  solução.
                </p>
                <div className="participants">
                  <h3>
                    <Users size={15} />
                    Na bancada agora
                  </h3>
                  {people.map((p) => (
                    <span key={p.id}>
                      <ParticipantAvatar id={p.id} name={p.name} avatar={p.avatar} />
                      {p.name}
                      {p.id === socket?.id ? " (você)" : ""}
                    </span>
                  ))}
                </div>
              </div>
            ) : (
              <div className="studio-chat">
                <div className="studio-chat-log" role="log" aria-label="Conversa da sala">
                  {room.state.messages.length === 0 && (
                    <div className="studio-chat-empty">
                      <MessageCircle size={30} />
                      <strong>Comece pelo “e se…”.</strong>
                      <p>A conversa da sala aparece aqui para todos.</p>
                    </div>
                  )}
                  {room.state.messages.map((m) => (
                    <article key={m.id}>
                      <header>
                        <strong>{m.author}</strong>
                        <time>
                          {new Date(m.createdAt).toLocaleTimeString("pt-BR", {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </time>
                      </header>
                      <p>{m.text}</p>
                    </article>
                  ))}
                  <div ref={chatEnd} />
                </div>
                <form onSubmit={sendChat}>
                  <textarea
                    aria-label="Mensagem para a sala"
                    placeholder="Compartilhe uma ideia…"
                    value={chat}
                    onChange={(e) => setChat(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                        e.preventDefault();
                        if (!e.repeat) e.currentTarget.form?.requestSubmit();
                      }
                    }}
                    aria-describedby="studio-chat-shortcut"
                    maxLength={guest ? 500 : 1500}
                    disabled={chatBusy}
                    rows={2}
                  />
                  <button
                    className="studio-primary"
                    aria-label="Enviar mensagem para a sala"
                    disabled={!connected || chatBusy || !chat.trim()}
                  >
                    <Send size={17} />
                  </button>
                </form>
                <small id="studio-chat-shortcut" className="studio-label">
                  Enter envia · Shift+Enter quebra a linha
                </small>
              </div>
            )}
          </aside>
        </main>
      )}
    </div>
  );
}
