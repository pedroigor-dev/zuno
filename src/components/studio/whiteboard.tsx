"use client";
import { useId, useRef, useState, type PointerEvent } from "react";
import {
  ArrowUpRight,
  Download,
  MousePointer2,
  Pencil,
  Square,
  StickyNote,
  Trash2,
} from "lucide-react";
import type { BoardElement } from "../../../shared/studio";
import type { OperationInput } from "@/hooks/use-studio-room";
import { noteGeometry, pointBounds } from "@/lib/board-geometry";
type Tool = "select" | BoardElement["kind"];
type Point = { x: number; y: number };
const colors = ["#c4a7ff", "#ff91d5", "#7de6d2", "#ffcf91"] as const;
const tools = [
  { id: "select", name: "Selecionar e mover", icon: MousePointer2 },
  { id: "pen", name: "Desenhar", icon: Pencil },
  { id: "rectangle", name: "Retângulo", icon: Square },
  { id: "arrow", name: "Seta", icon: ArrowUpRight },
  { id: "note", name: "Nota", icon: StickyNote },
] as const;
export function Whiteboard({
  elements,
  send,
  connected,
}: {
  elements: BoardElement[];
  send: (op: OperationInput) => Promise<{ ok: boolean }>;
  connected: boolean;
}) {
  const [tool, setTool] = useState<Tool>("select"),
    [color, setColor] = useState<(typeof colors)[number]>(colors[0]),
    [selected, setSelected] = useState<string>(),
    [text, setText] = useState("Sua ideia aqui"),
    [draft, setDraft] = useState<BoardElement>(),
    [saving, setSaving] = useState(false);
  const gesture = useRef<
      { start: Point; original?: BoardElement; draft: BoardElement } | undefined
    >(undefined),
    svg = useRef<SVGSVGElement>(null);
  const marker = useId().replace(/:/g, "");
  function point(e: PointerEvent<SVGSVGElement>): Point {
    const matrix = e.currentTarget.getScreenCTM();
    const local = new DOMPoint(e.clientX, e.clientY).matrixTransform(matrix?.inverse());
    return {
      x: Math.max(0, Math.min(1600, local.x)),
      y: Math.max(0, Math.min(1000, local.y)),
    };
  }
  function down(e: PointerEvent<SVGSVGElement>) {
    if (!connected || saving || e.button !== 0) return;
    const p = point(e);
    const id = (e.target as Element).closest("[data-element]")?.getAttribute("data-element");
    const existing = elements.find((el) => el.id === id);
    setSelected(existing?.id);
    if (tool === "select" && !existing) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const next: BoardElement =
      tool === "select" && existing
        ? { ...existing }
        : {
            id: crypto.randomUUID(),
            kind: tool as BoardElement["kind"],
            x: p.x,
            y: p.y,
            width: 0,
            height: 0,
            ...(tool === "note" ? noteGeometry(p, text) : {}),
            text: tool === "note" ? text : "",
            color,
            points: tool === "pen" || tool === "arrow" ? [p] : [],
            version: 0,
          };
    gesture.current = { start: p, original: tool === "select" ? existing : undefined, draft: next };
    setDraft(next);
  }
  function move(e: PointerEvent<SVGSVGElement>) {
    const g = gesture.current;
    if (!g) return;
    const p = point(e);
    let next = { ...g.draft };
    if (g.original) {
      const dx = Math.max(
        -g.original.x,
        Math.min(1600 - g.original.x - g.original.width, p.x - g.start.x),
      );
      const dy = Math.max(
        -g.original.y,
        Math.min(1000 - g.original.y - g.original.height, p.y - g.start.y),
      );
      next = {
        ...g.original,
        x: g.original.x + dx,
        y: g.original.y + dy,
        points: g.original.points.map((pt) => ({
          x: Math.max(0, Math.min(1600, pt.x + dx)),
          y: Math.max(0, Math.min(1000, pt.y + dy)),
        })),
      };
    } else if (next.kind === "pen") {
      if (next.points.length < 500) next.points = [...next.points, p];
      Object.assign(next, pointBounds(next.points));
    } else if (next.kind === "arrow") {
      next.points = [g.start, p];
      next.x = Math.min(g.start.x, p.x);
      next.y = Math.min(g.start.y, p.y);
      next.width = Math.abs(p.x - g.start.x);
      next.height = Math.abs(p.y - g.start.y);
    } else if (next.kind === "rectangle") {
      next.x = Math.min(g.start.x, p.x);
      next.y = Math.min(g.start.y, p.y);
      next.width = Math.abs(p.x - g.start.x);
      next.height = Math.abs(p.y - g.start.y);
    }
    g.draft = next;
    setDraft(next);
  }
  async function up() {
    const g = gesture.current;
    gesture.current = undefined;
    if (!g) return;
    const element = g.draft;
    if (
      (element.kind === "rectangle" && (element.width < 8 || element.height < 8)) ||
      ((element.kind === "pen" || element.kind === "arrow") && element.points.length < 2)
    ) {
      setDraft(undefined);
      return;
    }
    setSaving(true);
    await send({ type: "board.put", element, baseVersion: g.original?.version ?? -1 });
    setSaving(false);
    setDraft(undefined);
    setSelected(element.id);
  }
  async function remove() {
    const el = elements.find((e) => e.id === selected);
    if (!el) return;
    setSaving(true);
    await send({ type: "board.delete", elementId: el.id, baseVersion: el.version });
    setSaving(false);
    setSelected(undefined);
  }
  function download() {
    if (!svg.current) return;
    const copy = svg.current.cloneNode(true) as SVGSVGElement;
    copy.querySelectorAll(".board-selection").forEach((e) => e.remove());
    copy.setAttribute("xmlns", "http://www.w3.org/2000/svg");
    const url = URL.createObjectURL(
      new Blob([new XMLSerializer().serializeToString(copy)], { type: "image/svg+xml" }),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = "zuno-quadro.svg";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  const shown = [...elements.filter((e) => e.id !== draft?.id), ...(draft ? [draft] : [])];
  return (
    <div className="whiteboard">
      <div className="board-toolbar" role="toolbar" aria-label="Ferramentas do quadro">
        {tools.map((t) => (
          <button
            key={t.id}
            className={tool === t.id ? "active" : ""}
            aria-label={t.name}
            title={t.name}
            aria-pressed={tool === t.id}
            onClick={() => setTool(t.id)}
          >
            <t.icon size={18} />
          </button>
        ))}
        <span className="tool-divider" />
        {colors.map((c, i) => (
          <button
            key={c}
            className={`board-color ${c === color ? "active" : ""}`}
            style={{ "--swatch": c } as React.CSSProperties}
            aria-label={`Cor ${["violeta", "rosa", "menta", "pêssego"][i]}`}
            aria-pressed={c === color}
            onClick={() => setColor(c)}
          />
        ))}
        <span className="tool-divider" />
        <button
          onClick={remove}
          disabled={!selected || saving || !connected}
          aria-label="Excluir elemento selecionado"
          title="Excluir elemento"
        >
          <Trash2 size={17} />
        </button>
        <button onClick={download} aria-label="Baixar quadro SVG" title="Baixar quadro">
          <Download size={17} />
        </button>
      </div>
      {tool === "note" && (
        <label className="board-note-input">
          Texto da nota
          <input value={text} onChange={(e) => setText(e.target.value)} maxLength={200} />
          <span>Clique no quadro para colocar.</span>
        </label>
      )}
      <div className="board-surface">
        <svg
          ref={svg}
          viewBox="0 0 1600 1000"
          onPointerDown={down}
          onPointerMove={move}
          onPointerUp={up}
          onPointerCancel={() => {
            gesture.current = undefined;
            setDraft(undefined);
          }}
          role="img"
          aria-label={`Quadro colaborativo com ${elements.length} elementos`}
          style={{ cursor: tool === "select" ? "default" : "crosshair" }}
        >
          <defs>
            <pattern id={`${marker}-grid`} width="30" height="30" patternUnits="userSpaceOnUse">
              <circle cx="1" cy="1" r="1" fill="#b99dda" opacity=".19" />
            </pattern>
          </defs>
          <rect width="1600" height="1000" fill="#110b20" />
          <rect width="1600" height="1000" fill={`url(#${marker}-grid)`} />
          {shown.map((el) => (
            <g
              key={el.id}
              data-element={el.id}
              style={{ cursor: tool === "select" ? "grab" : undefined }}
            >
              {el.kind === "rectangle" && (
                <rect
                  x={el.x}
                  y={el.y}
                  width={el.width}
                  height={el.height}
                  rx="14"
                  fill={`${el.color}12`}
                  stroke={el.color}
                  strokeWidth="3"
                />
              )}
              {el.kind === "pen" && (
                <polyline
                  points={el.points.map((p) => `${p.x},${p.y}`).join(" ")}
                  fill="none"
                  stroke={el.color}
                  strokeWidth="4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              )}
              {el.kind === "arrow" && el.points.length > 1 && (
                <>
                  <defs>
                    <marker
                      id={`${marker}-${el.id}`}
                      markerWidth="12"
                      markerHeight="12"
                      refX="9"
                      refY="5"
                      orient="auto"
                    >
                      <path d="M0 0 L10 5 L0 10" fill="none" stroke={el.color} strokeWidth="1.5" />
                    </marker>
                  </defs>
                  <line
                    x1={el.points[0].x}
                    y1={el.points[0].y}
                    x2={el.points[1].x}
                    y2={el.points[1].y}
                    stroke={el.color}
                    strokeWidth="3"
                    markerEnd={`url(#${marker}-${el.id})`}
                  />
                </>
              )}
              {el.kind === "note" && (
                <>
                  <rect
                    x={el.x}
                    y={el.y}
                    width={el.width}
                    height={el.height}
                    rx="10"
                    fill={el.color}
                  />
                  <text
                    x={el.x + 18}
                    y={el.y + 30}
                    fill="#21132f"
                    fontSize="18"
                    fontFamily="sans-serif"
                  >
                    {Array.from({ length: Math.ceil(el.text.length / 22) }, (_, i) => (
                      <tspan x={el.x + 18} dy={i ? 23 : 0} key={i}>
                        {el.text.slice(i * 22, (i + 1) * 22)}
                      </tspan>
                    ))}
                  </text>
                </>
              )}
              {selected === el.id && (
                <rect
                  className="board-selection"
                  x={el.x - 5}
                  y={el.y - 5}
                  width={Math.max(el.width, 10) + 10}
                  height={Math.max(el.height, 10) + 10}
                  fill="none"
                  stroke="#fff"
                  strokeWidth="1.5"
                  strokeDasharray="5 5"
                  pointerEvents="none"
                />
              )}
            </g>
          ))}
        </svg>
        {elements.length === 0 && !draft && (
          <div className="board-empty">
            <Pencil size={26} />
            <strong>Toda solução começa com um rabisco.</strong>
            <span>Escolha uma ferramenta e desenhe seu raciocínio.</span>
          </div>
        )}
      </div>
      <div className="board-footer">
        <span>
          {saving
            ? "Compartilhando traço…"
            : connected
              ? "Traços compartilhados ao soltar o ponteiro"
              : "Quadro desconectado"}
        </span>
        <span>{elements.length}/200 elementos · 1600 × 1000</span>
      </div>
      <details className="board-accessible">
        <summary>Elementos e edição por formulário</summary>
        <p>Use o formulário para adicionar notas sem desenhar.</p>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (saving || !connected || !text.trim()) return;
            setSaving(true);
            const el: BoardElement = {
              id: crypto.randomUUID(),
              kind: "note",
              ...noteGeometry(
                {
                  x: 60 + (elements.length % 5) * 260,
                  y: 60 + Math.floor((elements.length % 20) / 5) * 180,
                },
                text,
              ),
              color,
              text,
              points: [],
              version: 0,
            };
            await send({ type: "board.put", element: el, baseVersion: -1 });
            setSaving(false);
          }}
        >
          <input
            aria-label="Conteúdo da nota acessível"
            value={text}
            onChange={(e) => setText(e.target.value)}
            maxLength={200}
          />
          <button disabled={!connected || saving || !text.trim()}>Adicionar nota</button>
        </form>
        {elements.map((el, i) => (
          <button
            key={el.id}
            onClick={() => {
              setSelected(el.id);
              setTool("select");
            }}
          >
            {i + 1}. {el.kind}
            {el.text ? `: ${el.text}` : ""}
          </button>
        ))}
      </details>
    </div>
  );
}
