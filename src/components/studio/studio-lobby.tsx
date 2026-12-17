"use client";
import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowUpRight,
  Clock3,
  Code2,
  PencilRuler,
  Plus,
  Radio,
  Sparkles,
} from "lucide-react";
import { Brand } from "@/components/brand-mark";
import { AmbientBackground } from "@/components/ambient-background";
import { StudioAuthGate, useStudioAuth } from "./studio-auth";
import { useExperience } from "../experience-provider";
import { Modal } from "@/components/modal";
import { challenges, type ChallengeId } from "../../../shared/studio";
import {
  createStudioRoom,
  recentRooms,
  rememberRoom,
  roomUrl,
  participantName,
  type RecentRoom,
} from "@/lib/studio-client";

export function StudioLobby() {
  return (
    <StudioAuthGate>
      <AuthenticatedLobby />
    </StudioAuthGate>
  );
}
function AuthenticatedLobby() {
  const { guest, requireLogin, account } = useStudioAuth();
  const owner = account!.user!.id;
  const { theme } = useExperience();
  const [selected, setSelected] = useState<ChallengeId | null>(null),
    [title, setTitle] = useState(""),
    [name, setName] = useState(""),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [recent, setRecent] = useState<RecentRoom[]>([]);
  useEffect(() => {
    if (guest) return;
    setRecent(recentRooms(owner));
    setName(participantName(owner));
  }, []);
  function choose(id: ChallengeId) {
    if (guest) return requireLogin();
    setSelected(id);
    setTitle(challenges.find((c) => c.id === id)!.title);
    setError("");
  }
  async function create(e: FormEvent) {
    e.preventDefault();
    if (!selected) return;
    setBusy(true);
    setError("");
    try {
      const result = await createStudioRoom(title, selected);
      try {
        localStorage.setItem("zuno.studio.name." + owner, name.trim());
      } catch {}
      rememberRoom(result.room, result.token, owner);
      window.location.assign(roomUrl(result.room.id, result.token));
    } catch (e) {
      setError(
        e instanceof TypeError
          ? "A API está desconectada. Inicie o backend e tente novamente."
          : e instanceof Error
            ? e.message
            : "Não foi possível criar a sala.",
      );
      setBusy(false);
    }
  }
  return (
    <div className="studio-shell">
      <AmbientBackground reduced={false} theme={theme} />
      <header className="studio-top">
        <Link href="/" aria-label="Voltar às comunidades">
          <Brand theme={theme} />
        </Link>
        <span className="studio-wordmark">
          STUDIO <i>BETA</i>
        </span>
        <Link href="/" className="studio-back">
          <ArrowLeft size={16} />
          Comunidades
        </Link>
      </header>
      <main className="studio-lobby">
        <section className="studio-hero">
          <div>
            <span className="studio-eyebrow">
              <span /> SEU PRÓXIMO PROJETO COMEÇA EM UMA CONVERSA
            </span>
            <h1>
              Pense em voz alta.
              <br />
              <em>Construa em conjunto.</em>
            </h1>
            <p>
              Um quadro, algumas linhas de código e gente com vontade de criar. Encontre um desafio
              e abra sua bancada.
            </p>
            <button className="studio-primary" onClick={() => choose("free")}>
              <Plus size={18} />
              Criar uma sala livre
              <ArrowUpRight size={18} />
            </button>
            <div className="studio-proof">
              <Radio size={14} /> Colaboração ao vivo · convite por link · trabalho salvo
            </div>
          </div>
          <div className="studio-hero-art" aria-hidden="true">
            <div className="art-orbit" />
            <div className="art-code">
              <span>hello, together.ts</span>
              <code>
                <b>const</b> nextIdea = &#123;
                <br />
                &nbsp; curiosity: <i>true</i>,<br />
                &nbsp; possibilities: <i>Infinity</i>
                <br />
                &#125;;
              </code>
            </div>
            <div className="art-diagram">
              <span className="diagram-node">ideia</span>
              <span className="diagram-line" />
              <span className="diagram-node pink">protótipo</span>
              <PencilRuler size={20} />
            </div>
            <img src="/zuno-mascot.png" alt="" width={128} height={128} />
            <span className="art-caption">menos abas. mais ideias.</span>
          </div>
        </section>
        <div className="studio-section-title">
          <div>
            <span className="studio-eyebrow">APRENDER FAZENDO</span>
            <h2>Qual é o desafio de hoje?</h2>
          </div>
          <span className="studio-label">Desafios guiados, sem correção automática</span>
        </div>
        <section className="challenge-grid" aria-label="Desafios disponíveis">
          {challenges.map((c, index) => (
            <article className={`challenge-card challenge-${index}`} key={c.id}>
              <div className="challenge-card-top">
                <span className="challenge-number">0{index + 1}</span>
                <span>{c.category}</span>
                <Code2 size={20} />
              </div>
              <h3>{c.title}</h3>
              <p>{c.description}</p>
              <div className="challenge-meta">
                <span>{c.difficulty}</span>
                <span>
                  <Clock3 size={13} />
                  {c.duration}
                </span>
              </div>
              <button onClick={() => choose(c.id)}>
                Abrir uma bancada
                <ArrowUpRight size={18} />
              </button>
            </article>
          ))}
        </section>
        {recent.length > 0 && (
          <section className="studio-recent">
            <div className="studio-section-title">
              <h2>Continue de onde parou</h2>
              <span className="studio-label">Convites guardados neste navegador</span>
            </div>
            {recent.map((r) => (
              <Link href={roomUrl(r.id, r.token)} key={r.id}>
                <span className="recent-icon">
                  <PencilRuler size={19} />
                </span>
                <span>
                  <strong>{r.title}</strong>
                  <small>Sala compartilhada</small>
                </span>
                <ArrowUpRight size={18} />
              </Link>
            ))}
          </section>
        )}
        <footer className="studio-footer">
          <Sparkles size={15} /> O desenho explica. O código experimenta. A conversa conecta.
        </footer>
      </main>
      {selected && (
        <Modal
          title="Dê um nome à sua bancada"
          onClose={() => {
            if (!busy) setSelected(null);
          }}
        >
          <form className="form-stack" onSubmit={create}>
            <label>
              Nome da sala
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                minLength={3}
                maxLength={70}
                required
              />
            </label>
            <label>
              Como você quer aparecer?
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                minLength={2}
                maxLength={32}
                required
                placeholder="Seu nome"
              />
            </label>
            <p className="form-note">
              Quem tiver o convite poderá ver e editar esta sala. Compartilhe o link apenas com sua
              turma.
            </p>
            {error && (
              <p role="alert" className="studio-error">
                {error}
              </p>
            )}
            <button
              className="studio-primary"
              disabled={busy || name.trim().length < 2 || title.trim().length < 3}
            >
              {busy ? "Preparando sua sala…" : "Criar e entrar"}
              <ArrowUpRight size={18} />
            </button>
          </form>
        </Modal>
      )}
    </div>
  );
}
