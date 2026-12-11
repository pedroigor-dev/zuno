"use client";
import { Modal } from "@/components/modal";
import { useState, type FormEvent } from "react";
import { Plus, GripVertical, Check, X, Trash2, AlignLeft } from "lucide-react";
import { roomTasks, type Room, type StudioTask } from "../../../shared/studio";
import type { OperationInput } from "@/hooks/use-studio-room";
import type { OperationResult } from "../../../shared/studio";
type Props = {
  room: Room;
  connected: boolean;
  send: (op: OperationInput) => Promise<OperationResult>;
  compact?: boolean;
  expand?: () => void;
};
const columns = [
  { id: "todo", title: "A fazer", hint: "Ideias prontas para começar" },
  { id: "doing", title: "Em andamento", hint: "Uma coisa de cada vez" },
  { id: "done", title: "Concluído", hint: "Pequenas vitórias, grandes passos" },
] as const;
export function TaskBoard({ room, connected, send, compact, expand }: Props) {
  const tasks = roomTasks(room);
  const [draft, setDraft] = useState<StudioTask | null>(null),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  async function move(task: StudioTask, status: StudioTask["status"]) {
    if (!connected || busy || task.status === status) return;
    setBusy(true);
    const result = await send({
      type: "task.put",
      task: { ...task, status },
      baseVersion: task.version,
    });
    setError(result.ok ? "" : result.error);
    setBusy(false);
  }
  async function save(e: FormEvent) {
    e.preventDefault();
    if (!draft) return;
    setBusy(true);
    const result = await send({
      type: "task.put",
      task: { ...draft, version: Math.max(0, draft.version) },
      baseVersion: draft.version,
    });
    if (result.ok) setDraft(null);
    else setError(result.error);
    setBusy(false);
  }
  return (
    <section className={`task-board ${compact ? "compact" : ""}`} aria-label="Quadro de tarefas">
      <header className="task-board-heading">
        <div>
          <span className="studio-eyebrow">PASSO A PASSO, JUNTOS</span>
          <h2>{compact ? "Plano da sala" : "Da ideia à entrega."}</h2>
        </div>
        <div>
          {expand && <button onClick={expand}>Ampliar</button>}
          <button
            disabled={!connected || tasks.length >= 80}
            onClick={() => {
              setError("");
              setDraft({
                id: crypto.randomUUID(),
                title: "",
                description: "",
                status: "todo",
                version: -1,
              });
            }}
          >
            <Plus size={15} /> Cartão
          </button>
        </div>
      </header>
      <div className="task-progress">
        <span>
          {tasks.filter((t) => t.status === "done").length} de {tasks.length} concluídos
        </span>
        <progress max={tasks.length || 1} value={tasks.filter((t) => t.status === "done").length} />
      </div>
      {error && (
        <p className="studio-error" role="alert">
          {error}
        </p>
      )}
      <div className="kanban-columns">
        {columns.map((column) => (
          <section
            key={column.id}
            className={`kanban-column ${column.id}`}
            onDragOver={(e) => {
              if (connected) e.preventDefault();
            }}
            onDrop={(e) => {
              e.preventDefault();
              const task = tasks.find((t) => t.id === e.dataTransfer.getData("text/zuno-task"));
              if (task) void move(task, column.id);
            }}
            aria-label={column.title}
          >
            <header>
              <i />
              <h3>{column.title}</h3>
              <span>{tasks.filter((t) => t.status === column.id).length}</span>
            </header>
            {!compact && <p className="kanban-hint">{column.hint}</p>}
            <div className="kanban-stack">
              {tasks
                .filter((t) => t.status === column.id)
                .map((task) => (
                  <article
                    className="task-card"
                    key={task.id}
                    draggable={connected && !busy}
                    onDragStart={(e) => e.dataTransfer.setData("text/zuno-task", task.id)}
                  >
                    <div className="task-card-meta">
                      <span>
                        {task.id.startsWith("goal-") ? "ETAPA DO DESAFIO" : "DA SUA EQUIPE"}
                      </span>
                      <GripVertical size={14} />
                    </div>
                    <button
                      className="task-title"
                      onClick={() => {
                        setDraft({ ...task });
                        setError("");
                      }}
                    >
                      {task.status === "done" && <Check size={14} />}
                      {task.title}
                    </button>
                    {task.description && (
                      <p className="task-description">
                        <AlignLeft size={13} />
                        {task.description}
                      </p>
                    )}
                    <footer>
                      <span className={`task-dot ${task.status}`} />
                      <select
                        aria-label={`Status de ${task.title}`}
                        value={task.status}
                        disabled={!connected || busy}
                        onChange={(e) => move(task, e.target.value as StudioTask["status"])}
                      >
                        {columns.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.title}
                          </option>
                        ))}
                      </select>
                    </footer>
                  </article>
                ))}
              {!tasks.some((t) => t.status === column.id) && (
                <div className="kanban-empty">
                  Arraste um cartão para cá
                  <br />
                  <small>ou use o seletor de status</small>
                </div>
              )}
            </div>
          </section>
        ))}
      </div>
      {draft && (
        <Modal
          title={draft.version < 0 ? "Novo cartão" : "Editar cartão"}
          onClose={() => {
            if (!busy) setDraft(null);
          }}
        >
          <form className="task-edit" aria-label="Editar cartão" onSubmit={save}>
            <label>
              Título
              <input
                autoFocus
                required
                maxLength={180}
                value={draft.title}
                onChange={(e) => setDraft({ ...draft, title: e.target.value })}
              />
            </label>
            <label>
              Descrição
              <textarea
                maxLength={1500}
                rows={4}
                value={draft.description}
                onChange={(e) => setDraft({ ...draft, description: e.target.value })}
                placeholder="O que precisamos fazer? Como saber que terminou?"
              />
            </label>
            <label>
              Status
              <select
                value={draft.status}
                onChange={(e) =>
                  setDraft({ ...draft, status: e.target.value as StudioTask["status"] })
                }
              >
                {columns.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.title}
                  </option>
                ))}
              </select>
            </label>
            {error && <p role="alert">{error}</p>}
            <footer>
              {!draft.id.startsWith("goal-") && tasks.some((t) => t.id === draft.id) && (
                <button
                  type="button"
                  disabled={busy || !connected}
                  onClick={async () => {
                    if (!window.confirm("Excluir este cartão?")) return;
                    setBusy(true);
                    const r = await send({
                      type: "task.delete",
                      taskId: draft.id,
                      baseVersion: draft.version,
                    });
                    setBusy(false);
                    if (r.ok) setDraft(null);
                    else setError(r.error);
                  }}
                >
                  <Trash2 size={15} /> Excluir
                </button>
              )}
              <button
                className="studio-primary"
                disabled={busy || !connected || !draft.title.trim()}
              >
                Salvar cartão
              </button>
            </footer>
          </form>
        </Modal>
      )}
    </section>
  );
}
