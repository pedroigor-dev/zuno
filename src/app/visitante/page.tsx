"use client";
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
  const [code, setCode] = useState(false);
  const [opened, setOpened] = useState(false);
  return (
    <main className="guest-room">
      <header>
        <strong>Zuno Studio</strong>
        <span>Visitante</span>
        <a href="/login" target="_blank" rel="noopener noreferrer">
          Entrar na conta ↗
        </a>
      </header>
      <nav aria-label="Ferramentas">
        <button aria-pressed={!code} onClick={() => setCode(false)}>
          <PencilRuler size={18} />
          Quadro
        </button>
        <button
          aria-pressed={code}
          onClick={() => {
            setOpened(true);
            setCode(true);
          }}
        >
          <Code2 size={18} />
          Código
        </button>
      </nav>
      <section hidden={code} aria-label="Quadro local">
        <GuestBoard />
      </section>
      <section hidden={!code} aria-label="Código local">
        {opened && <Editor />}
      </section>
      <footer>
        Modo visitante · Exporte seu trabalho antes de sair. Nada é sincronizado com uma conta.
      </footer>
    </main>
  );
}
