"use client";
import {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
  useRef,
  type ReactNode,
} from "react";
import { Code2, LogOut, ShieldCheck } from "lucide-react";
import { API_URL } from "@/lib/studio-client";

type Account = {
  user: { id: string; name: string } | null;
  options: { github: boolean; development: boolean };
  quota?: { used: number; limit: number; remaining: number; resetsAt: string };
};
const Context = createContext<{
  account: Account | null;
  refresh: () => Promise<void>;
  error: string;
}>({ account: null, refresh: async () => {}, error: "" });
export function StudioAuthProvider({ children }: { children: ReactNode }) {
  const [account, setAccount] = useState<Account | null>(null),
    [error, setError] = useState("");
  const inFlight = useRef(false);
  const refresh = useCallback(async () => {
    if (inFlight.current) return;
    inFlight.current = true;
    try {
      const response = await fetch(`${API_URL}/auth/me`, {
        credentials: "include",
        cache: "no-store",
        signal: AbortSignal.timeout(8000),
      });
      if (!response.ok) throw new Error("Não foi possível consultar sua conta.");
      setAccount(await response.json());
      setError("");
    } catch {
      setError("O Studio está indisponível no momento. Tentaremos reconectar automaticamente.");
    } finally {
      inFlight.current = false;
    }
  }, []);
  useEffect(() => {
    void refresh();
    const focus = () => void refresh();
    window.addEventListener("focus", focus);
    return () => window.removeEventListener("focus", focus);
  }, [refresh]);
  useEffect(() => {
    if (!error) return;
    const retry = setInterval(() => {
      if (!document.hidden) void refresh();
    }, 10000);
    const online = () => void refresh();
    window.addEventListener("online", online);
    return () => {
      clearInterval(retry);
      window.removeEventListener("online", online);
    };
  }, [error, refresh]);
  return <Context.Provider value={{ account, refresh, error }}>{children}</Context.Provider>;
}
export const useStudioAuth = () => useContext(Context);
export function StudioAuthGate({ children }: { children: ReactNode }) {
  const { account, refresh, error } = useStudioAuth();
  const [busy, setBusy] = useState(false),
    [failure, setFailure] = useState("");
  async function localLogin() {
    setBusy(true);
    setFailure("");
    try {
      const response = await fetch(`${API_URL}/auth/development`, {
        method: "POST",
        credentials: "include",
      });
      if (!response.ok) throw new Error("Não foi possível iniciar a sessão local.");
      await refresh();
    } catch (e) {
      setFailure(e instanceof Error ? e.message : "Tente novamente.");
    } finally {
      setBusy(false);
    }
  }
  if (account?.user) return children;
  return (
    <section className="studio-auth-gate">
      <div className="auth-emblem">
        <ShieldCheck size={30} />
      </div>
      <span className="studio-eyebrow">SUA BANCADA, SUA CONTA</span>
      <h1>{error ? "Vamos reconectar sua bancada." : "Entre para construir junto."}</h1>
      <p>
        Seu quadro, código e tarefas na mesma sala. Use sua conta GitHub para entrar e executar seus
        experimentos.
      </p>
      {account?.options.github && (
        <button
          className="studio-primary"
          onClick={() => {
            const returnTo =
              window.location.pathname === "/"
                ? "/?studio=open" + window.location.hash
                : window.location.pathname + window.location.hash;
            window.location.assign(
              `${API_URL}/auth/github?returnTo=${encodeURIComponent(returnTo)}`,
            );
          }}
        >
          <Code2 size={18} /> Entrar com GitHub
        </button>
      )}
      {account?.options.development && (
        <>
          <button className="studio-primary" disabled={busy} onClick={localLogin}>
            {busy ? "Entrando…" : "Entrar no ambiente local"}
          </button>
          <small>Sessão de desenvolvimento. No Zuno público, o acesso será pelo GitHub.</small>
        </>
      )}
      {account && !account.options.github && !account.options.development && (
        <p>O login ainda está sendo configurado. Volte em breve.</p>
      )}
      {!account && !error && <p role="status">Conectando…</p>}
      {(error || failure) && (
        <p role="alert">
          {failure || error} <button onClick={refresh}>Tentar novamente</button>
        </p>
      )}
    </section>
  );
}
export function StudioAccount() {
  const { account, refresh } = useStudioAuth();
  const [error, setError] = useState("");
  if (!account?.user) return null;
  return (
    <div className="studio-account">
      <span title={account.user.name}>{account.user.name}</span>
      <button
        aria-label="Sair da conta"
        title="Sair da conta"
        onClick={async () => {
          try {
            const r = await fetch(`${API_URL}/auth/logout`, {
              method: "POST",
              credentials: "include",
            });
            if (!r.ok) throw new Error();
            await refresh();
          } catch {
            setError("Não foi possível sair. Tente novamente.");
          }
        }}
      >
        <LogOut size={16} />
      </button>
      {error && <small role="alert">{error}</small>}
    </div>
  );
}
