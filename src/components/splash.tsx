"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowRight } from "lucide-react";
import type { Theme } from "@/lib/z-art";
import { ZGlyph } from "./brand-mark";
import { RadiantZ } from "./radiant-z";

const KEY = "zuno.intro.seen";

export function Splash({
  theme,
  reduced,
  onDone,
  onExplore,
}: {
  theme: Theme;
  reduced: boolean;
  onDone: () => void;
  onExplore: () => void;
}) {
  const [phase, setPhase] = useState<"check" | "play" | "leave" | "gone">("check");
  const enter = useRef<HTMLButtonElement>(null);
  const [narrow, setNarrow] = useState(false);

  useEffect(() => {
    let seen = false;
    try {
      seen = sessionStorage.getItem(KEY) === "1";
    } catch {}
    const opensStudio = new URLSearchParams(window.location.search).get("studio") === "open";
    if (opensStudio || seen || reduced || matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setPhase("gone");
      onDone();
      return;
    }
    setNarrow(matchMedia("(max-width: 760px)").matches);
    setPhase("play");
  }, []);

  useEffect(() => {
    if (phase === "play") {
      const focus = setTimeout(() => enter.current?.focus({ preventScroll: true }), 1400);
      const key = (event: KeyboardEvent) => {
        if (event.key === "Escape") setPhase("leave");
      };
      window.addEventListener("keydown", key);
      return () => {
        clearTimeout(focus);
        window.removeEventListener("keydown", key);
      };
    }
    if (phase === "leave") {
      try {
        sessionStorage.setItem(KEY, "1");
      } catch {}
      const id = setTimeout(() => {
        setPhase("gone");
        onDone();
      }, 1100);
      return () => clearTimeout(id);
    }
  }, [phase, onDone]);

  if (phase === "gone") return null;
  return (
    <div
      className={`splash splash-${phase}`}
      role="dialog"
      aria-modal="true"
      aria-label="Boas-vindas ao Zuno"
    >
      <header className="splash-nav">
        <span className="splash-logo">
          <ZGlyph theme={theme} size={22} haze={false} />
          zuno
        </span>
        <button className="splash-chip" onClick={() => setPhase("leave")}>
          Entrar
        </button>
      </header>
      {phase !== "check" && (
        <RadiantZ
          theme={theme}
          ignite
          className="splash-z"
          scale={narrow ? 0.95 : 0.74}
          streaks={0.55}
          smear={1}
          bands={narrow ? 11 : 9}
          center={narrow ? [0.5, 0.34] : [0.29, 0.52]}
        />
      )}
      <div className="splash-copy">
        <span className="splash-pill">
          <span className="splash-dots" aria-hidden="true">
            <i />
            <i />
            <i />
          </span>
          Comunidades, conversas e gente boa
        </span>
        <h1>
          Conexões em
          <br />
          alta frequência
          <span className="splash-icon" aria-hidden="true">
            <ZGlyph theme={theme} size={34} haze={false} />
          </span>
        </h1>
        <p>Encontre sua turma, crie seu espaço e converse do seu jeito.</p>
        <div className="splash-actions">
          <button ref={enter} className="splash-primary" onClick={() => setPhase("leave")}>
            Entrar no Zuno
          </button>
          <button
            className="splash-link"
            onClick={() => {
              onExplore();
              setPhase("leave");
            }}
          >
            Explorar comunidades <ArrowRight size={15} />
          </button>
        </div>
      </div>
    </div>
  );
}
