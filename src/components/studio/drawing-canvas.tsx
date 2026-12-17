"use client";
import { useStudioAuth } from "./studio-auth";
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
import { drawingSchema } from "../../../shared/studio";

import { DrawingBuffer } from "@/lib/drawing-buffer";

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
  const { guest, requireLogin, account } = useStudioAuth();
  const [api, setApi] = useState<ExcalidrawImperativeAPI | null>(null),
    [status, setStatus] = useState("Quadro pronto"),
    [expanded, setExpanded] = useState(false),
    [gesture, setGesture] = useState(0);
  const interacting = useRef(false);
  const buffer = useRef(new DrawingBuffer());
  const invalid = useRef(false);
  const sending = useRef(false),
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

  const checkpoint = useCallback(() => {
    try {
      const prepared = buffer.current.checkpoint();
      invalid.current = false;
      if (prepared) {
        try {
          localStorage.setItem(
            `zuno.drawing.backup.${account?.user?.id}.${roomId}`,
            prepared.serialized,
          );
          if (alive.current && !online.current) setStatus("Offline · cópia local guardada");
        } catch {
          if (alive.current) setStatus("Sem espaço para cópia local. Exporte o quadro.");
        }
      }
      return true;
    } catch {
      invalid.current = true;
      if (alive.current)
        setStatus(
          "Não sincronizado: até 500 formas, 2 MB no quadro e imagens PNG/JPEG/WebP de até 750 KB. Exporte uma cópia.",
        );
      return false;
    }
  }, [roomId]);
  const flush = useCallback(async () => {
    // Save even while offline or while another request is in flight.
    if (interacting.current || !checkpoint() || sending.current || !online.current) return;
    const batch = buffer.current.take();
    if (!batch) return;
    sending.current = true;
    if (alive.current) setStatus("Sincronizando…");
    let ok = false;
    try {
      const result = await sendRef.current({ type: "drawing.merge", drawing: batch });
      ok = result.ok;
      if (!result.ok) {
        buffer.current.retry(batch);
        if (alive.current && !invalid.current) setStatus(result.error);
      } else if (!buffer.current.dirty) {
        if (alive.current) setStatus("Quadro sincronizado");
        try {
          localStorage.removeItem(`zuno.drawing.backup.${account?.user?.id}.${roomId}`);
        } catch {}
      }
    } catch {
      buffer.current.retry(batch);
      if (alive.current && !invalid.current) setStatus("Envio interrompido · rascunho pendente");
    } finally {
      sending.current = false;
    }
    if (buffer.current.dirty && ok && alive.current) {
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => void flush(), 600);
    }
  }, [checkpoint, roomId]);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      if (timer.current) clearTimeout(timer.current);
      interacting.current = false;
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
    window.addEventListener("blur", finish);
    return () => {
      window.removeEventListener("pointerup", finish);
      window.removeEventListener("pointercancel", finish);
      window.removeEventListener("blur", finish);
    };
  }, [flush]);
  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => {
      if (buffer.current.dirty || sending.current) {
        checkpoint();
        e.preventDefault();
      }
    };
    const saveOnHide = () => {
      if (document.hidden) checkpoint();
    };
    window.addEventListener("beforeunload", warn);
    document.addEventListener("visibilitychange", saveOnHide);
    return () => {
      window.removeEventListener("beforeunload", warn);
      document.removeEventListener("visibilitychange", saveOnHide);
    };
  }, [checkpoint]);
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
    buffer.current.stage({ elements: next, files });
    setStatus(online.current ? "Alterações locais…" : "Offline · salvando rascunho…");
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => void flush(), 700);
  }
  function restoreBackup() {
    try {
      const value = drawingSchema.parse(
        JSON.parse(
          localStorage.getItem(`zuno.drawing.backup.${account?.user?.id}.${roomId}`) || "null",
        ),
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
        onPasteCapture={(e) => {
          if (guest && e.clipboardData.files.length) {
            e.preventDefault();
            e.stopPropagation();
            requireLogin();
          }
        }}
        onDropCapture={(e) => {
          if (guest && e.dataTransfer.files.length) {
            e.preventDefault();
            e.stopPropagation();
            requireLogin();
          }
        }}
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
            tools: { image: !guest },
          }}
          onLinkOpen={(element, event) => {
            event.preventDefault();
            if (element.link && /^https?:\/\//i.test(element.link))
              window.open(element.link, "_blank", "noopener,noreferrer");
          }}
        >
          <MainMenu>
            {!guest && <MainMenu.DefaultItems.LoadScene />}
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
