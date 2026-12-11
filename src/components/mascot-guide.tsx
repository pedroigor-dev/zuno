"use client";

import { useEffect, useRef, useState } from "react";
import { Compass, Hash, Sparkles, X } from "lucide-react";

type Phase = "away" | "in" | "sit" | "out";
type Action = "about" | "channel" | "explore";

const KEY = "zuno.guide.seen";
const FRAME = { idle: 6, blink: 7, waveA: 8, waveB: 9, breathe: 10 };
const WALK = [2, 3, 4, 5];
const WALK_MS = 2600;
const RETURN_MS = 75000;

export function MascotGuide({
  active,
  reduced,
  typing,
  summon,
  onSummoned,
  onAction,
}: {
  active: boolean;
  reduced: boolean;
  typing: boolean;
  summon: number;
  onSummoned: () => void;
  onAction: (action: Action) => void;
}) {
  const [phase, setPhase] = useState<Phase>("away");
  const [frame, setFrame] = useState(FRAME.idle);
  const [bubble, setBubble] = useState(false);
  const [hop, setHop] = useState(0);
  const [waving, setWaving] = useState(false);
  const activeRef = useRef(active);
  const phaseRef = useRef(phase);
  activeRef.current = active;
  phaseRef.current = phase;

  const still = () => reduced || matchMedia("(prefers-reduced-motion: reduce)").matches;

  const arrive = () => {
    if (phaseRef.current !== "away") return;
    if (still()) {
      setPhase("sit");
      setBubble(true);
      return;
    }
    setPhase("in");
  };

  useEffect(() => {
    if (!active || phase !== "away") return;
    let seen = false;
    try {
      seen = sessionStorage.getItem(KEY) === "1";
    } catch {}
    if (seen) return;
    const id = setTimeout(() => {
      try {
        sessionStorage.setItem(KEY, "1");
      } catch {}
      arrive();
    }, 4500);
    return () => clearTimeout(id);
  }, [active, phase]);

  useEffect(() => {
    if (phase !== "away") return;
    let timer = 0;
    const reset = () => {
      clearTimeout(timer);
      timer = window.setTimeout(() => {
        if (activeRef.current) arrive();
      }, RETURN_MS);
    };
    reset();
    const events = ["pointerdown", "keydown", "wheel"] as const;
    events.forEach((e) => window.addEventListener(e, reset, { passive: true }));
    return () => {
      clearTimeout(timer);
      events.forEach((e) => window.removeEventListener(e, reset));
    };
  }, [phase]);

  useEffect(() => {
    if (phase !== "in" && phase !== "out") return;
    let i = 0;
    setFrame(WALK[0]);
    const step = setInterval(() => setFrame(WALK[++i % WALK.length]), 140);
    const done = setTimeout(() => {
      if (phase === "in") {
        setPhase("sit");
        setBubble(true);
        setWaving(true);
      } else {
        setPhase("away");
      }
    }, WALK_MS);
    return () => {
      clearInterval(step);
      clearTimeout(done);
    };
  }, [phase]);

  useEffect(() => {
    if (phase !== "sit") return;
    if (waving && !still()) {
      let i = 0;
      const id = setInterval(() => setFrame(++i % 2 ? FRAME.waveA : FRAME.waveB), 180);
      const stop = setTimeout(() => setWaving(false), 1500);
      return () => {
        clearInterval(id);
        clearTimeout(stop);
      };
    }
    setFrame(FRAME.idle);
    if (still()) return;
    let n = 0;
    const id = setInterval(() => {
      n++;
      if (n % 9 === 0) {
        setFrame(FRAME.blink);
        setTimeout(() => setFrame(FRAME.idle), 160);
      } else if (n % 2 === 0) {
        setFrame(FRAME.breathe);
      } else {
        setFrame(FRAME.idle);
      }
    }, 420);
    return () => clearInterval(id);
  }, [phase, waving]);

  useEffect(() => {
    if (!summon) return;
    onSummoned();
    try {
      sessionStorage.setItem(KEY, "1");
    } catch {}
    const current = phaseRef.current;
    if (current === "away") arrive();
    else if (current === "out") setPhase("in");
    else if (current === "sit") {
      setBubble(true);
      setHop((h) => h + 1);
      if (!still()) setWaving(true);
    }
  }, [summon]);

  useEffect(() => {
    if (typing) setBubble(false);
  }, [typing]);

  useEffect(() => {
    if (!bubble) return;
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") setBubble(false);
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [bubble]);

  const leave = () => {
    setBubble(false);
    if (still()) {
      setPhase("away");
      return;
    }
    setPhase("out");
  };

  const choose = (action: Action) => {
    onAction(action);
    leave();
  };

  if (phase === "away") return null;
  const atRest = phase === "sit";
  return (
    <div
      className={`guide guide-${phase} ${active ? "" : "guide-hidden"}`}
      style={{ ["--walk-ms" as string]: `${WALK_MS}ms` }}
    >
      {bubble && atRest && (
        <div className="guide-bubble" role="dialog" aria-label="Ajuda do Zuno">
          <button className="guide-close" onClick={leave} aria-label="Dispensar o Zuno">
            <X size={14} />
          </button>
          <strong>Oi! Eu sou o Zuno.</strong>
          <p>Precisa de uma ajudinha por aqui?</p>
          <div className="guide-options">
            <button onClick={() => choose("about")}>
              <Sparkles size={14} />
              Como tudo funciona
            </button>
            <button onClick={() => choose("channel")}>
              <Hash size={14} />
              Criar um canal
            </button>
            <button onClick={() => choose("explore")}>
              <Compass size={14} />
              Descobrir comunidades
            </button>
          </div>
          <button className="guide-later" onClick={leave}>
            Agora não
          </button>
        </div>
      )}
      <button
        key={hop}
        className={`guide-body ${hop ? "guide-hop" : ""}`}
        disabled={!atRest}
        aria-label={bubble ? "Fechar a ajuda do Zuno" : "Pedir ajuda ao Zuno"}
        aria-expanded={bubble}
        onClick={() => {
          setHop((h) => h + 1);
          setBubble((b) => !b);
        }}
      >
        <span className="guide-sprite" style={{ backgroundPositionX: `${-frame * 84}px` }} />
        <span className="guide-shadow" />
      </button>
    </div>
  );
}
