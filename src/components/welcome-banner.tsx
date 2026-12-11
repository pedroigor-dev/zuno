"use client";
import { useRef } from "react";
import { Compass, Sparkles } from "lucide-react";
import type { Community } from "@/lib/model";

export function Welcome({
  community,
  onExplore,
  reduced,
}: {
  community: Community;
  onExplore: () => void;
  reduced: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  return (
    <div
      ref={ref}
      className="welcome-banner"
      onPointerMove={(e) => {
        if (
          reduced ||
          matchMedia("(prefers-reduced-motion: reduce)").matches ||
          e.pointerType !== "mouse"
        )
          return;
        const box = e.currentTarget.getBoundingClientRect();
        ref.current?.style.setProperty(
          "--px",
          `${(e.clientX - box.left - box.width / 2) * 0.035}px`,
        );
        ref.current?.style.setProperty(
          "--py",
          `${(e.clientY - box.top - box.height / 2) * 0.035}px`,
        );
      }}
      onPointerLeave={() => {
        ref.current?.style.setProperty("--px", "0px");
        ref.current?.style.setProperty("--py", "0px");
      }}
    >
      <div className="welcome-stars" aria-hidden="true" />
      <div className="welcome-art" aria-hidden="true">
        <div className="orbit-ring ring-back" />
        <div className="hero-planet" />
        <div className="orbit-ring ring-front" />
        <span className="satellite satellite-one" />
        <span className="satellite satellite-two" />
        <span className="hero-spark">✦</span>
      </div>
      <div className="welcome-copy">
        <span className="welcome-badge">
          <Sparkles size={12} /> BEM-VINDO À SUA ÓRBITA
        </span>
        <h2>
          Encontre sua turma.
          <br />
          <span>Crie seu universo.</span>
        </h2>
        <p>
          {community.id === "orbita"
            ? "Boas conversas, ideias soltas e gente que combina com você."
            : community.description}
        </p>
        <button onClick={onExplore}>
          Explore novos espaços
          <Compass size={16} />
        </button>
      </div>
      <span className="hero-coordinate" aria-hidden="true">
        ∞ conexões possíveis
      </span>
    </div>
  );
}
