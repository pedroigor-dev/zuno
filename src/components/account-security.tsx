"use client";
import { useState, useEffect } from "react";
import { Monitor, ShieldCheck, Trash2 } from "lucide-react";
import { API_URL } from "@/lib/studio-client";
import { useStudioAuth } from "./studio/studio-auth";
type AccountInfo = {
  name: string;
  sessions: {
    id: string;
    created: number | null;
    expires: number;
    device: string;
    current: boolean;
  }[];
  owned: { id: string; name: string; members: { name: string; id: string }[] }[];
};
async function request(path = "", body?: object) {
  const response = await fetch(API_URL + "/auth/account" + path, {
    credentials: "include",
    cache: "no-store",
    method: body ? "POST" : "GET",
    headers: body ? { "Content-Type": "application/json" } : {},
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(20000),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.message || "Não foi possível atualizar a conta.");
  return data;
}
const date = (time: number) =>
  new Date(time).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" });
export function AccountSecurity() {
  const { account } = useStudioAuth();
  const [info, set] = useState<AccountInfo>(),
    [error, fail] = useState(""),
    [pending, busy] = useState(false),
    [open, show] = useState(false),
    [word, confirm] = useState(""),
    [owners, assign] = useState<Record<string, string>>({}),
    [notice, tell] = useState("");
  useEffect(() => {
    let live = true;
    request()
      .then((r) => {
        if (live) set(r);
      })
      .catch((e) => {
        if (live) fail(e.message);
      });
    return () => {
      live = false;
    };
  }, []);
  async function change(path: string, body: object) {
    busy(true);
    fail("");
    tell("");
    try {
      await request(path, body);
      if (path === "/delete") {
        try {
          const id = account?.user?.id;
          for (const k of Object.keys(localStorage))
            if (
              k === "zuno.studio.rooms." + id ||
              k === "zuno.studio.name." + id ||
              k.startsWith("zuno.drawing.backup." + id + ".") ||
              k === "zuno.status." + id ||
              k === "zuno.studio.tour.v1." + id ||
              k.startsWith("zuno.studio.community." + id + ".")
            )
              localStorage.removeItem(k);
        } catch {}
        window.location.replace("/login?deleted=1");
        return;
      }
      set(await request());
      tell("Sessões atualizadas.");
    } catch (e) {
      fail((e as Error).message);
    } finally {
      busy(false);
    }
  }
  const current = info?.sessions.find((s) => s.current);
  const fresh = current?.created && current.created > Date.now() - 600000;
  const provider = account?.user?.id.split(":")[0];
  return (
    <div className="account-security form-stack">
      <p className="muted">
        Sessões de {info?.name || account?.user?.name}. Encerre as que não reconhece. Os nomes dos
        dispositivos são aproximados.
      </p>
      {info?.sessions.map((s) => (
        <div className="security-row" key={s.id}>
          <Monitor size={20} />
          <div>
            <strong>
              {s.device}
              {s.current ? " · Este dispositivo" : ""}
            </strong>
            <small>
              {s.created ? "Início em " + date(s.created) + " · " : ""}Expira em {date(s.expires)}
            </small>
          </div>
          {!s.current && (
            <button
              className="button"
              type="button"
              disabled={pending}
              onClick={() => change("/revoke", { id: s.id })}
            >
              Encerrar
            </button>
          )}
        </div>
      ))}
      {info && info.sessions.length > 1 && (
        <button
          className="button"
          type="button"
          disabled={pending}
          onClick={() => change("/revoke", { id: "others" })}
        >
          Encerrar as outras sessões
        </button>
      )}
      <p role="status">{notice}</p>
      <a className="button" href="/seguranca" target="_blank" rel="noopener noreferrer">
        <ShieldCheck size={18} />
        Segurança e permissões
      </a>
      <div className="security-danger">
        <h4>Excluir conta</h4>
        <p>
          Esta ação é permanente e afeta apenas o Zuno. Remove seu perfil, fotos, mensagens dos
          canais, reações, arquivos enviados e vínculos. Todas as sessões serão encerradas.
        </p>
        <p>
          Quadros, código, decisões, tarefas e conversas compartilhadas do Studio podem permanecer.
          Citações, cópias de terceiros e rascunhos locais também.{" "}
          <a href="/privacidade" target="_blank" rel="noopener noreferrer">
            Ver detalhes
          </a>
        </p>
        {info && !open && (
          <button className="button" type="button" onClick={() => show(true)}>
            <Trash2 size={16} />
            Revisar exclusão
          </button>
        )}
        {info && open && (
          <div className="form-stack">
            {!fresh ? (
              <>
                <p>Por segurança, entre novamente. Depois, volte aqui em até 10 minutos.</p>
                {(provider === "github" || provider === "google") && (
                  <a className="button" href={API_URL + "/auth/" + provider + "?returnTo=%2F"}>
                    Entrar novamente
                  </a>
                )}
              </>
            ) : (
              <>
                {info.owned.map((g) => (
                  <label key={g.id}>
                    {g.name}
                    {g.members.length ? (
                      <select
                        value={owners[g.id] || ""}
                        onChange={(e) => assign({ ...owners, [g.id]: e.target.value })}
                      >
                        <option value="">Transferir a comunidade para…</option>
                        {g.members.map((m, i) => (
                          <option key={m.id} value={m.id}>
                            {m.name} · membro {i + 1}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <span>
                        <input
                          type="checkbox"
                          checked={owners[g.id] === "delete"}
                          onChange={(e) =>
                            assign({ ...owners, [g.id]: e.target.checked ? "delete" : "" })
                          }
                        />{" "}
                        Também excluir esta comunidade sem outros membros, seus canais e o Studio
                        inteiro
                      </span>
                    )}
                  </label>
                ))}
                <label>
                  Digite EXCLUIR para confirmar
                  <input
                    autoComplete="off"
                    value={word}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") e.preventDefault();
                    }}
                    onChange={(e) => confirm(e.target.value)}
                  />
                </label>
                <button
                  className="button"
                  type="button"
                  disabled={pending || word !== "EXCLUIR" || info.owned.some((g) => !owners[g.id])}
                  onClick={() => change("/delete", { confirmation: word, owners })}
                >
                  Excluir minha conta definitivamente
                </button>
              </>
            )}
            <button
              type="button"
              className="button"
              disabled={pending}
              onClick={() => {
                show(false);
                confirm("");
                assign({});
              }}
            >
              Cancelar
            </button>
          </div>
        )}
      </div>
      {error && <p role="alert">{error}</p>}
    </div>
  );
}
