"use client";
import { useExperience } from "@/components/experience-provider";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  Excalidraw,
  MainMenu,
  convertToExcalidrawElements,
  restoreElements,
  CaptureUpdateAction,
} from "@excalidraw/excalidraw";
import type { ExcalidrawImperativeAPI, BinaryFiles } from "@excalidraw/excalidraw/types";
import type { ExcalidrawElement } from "@excalidraw/excalidraw/element/types";
import "@excalidraw/excalidraw/index.css";
import type { WhiteboardProps } from "./advanced-whiteboard";
import { drawingSchema, type Drawing } from "../../../shared/studio";

const keyOf = (elements: readonly { id: string; version: number; versionNonce: number }[]) =>
  elements.map((e) => `${e.id}:${e.version}:${e.versionNonce}`).join("|");

export default function DrawingCanvas({
  elements,
  drawing,
  send,
  connected,
  roomId,
}: WhiteboardProps) {
  const { appearance } = useExperience();
  const [api, setApi] = useState<ExcalidrawImperativeAPI | null>(null),
    [status, setStatus] = useState("Quadro pronto"),
    [expanded, setExpanded] = useState(false),
    [gesture, setGesture] = useState(0);
  const interacting = useRef(false);
  const pending = useRef<Drawing | null>(null),
    sending = useRef(false),
    timer = useRef<ReturnType<typeof setTimeout> | null>(null),
    suppress = useRef(false),
    alive = useRef(true);
  const sendRef = useRef(send);
  sendRef.current = send;
  const online = useRef(connected);
  online.current = connected;
  const signature = useRef(drawing ? keyOf(drawing.elements) : "");
  const [initial] = useState(() => {
    const converted = elements.flatMap((e) => {
      if (e.kind === "note")
        return convertToExcalidrawElements([
          {
            id: e.id,
            type: "text",
            x: e.x,
            y: e.y,
            text: e.text,
            strokeColor: e.color,
            fontSize: 20,
          },
        ]);
      if (e.kind === "pen")
        return restoreElements(
          [
            {
              id: e.id,
              type: "freedraw",
              x: e.x,
              y: e.y,
              width: e.width,
              height: e.height,
              points: e.points.map((p) => [p.x - e.x, p.y - e.y]),
              strokeColor: e.color,
              version: 1,
              versionNonce: 0,
              isDeleted: false,
            },
          ] as unknown as ExcalidrawElement[],
          null,
        );
      return convertToExcalidrawElements([
        {
          id: e.id,
          type: e.kind === "arrow" ? "arrow" : "rectangle",
          x: e.x,
          y: e.y,
          width: e.width,
          height: e.height,
          strokeColor: e.color,
          ...(e.kind === "arrow"
            ? {
                points: [
                  [0, 0],
                  [e.width, e.height],
                ],
              }
            : {}),
        },
      ]);
    });
    return {
      elements: drawing
        ? restoreElements(drawing.elements as unknown as ExcalidrawElement[], null)
        : converted,
      files: (drawing?.files || {}) as BinaryFiles,
      appState: { viewBackgroundColor: "#ffffff", theme: "dark" as const, gridSize: 20 },
    };
  });

  const flush = useCallback(async () => {
    if (!pending.current || sending.current || !online.current || interacting.current) return;
    const batch = pending.current;
    pending.current = null;
    sending.current = true;
    if (alive.current) setStatus("Sincronizando…");
    const result = await sendRef.current({ type: "drawing.merge", drawing: batch });
    sending.current = false;
    if (result.ok) {
      if (alive.current) setStatus("Quadro sincronizado");
      if (!pending.current)
        try {
          localStorage.removeItem(`zuno.drawing.backup.${roomId}`);
        } catch {}
    } else {
      pending.current = pending.current || batch;
      if (alive.current) setStatus(result.error);
    }
    if (pending.current && result.ok) timer.current = setTimeout(() => void flush(), 600);
  }, [roomId]);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      if (timer.current) clearTimeout(timer.current);
      void flush();
    };
  }, [flush]);
  useEffect(() => {
    if (connected) void flush();
  }, [connected, flush]);
  useEffect(() => {
    const finish = () => {
      if (!interacting.current) return;
      interacting.current = false;
      setGesture((value) => value + 1);
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => void flush(), 150);
    };
    window.addEventListener("pointerup", finish);
    window.addEventListener("pointercancel", finish);
    return () => {
      window.removeEventListener("pointerup", finish);
      window.removeEventListener("pointercancel", finish);
    };
  }, [flush]);
  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => {
      if (pending.current || sending.current) e.preventDefault();
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, []);
  useEffect(() => {
    if (!api || !drawing || interacting.current) return;
    const local = api.getSceneElementsIncludingDeleted();
    if (keyOf(local) === keyOf(drawing.elements)) return;
    const merged = new Map<string, ExcalidrawElement>(local.map((e) => [e.id, e]));
    for (const e of drawing.elements) {
      const old = merged.get(e.id);
      if (
        !old ||
        e.version > old.version ||
        (e.version === old.version && e.versionNonce < old.versionNonce)
      )
        merged.set(e.id, e as unknown as ExcalidrawElement);
    }
    const ordered = [...merged.values()].sort((a, b) => {
      if (!a.index || !b.index) return 0;
      return a.index < b.index ? -1 : a.index > b.index ? 1 : 0;
    });
    const restored = restoreElements(ordered, local);
    suppress.current = true;
    api.addFiles(Object.values(drawing.files) as unknown as Parameters<typeof api.addFiles>[0]);
    signature.current = keyOf(restored);
    api.updateScene({ elements: restored, captureUpdate: CaptureUpdateAction.NEVER });
    suppress.current = false;
  }, [api, drawing, gesture]);
  function onChange(next: readonly ExcalidrawElement[], _state: unknown, files: BinaryFiles) {
    if (suppress.current) return;
    const signatureNow = keyOf(next);
    if (signatureNow === signature.current) return;
    signature.current = signatureNow;
    const supported = next.filter((e) => !["embeddable", "iframe", "magicframe"].includes(e.type));
    const used = new Set(
      supported
        .filter((e) => e.type === "image")
        .map((e) => (e as { fileId?: string | null }).fileId),
    );
    const parsed = drawingSchema.safeParse(
      JSON.parse(
        JSON.stringify({
          elements: supported,
          files: Object.fromEntries(Object.entries(files).filter(([id]) => used.has(id))),
        }),
      ),
    );
    if (!parsed.success) {
      setStatus(
        "Não sincronizado: até 500 formas, 2 MB no quadro e imagens PNG/JPEG/WebP de até 750 KB. Exporte uma cópia.",
      );
      return;
    }
    pending.current = parsed.data;
    try {
      localStorage.setItem(`zuno.drawing.backup.${roomId}`, JSON.stringify(parsed.data));
    } catch {}
    setStatus(online.current ? "Alterações locais…" : "Offline · cópia local guardada");
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => void flush(), 700);
  }
  function restoreBackup() {
    try {
      const value = drawingSchema.parse(
        JSON.parse(localStorage.getItem(`zuno.drawing.backup.${roomId}`) || "null"),
      );
      api?.addFiles(
        Object.values(value.files) as unknown as Parameters<ExcalidrawImperativeAPI["addFiles"]>[0],
      );
      api?.updateScene({
        elements: restoreElements(value.elements as unknown as ExcalidrawElement[], null),
        captureUpdate: CaptureUpdateAction.IMMEDIATELY,
      });
      setStatus("Cópia local restaurada.");
    } catch {
      setStatus("Não há cópia local pendente para esta sala.");
    }
  }
  return (
    <div className={`drawing-shell ${expanded ? "drawing-expanded" : ""}`}>
      <div className="drawing-header">
        <span role="status">{status}</span>
        <button onClick={() => api?.scrollToContent(undefined, { fitToContent: true })}>
          Enquadrar
        </button>
        <button onClick={restoreBackup}>Recuperar rascunho</button>
        <button onClick={() => setExpanded(!expanded)}>
          {expanded ? "Voltar à sala" : "Expandir quadro"}
        </button>
      </div>
      <div
        className="drawing-canvas"
        onPointerDownCapture={() => {
          interacting.current = true;
        }}
      >
        <Excalidraw
          excalidrawAPI={setApi}
          initialData={initial}
          onChange={onChange}
          langCode="pt-BR"
          theme={appearance}
          name="Zuno Studio"
          validateEmbeddable={false}
          UIOptions={{
            canvasActions: { saveToActiveFile: false, export: { saveFileToDisk: true } },
            tools: { image: true },
          }}
          onLinkOpen={(element, event) => {
            event.preventDefault();
            if (element.link && /^https?:\/\//i.test(element.link))
              window.open(element.link, "_blank", "noopener,noreferrer");
          }}
        >
          <MainMenu>
            <MainMenu.DefaultItems.LoadScene />
            <MainMenu.DefaultItems.Export />
            <MainMenu.DefaultItems.SaveAsImage />
            <MainMenu.DefaultItems.ClearCanvas />
            <MainMenu.DefaultItems.ChangeCanvasBackground />
          </MainMenu>
        </Excalidraw>
      </div>
      <div className="drawing-hints">
        <span>
          <kbd>R</kbd> retângulo · <kbd>A</kbd> seta · <kbd>T</kbd> texto · <kbd>P</kbd> lápis ·{" "}
          <kbd>Espaço</kbd> mover
        </span>
        <span>
          <kbd>Ctrl + Enter</kbd> editar pontos da seta · <kbd>?</kbd> todos os atalhos
        </span>
      </div>
    </div>
  );
}
