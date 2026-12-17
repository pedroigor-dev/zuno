"use client";
import { playSound } from "@/lib/sounds";

import { useEffect, useRef, useState } from "react";

import { toPng, toSvg, toBlob } from "html-to-image";

import { Camera, Download, Play, Copy, X } from "lucide-react";

import { useStudioAuth } from "./studio-auth";

import { browserRun } from "@/lib/browser-run";
import { API_URL } from "@/lib/studio-client";

type Props = { code: string; language: string; roomId: string; token: string; connected: boolean };

type Result = {
  stdout: string;

  stderr: string;

  status: string;

  exitCode: number | null;

  durationMs: number;
};

const backgrounds = {
  Aurora: "linear-gradient(135deg,#6850d9,#de76b5,#78cbd7)",

  Órbita: "linear-gradient(135deg,#13102b,#7138ac,#251c56)",

  Menta: "linear-gradient(135deg,#53c4ad,#c7edd2)",

  PôrDoSol: "linear-gradient(135deg,#f9ac70,#d9598c,#744eb0)",

  Transparente: "transparent",
};

export function CodeTools({ code, language, roomId, token, connected }: Props) {
  const { account, refresh, guest, requireLogin } = useStudioAuth();

  const local = account?.options.execution === false;
  const pending = useRef<AbortController | null>(null);
  useEffect(() => () => pending.current?.abort(), []);
  const [stdin, setStdin] = useState(""),
    [busy, setBusy] = useState(false),
    [result, setResult] = useState<Result | null>(null),
    [error, setError] = useState(""),
    [capture, setCapture] = useState(false);

  async function run() {
    if (!local && guest) return requireLogin();
    setBusy(true);

    setError("");

    setResult(null);

    try {
      if (local) {
        const controller = new AbortController();
        pending.current = controller;
        const data = await browserRun(code, language, stdin, controller.signal);
        setResult(data);
        playSound(data.exitCode === 0 ? "success" : "error");
        return;
      }
      const response = await fetch(`${API_URL}/rooms/${roomId}/executions`, {
        method: "POST",

        credentials: "include",

        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },

        body: JSON.stringify({ code, language, stdin }),

        signal: AbortSignal.timeout(25000),
      });

      const data = await response.json();

      if (!response.ok) throw new Error(data.message || "Não foi possível executar.");

      setResult(data);
      playSound(data.exitCode === 0 ? "success" : "error");
    } catch (e) {
      playSound("error");
      setError(e instanceof Error ? e.message : "Falha na execução.");
    } finally {
      setBusy(false);

      pending.current = null;
      if (!local) void refresh();
    }
  }

  return (
    <section className="code-tools" aria-label="Executar e exportar código">
      <div className="execution-actions">
        <button
          className="studio-primary"

          onClick={run}

          disabled={
            busy ||
            !connected ||
            !account?.user ||
            (!local && account?.quota?.remaining === 0) ||
            !code.trim() ||
            code.length > 40000
          }
        >
          <Play size={15} />

          {busy ? "Executando…" : "Executar código"}
        </button>

        {busy && local && <button onClick={() => pending.current?.abort()}>Parar</button>}
        <button onClick={() => setCapture(true)}>
          <Camera size={16} />
          Criar imagem
        </button>

        <small>
          {!local
            ? "Rascunho atual · saída visível só para você"
            : "Execução local no navegador · só você vê o resultado"}
        </small>
      </div>

      {!local && account?.quota && (
        <div className="execution-quota">
          <span>
            <strong>{account.quota.remaining}</strong> de {account.quota.limit} execuções
            disponíveis hoje
          </span>
          <small>
            Até 10 por minuto · renova às{" "}
            {new Date(account.quota.resetsAt).toLocaleTimeString("pt-BR", {
              hour: "2-digit",
              minute: "2-digit",
            })}
          </small>
        </div>
      )}

      <>
        <details className="execution-input">
          <summary>
            Entrada padrão {local && language !== "python" ? "(readline ou prompt)" : "(stdin)"}
          </summary>

          <textarea
            aria-label="Entrada padrão do programa"

            value={stdin}

            onChange={(e) => setStdin(e.target.value)}

            maxLength={8000}

            placeholder="Um valor por linha, conforme o programa espera."

            rows={3}
          />
        </details>

        <div className="execution-output" role="status" aria-live="polite">
          {error ? (
            <p className="execution-error">{error}</p>
          ) : result ? (
            <>
              <header>
                <strong>
                  {{
                    success: "Concluído",

                    error: "Erro no programa",

                    timeout: "Limite de tempo atingido",

                    output_limit: "Limite de saída atingido",
                  }[result.status] || result.status}
                </strong>

                <span>
                  {result.durationMs} ms · saída {result.exitCode ?? "interrompida"}
                </span>

                <button
                  aria-label="Copiar saída"

                  onClick={() =>
                    navigator.clipboard

                      .writeText(result.stdout + result.stderr)

                      .catch(() => setError("Não foi possível copiar."))
                  }
                >
                  <Copy size={14} />
                </button>
              </header>

              <pre>
                {result.stdout ||
                  (!result.stderr
                    ? "Sem saída. Use console.log() ou print() para mostrar valores."
                    : "")}
              </pre>

              {result.stderr && <pre className="execution-error">{result.stderr}</pre>}
            </>
          ) : (
            <p>
              {busy
                ? local
                  ? "Carregando o interpretador no navegador…"
                  : "Preparando um container descartável…"
                : "O resultado do seu programa aparece aqui."}
            </p>
          )}
        </div>

        <p className="execution-limits">
          {local
            ? "Até 7 s · WebAssembly · Python ou QuickJS, sem Node.js, rede ou pacotes externos."
            : "Até 7 s · 192 MB · sem internet ou pacotes externos."}{" "}
          TypeScript executa com remoção de tipos, sem verificação de tipos.
        </p>
      </>
      {capture && <CodeImage code={code} language={language} close={() => setCapture(false)} />}
    </section>
  );
}

function CodeImage({
  code,

  language,

  close,
}: {
  code: string;

  language: string;

  close: () => void;
}) {
  const ref = useRef<HTMLDivElement>(null);

  const dialog = useRef<HTMLElement>(null);

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;

    return () => previous?.focus();
  }, []);

  const [background, setBackground] = useState<keyof typeof backgrounds>("Aurora"),
    [light, setLight] = useState(false),
    [padding, setPadding] = useState(40),
    [font, setFont] = useState(14),
    [width, setWidth] = useState(760),
    [numbers, setNumbers] = useState(true),
    [title, setTitle] = useState(
      `solution.${language === "python" ? "py" : language === "typescript" ? "ts" : "js"}`,
    ),
    [busy, setBusy] = useState(false),
    [message, setMessage] = useState("");

  const lines = code.split("\n");

  const tooLarge = lines.length > 200 || code.length > 20000;

  async function exportImage(kind: "png" | "svg" | "clipboard") {
    if (!ref.current) return;

    setBusy(true);

    setMessage("");

    try {
      const options = { pixelRatio: 2, cacheBust: true, skipFonts: true };

      if (kind === "clipboard") {
        const blob = toBlob(ref.current, options).then((value) => {
          if (!value) throw new Error("Imagem vazia.");

          return value;
        });

        await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);

        setMessage("Imagem copiada.");
      } else {
        const data = await (kind === "png" ? toPng : toSvg)(ref.current, options);

        const a = document.createElement("a");

        a.href = data;

        a.download = `zuno-code.${kind}`;

        a.click();

        setMessage("Imagem exportada.");
      }
    } catch {
      setMessage(
        kind === "clipboard"
          ? "Este navegador não permitiu copiar a imagem. Use Baixar PNG."
          : "Não foi possível exportar. Tente PNG ou reduza o tamanho do trecho.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <div
      className="code-image-overlay"

      onKeyDown={(e) => {
        if (e.key === "Escape") close();

        if (e.key === "Tab") {
          const items = dialog.current?.querySelectorAll<HTMLElement>(
            "button:not(:disabled),input,select,a[href]",
          );

          if (!items?.length) return;

          const first = items[0],
            last = items[items.length - 1];

          if (e.shiftKey && document.activeElement === first) {
            e.preventDefault();

            last.focus();
          } else if (!e.shiftKey && document.activeElement === last) {
            e.preventDefault();

            first.focus();
          }
        }
      }}
    >
      <section
        ref={dialog}

        role="dialog"

        aria-modal="true"

        aria-label="Criar imagem do código"

        className="code-image-dialog"
      >
        <header>
          <div>
            <span className="studio-eyebrow">ZUNO SNAPSHOT</span>

            <h2>Seu código, do seu jeito.</h2>
          </div>

          <button onClick={close} aria-label="Fechar criador de imagem" autoFocus>
            <X />
          </button>
        </header>

        <div className="snapshot-controls">
          <label>
            Fundo
            <select
              value={background}

              onChange={(e) => setBackground(e.target.value as keyof typeof backgrounds)}
            >
              {Object.keys(backgrounds).map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
          </label>

          <label>
            Tema
            <select
              value={light ? "light" : "dark"}

              onChange={(e) => setLight(e.target.value === "light")}
            >
              <option value="dark">Escuro</option>

              <option value="light">Claro</option>
            </select>
          </label>

          <label>
            Título
            <input value={title} maxLength={60} onChange={(e) => setTitle(e.target.value)} />
          </label>

          <label>
            Margem {padding}px
            <input
              type="range"

              min="16"

              max="80"

              step="8"

              value={padding}

              onChange={(e) => setPadding(+e.target.value)}
            />
          </label>

          <label>
            Fonte {font}px
            <input
              type="range"

              min="12"

              max="22"

              value={font}

              onChange={(e) => setFont(+e.target.value)}
            />
          </label>

          <label>
            Largura
            <select value={width} onChange={(e) => setWidth(+e.target.value)}>
              <option value="560">Compacta · 560px</option>

              <option value="760">Padrão · 760px</option>

              <option value="1080">Ampla · 1080px</option>
            </select>
          </label>

          <label>
            <input
              type="checkbox"

              checked={numbers}

              onChange={(e) => setNumbers(e.target.checked)}
            />
            Números de linha
          </label>
        </div>

        {tooLarge && (
          <p role="alert">
            Escolha um trecho de até 200 linhas e 20.000 caracteres para exportar. O arquivo de
            código completo pode ser baixado no editor.
          </p>
        )}

        <div className="snapshot-scroll">
          <div
            ref={ref}

            style={{ width, padding, background: backgrounds[background], boxSizing: "border-box" }}
          >
            <div
              style={{
                background: light ? "#faf8ff" : "#161321",

                color: light ? "#302441" : "#e9e2f7",

                borderRadius: 14,

                boxShadow: "0 18px 48px #0005",

                overflow: "hidden",

                fontFamily: "monospace",
              }}
            >
              <div
                style={{
                  display: "flex",

                  gap: 7,

                  alignItems: "center",

                  padding: "18px 20px",

                  borderBottom: "1px solid #8883",
                }}
              >
                {["#ff6969", "#ffca62", "#67dca2"].map((c) => (
                  <i
                    key={c}

                    style={{
                      display: "block",

                      width: 11,

                      height: 11,

                      borderRadius: "50%",

                      background: c,
                    }}
                  />
                ))}

                <span style={{ marginLeft: 16, fontSize: 12, opacity: 0.7 }}>{title}</span>
              </div>

              <div style={{ padding: 24, fontSize: font, lineHeight: 1.65 }}>
                {lines.slice(0, 200).map((line, i) => (
                  <div key={i} style={{ display: "flex" }}>
                    {numbers && (
                      <span style={{ minWidth: 38, opacity: 0.35, userSelect: "none" }}>
                        {i + 1}
                      </span>
                    )}

                    <pre
                      style={{
                        margin: 0,

                        whiteSpace: "pre-wrap",

                        overflowWrap: "anywhere",

                        font: "inherit",

                        flex: 1,
                      }}
                    >
                      <CodeTokens line={line} light={light} />

                      {!line ? " " : ""}
                    </pre>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        <footer>
          <span role="status">{message || "Exportação local · PNG em 2×"}</span>

          <button disabled={busy || tooLarge} onClick={() => exportImage("clipboard")}>
            <Copy size={15} />
            Copiar
          </button>

          <button disabled={busy || tooLarge} onClick={() => exportImage("svg")}>
            SVG
          </button>

          <button
            className="studio-primary"

            disabled={busy || tooLarge}

            onClick={() => exportImage("png")}
          >
            <Download size={16} />

            {busy ? "Exportando…" : "Baixar PNG"}
          </button>
        </footer>
      </section>
    </div>
  );
}

// Highlight a presentation-only copy. React escapes every token; never render source as HTML.

function CodeTokens({ line, light }: { line: string; light: boolean }) {
  const tokens = line.split(
    /(\/\/.*|#.*|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|\b(?:const|let|var|function|return|export|import|from|if|else|for|while|class|def|print|async|await|type|interface|true|false|null|None|True|False|raise|throw|new)\b|\b\d+(?:\.\d+)?\b)/g,
  );

  return (
    <>
      {tokens.map((t, i) => (
        <span
          key={i}

          style={{
            color: /^(\/\/|#)/.test(t)
              ? light
                ? "#737387"
                : "#9091a7"
              : /^["']/.test(t)
                ? light
                  ? "#23754f"
                  : "#a6e3b5"
                : /^\d/.test(t)
                  ? light
                    ? "#9f5d20"
                    : "#f9c98e"
                  : /^\w+$/.test(t)
                    ? light
                      ? "#7944b0"
                      : "#c7a0fa"
                    : undefined,
          }}
        >
          {t}
        </span>
      ))}
    </>
  );
}
