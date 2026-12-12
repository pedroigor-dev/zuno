"use client";
import PublicChat from "./public-chat";
import dynamic from "next/dynamic";
import { useState } from "react";
import { PencilRuler, Code2 } from "lucide-react";
import "./guest.css";
const GuestBoard = dynamic(() => import("./board"), {
  ssr: false,
  loading: () => <p role="status">Preparando quadro…</p>,
});
const Editor = dynamic(() => import("./editor"), {
  ssr: false,
  loading: () => <p role="status">Preparando editor…</p>,
});
export default function Guest() {
  const [tab, setTab] = useState("chat");
  const [board, setBoard] = useState(false);
  const [opened, setOpened] = useState(false);
  return (
    <main className="guest-room">
      <header>
        <strong>Zuno Central</strong>
        <a href="/login" target="_blank" rel="noopener noreferrer">
          Entrar no Zuno ↗
        </a>
      </header>
      <nav aria-label="Ferramentas">
        <button aria-pressed={tab === "chat"} onClick={() => setTab("chat")}>
          Conversas
        </button>
        <button
          aria-pressed={tab === "board"}
          onClick={() => {
            setBoard(true);
            setTab("board");
          }}
        >
          <PencilRuler size={18} />
          Quadro
        </button>
        <button
          aria-pressed={tab === "code"}
          onClick={() => {
            setOpened(true);
            setTab("code");
          }}
        >
          <Code2 size={18} />
          Código
        </button>
      </nav>
      <section hidden={tab !== "chat"} aria-label="Conversas públicas">
        <PublicChat active={tab === "chat"} />
      </section>
      <section hidden={tab !== "board"} aria-label="Quadro local">
        {board && <GuestBoard />}
      </section>
      <section hidden={tab !== "code"} aria-label="Código local">
        {opened && <Editor />}
      </section>
      <footer>
        {tab === "chat"
          ? "Conversa pública · Nunca compartilhe dados pessoais."
          : "Quadro e código locais · Exporte seu trabalho antes de sair."}
      </footer>
    </main>
  );
}
