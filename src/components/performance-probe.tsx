"use client";
import { useEffect, useRef, useState } from "react";

/** Opt-in, local-only measurement. Never records content or sends telemetry. */
export function PerformanceProbe() {
  const [enabled, setEnabled] = useState(false);
  const [result, setResult] = useState("Pronto para medir");
  const [busy, setBusy] = useState(false);
  const cleanup = useRef(() => {});
  const [isolation, setIsolation] = useState("none");
  const [inventory, setInventory] = useState("");
  useEffect(() => {
    if (!enabled) return;
    const root = document.documentElement;
    root.dataset.perfIsolation = isolation;
    const svgs = [...document.querySelectorAll<SVGSVGElement>("svg")].filter((s) =>
      s.querySelector("animate"),
    );
    const paused =
      isolation === "svg" || isolation === "blank" ? svgs.filter((s) => !s.animationsPaused()) : [];
    paused.forEach((s) => s.pauseAnimations());
    return () => {
      delete root.dataset.perfIsolation;
      paused.forEach((s) => s.unpauseAnimations());
    };
  }, [enabled, isolation]);
  useEffect(() => {
    setEnabled(new URLSearchParams(location.search).get("perf") === "1");
    return () => cleanup.current();
  }, []);
  function measure() {
    cleanup.current();
    setBusy(true);
    setInventory(
      `CSS/Web animations: ${document.getAnimations().filter((a) => a.playState === "running").length}; SVG animate: ${document.querySelectorAll("svg animate").length}; canvases: ${[...document.querySelectorAll("canvas")].map((c) => `${c.width}×${c.height}`).join(", ")}`,
    );
    setResult("Medindo 15 segundos… mantenha esta aba visível.");
    const frames: number[] = [];
    let last = 0,
      start = 0,
      raf = 0,
      longTasks = 0,
      longMs = 0,
      done = false;
    const observer = new PerformanceObserver((list) => {
      for (const e of list.getEntries()) {
        longTasks++;
        longMs += e.duration;
      }
    });
    try {
      observer.observe({ type: "longtask" });
    } catch {
      /* Unsupported browser. */
    }
    const stop = () => {
      done = true;
      cancelAnimationFrame(raf);
      observer.disconnect();
      document.removeEventListener("visibilitychange", visibility);
    };
    const visibility = () => {
      if (document.hidden) {
        stop();
        setBusy(false);
        setResult("Medição cancelada: aba oculta.");
      }
    };
    document.addEventListener("visibilitychange", visibility);
    cleanup.current = stop;
    const tick = (now: number) => {
      if (done) return;
      if (!start) start = now;
      if (last) frames.push(now - last);
      last = now;
      if (now - start < 15000) {
        raf = requestAnimationFrame(tick);
        return;
      }
      stop();
      frames.sort((a, b) => a - b);
      const fps = frames.length / ((now - start) / 1000);
      const p95 = frames[Math.floor(frames.length * 0.95)] || 0;
      const slow = frames.filter((t) => t > 25).length;
      setResult(
        `${fps.toFixed(1)} FPS · p95 ${p95.toFixed(1)} ms · quadros >25ms ${slow}/${frames.length} · tarefas >50ms ${longTasks} (${longMs.toFixed(0)} ms) · ${innerWidth}×${innerHeight} DPR ${devicePixelRatio}`,
      );
      setBusy(false);
    };
    raf = requestAnimationFrame(tick);
  }
  if (!enabled) return null;
  return (
    <aside
      aria-label="Diagnóstico local de desempenho"
      style={{
        position: "fixed",
        right: 12,
        bottom: 12,
        zIndex: 9999,
        maxWidth: 440,
        padding: 12,
        background: "#161022",
        color: "#fff",
        border: "1px solid #9975d0",
        borderRadius: 12,
        font: "12px system-ui",
      }}
    >
      <style>{`
        [data-perf-isolation="svg"] .z-glyph g { filter: none !important; }
        [data-perf-isolation="css"] *, [data-perf-isolation="css"] *::before, [data-perf-isolation="css"] *::after { animation-play-state: paused !important; }
        [data-perf-isolation="blur"] *, [data-perf-isolation="blur"] *::before, [data-perf-isolation="blur"] *::after { filter: none !important; backdrop-filter: none !important; -webkit-backdrop-filter: none !important; }
        [data-perf-isolation="blank"] .zuno-app { visibility: hidden !important; }
      `}</style>
      <label>
        Isolar custo (diagnóstico)
        <select
          aria-label="Isolar custo"
          value={isolation}
          disabled={busy}
          onChange={(e) => setIsolation(e.target.value)}
        >
          <option value="none">Visual normal</option>
          <option value="svg">Sem filtros/animações SVG da marca</option>
          <option value="css">Pausar animações CSS</option>
          <option value="blur">Sem blur e filtros CSS</option>
          <option value="blank">Controle: ocultar interface</option>
        </select>
      </label>
      <p>{inventory}</p>
      <button
        onClick={measure}
        disabled={busy}
        style={{ padding: 8, border: "1px solid #9975d0", borderRadius: 6 }}
      >
        Medir FPS por 15 segundos
      </button>
      <p role="status" style={{ marginTop: 8, lineHeight: 1.5 }}>
        {result}
      </p>
    </aside>
  );
}
