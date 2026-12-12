import { useState, useEffect, useRef, useCallback } from "react";
import { Reply, Send, SmilePlus } from "lucide-react";
import { API_URL } from "../../lib/studio-client";

type Message = {
  id: string;
  name: string;
  guest: boolean;
  mine: boolean;
  time: string;
  reply: string;
  content: string;
  reactions: { emoji: string; total: number; mine: number }[];
};
type View = {
  name: string;
  guest: boolean;
  claim?: string;
  channels: { name: string; id: string; community: string }[];
  messages: Message[];
};
const home = "central-geral";
const api = API_URL + "/auth/public-chat";
export default function PublicChat({ active }: { active: boolean }) {
  const [channel, select] = useState(home);
  return <Room key={channel} active={active} channel={channel} select={select} />;
}
function Room({
  active,
  channel,
  select,
}: {
  active: boolean;
  channel: string;
  select: (id: string) => void;
}) {
  const [view, set] = useState<View | null>(),
    [error, fail] = useState(""),
    [busy, wait] = useState(false);
  const [text, draft] = useState(""),
    [reply, quote] = useState<Message>(),
    [picker, pick] = useState("");
  const list = useRef<HTMLDivElement>(null),
    input = useRef<HTMLInputElement>(null),
    pending = useRef(false),
    version = useRef(0);
  const load = useCallback(
    async (body?: object, path = "") => {
      if (pending.current) return;
      const seq = ++version.current;
      if (body) {
        pending.current = true;
        wait(true);
        fail("");
      }
      try {
        const response = await fetch(api + path + "?channel=" + encodeURIComponent(channel), {
          credentials: "include",
          method: body ? "POST" : "GET",
          headers: body ? { "Content-Type": "application/json" } : {},
          body: JSON.stringify(body),
        });
        if (seq !== version.current) return;
        if (response.status === 401) {
          set(null);
          quote(undefined);
          draft("");
          return;
        }
        if (response.status === 403 && channel !== home) {
          select(home);
          return;
        }
        const data = await response.json();
        if (!response.ok) throw new Error(data.message || "Não foi possível continuar.");
        if (seq !== version.current) return;
        if (path) return true;
        const box = list.current,
          scroll = body || !box || box.scrollHeight - box.scrollTop - box.clientHeight < 80;
        set(data);
        if (scroll)
          requestAnimationFrame(() => {
            if (list.current) list.current.scrollTop = list.current.scrollHeight;
          });
        return true;
      } catch (e) {
        fail(e instanceof Error ? e.message : "Erro de conexão.");
      } finally {
        if (body) {
          pending.current = false;
          wait(false);
        }
      }
    },
    [channel, select],
  );
  useEffect(() => {
    if (!active) return;
    const refresh = () => {
      if (!document.hidden) void load();
    };
    refresh();
    window.addEventListener("focus", refresh);
    const timer = view === null ? undefined : setInterval(refresh, 4500);
    return () => {
      window.removeEventListener("focus", refresh);
      clearInterval(timer);
    };
  }, [active, load, view === null]);
  if (!view)
    return (
      <div className="central-start">
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (await load({ name: new FormData(e.currentTarget).get("name") }, "/guest"))
              void load();
          }}
        >
          <h2>{view === null ? "Como quer ser chamado?" : "Abrindo a Central…"}</h2>
          {view === null && (
            <>
              <p>
                Seu apelido vale por 24 horas. Você pode conversar, responder e reagir nos canais
                públicos.
              </p>
              <input
                required
                name="name"
                aria-label="Seu apelido"
                placeholder="Seu apelido"
                minLength={2}
                maxLength={24}
              />
              <button disabled={busy}>Entrar na conversa</button>
              <small>
                Para enviar arquivos, criar comunidades ou conversar por voz, entre na sua conta.
              </small>
            </>
          )}
          {error && <p role="alert">{error}</p>}
        </form>
      </div>
    );
  const current = view.channels.find((c) => c.id === channel);
  return (
    <div className="central">
      <aside>
        {view.channels.map((c, i) => (
          <div key={c.id}>
            {view.channels[i - 1]?.community !== c.community && <strong>{c.community}</strong>}
            <button aria-pressed={channel === c.id} onClick={() => select(c.id)}>
              # {c.name}
            </button>
          </div>
        ))}
      </aside>
      <div className="central-main">
        <div className="central-top">
          <strong># {current?.name}</strong>
          <select
            aria-label="Canal público"
            value={channel}
            onChange={(e) => select(e.target.value)}
          >
            {view.channels.map((c) => (
              <option key={c.id} value={c.id}>
                {c.community} · #{c.name}
              </option>
            ))}
          </select>
          <small>
            {view.name} · {view.guest ? "Visitante" : "Conta conectada"}
          </small>
        </div>
        <div className="central-feed" ref={list} role="log">
          {!view.messages.length && (
            <div>
              <h2>Bem-vindo a #{current?.name}</h2>
              <p>Que tal começar a conversa?</p>
            </div>
          )}
          {view.messages.map((m) => (
            <article key={m.id}>
              <b
                style={{
                  background: "hsl(" + (((m.name.codePointAt(0) || 1) * 31) % 360) + " 52% 38%)",
                }}
              >
                {Array.from(m.name)[0]?.toUpperCase()}
              </b>
              <div>
                <strong>{m.name}</strong> {m.guest && <small>Visitante</small>}{" "}
                {m.mine && <small>você</small>}{" "}
                <time>
                  {new Date(m.time).toLocaleTimeString("pt-BR", {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </time>
                {m.reply && <blockquote>{m.reply}</blockquote>}
                <p>{m.content}</p>
                {m.reactions.map((r) => (
                  <button
                    key={r.emoji}
                    aria-pressed={!!r.mine}
                    onClick={() => load({ messageId: m.id, emoji: r.emoji })}
                  >
                    {r.emoji} {r.total}
                  </button>
                ))}
                <button
                  aria-label="Reagir"
                  aria-expanded={picker === m.id}
                  onClick={() => pick(picker === m.id ? "" : m.id)}
                >
                  <SmilePlus size={16} />
                </button>
                <button
                  aria-label="Responder"
                  onClick={() => {
                    quote(m);
                    input.current?.focus();
                  }}
                >
                  <Reply size={16} />
                </button>
                {picker === m.id && (
                  <div>
                    {["👍", "❤️", "😂", "🚀", "✨", "🔥"].map((emoji) => (
                      <button
                        key={emoji}
                        onClick={() => {
                          pick("");
                          void load({ messageId: m.id, emoji });
                        }}
                      >
                        {emoji}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </article>
          ))}
        </div>
        <div className="central-bottom">
          {view.claim && (
            <button
              disabled={busy}
              onClick={async () => {
                if (await load({}, "/claim")) void load();
              }}
            >
              Usar “{view.claim}” como nome da conta e vincular mensagens
            </button>
          )}
          {error && (
            <button role="alert" onClick={() => fail("")}>
              {error} ×
            </button>
          )}
          {reply && <button onClick={() => quote(undefined)}>Respondendo a {reply.name} ×</button>}
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (text.trim() && (await load({ content: text, replyId: reply?.id }))) {
                draft("");
                quote(undefined);
                input.current?.focus();
              }
            }}
          >
            <input
              ref={input}
              aria-label="Mensagem"
              placeholder={"Converse em #" + current?.name}
              value={text}
              readOnly={busy}
              maxLength={500}
              onChange={(e) => draft(e.target.value)}
            />
            <button disabled={busy || !text.trim()} aria-label="Enviar">
              <Send size={18} />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
