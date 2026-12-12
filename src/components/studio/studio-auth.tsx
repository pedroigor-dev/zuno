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
import { Modal } from "../modal";
import { Code2, LogOut, ShieldCheck, PencilRuler } from "lucide-react";
import { API_URL } from "@/lib/studio-client";

type Account = {
  user: { id: string; name: string } | null;
  options: { google: boolean; github: boolean; development: boolean };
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
    const restore = (event: PageTransitionEvent) => {
      if (event.persisted) void refresh();
    };
    window.addEventListener("pageshow", restore);
    return () => {
      window.removeEventListener("focus", focus);
      window.removeEventListener("pageshow", restore);
    };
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
export function StudioAuthGate({
  children,
  login = false,
}: {
  children: ReactNode;
  login?: boolean;
}) {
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
  function signIn(provider: "github" | "google") {
    const { pathname, search, hash } = window.location;
    const destination = pathname === "/login" ? "/" : pathname + search + hash;
    window.location.assign(
      `${API_URL}/auth/${provider}?returnTo=${encodeURIComponent(destination)}`,
    );
  }
  return (
    <section className={login ? "studio-auth-gate login-gate" : "studio-auth-gate"}>
      <div className="auth-emblem">
        <ShieldCheck size={30} />
      </div>
      <span className="studio-eyebrow">{login ? "ZUNO" : "SUA BANCADA, SUA CONTA"}</span>
      <h1>
        {error
          ? "Vamos reconectar sua bancada."
          : login
            ? "Entrar no Zuno"
            : "Entre para construir junto."}
      </h1>
      <p>
        {login
          ? "Entre para acessar suas comunidades, conversas e salas do Studio."
          : "Seu quadro, código e tarefas na mesma sala. Entre para continuar."}
      </p>
      <div className="entry-options">
        {account?.options.google && (
          <button type="button" className="auth-google" onClick={() => signIn("google")}>
            Continuar com Google
          </button>
        )}
        {account?.options.github && (
          <button type="button" className="auth-github" onClick={() => signIn("github")}>
            <Code2 size={18} />
            Continuar com GitHub
          </button>
        )}
        <a href="/visitante">
          <PencilRuler size={18} />
          Entrar como visitante
        </a>
      </div>
      <small>
        Como visitante, você pode desenhar e editar código nesta aba. Entre com uma conta para
        colaborar ou executar código.
      </small>
      {account?.options.development && (
        <>
          <button className="studio-primary" disabled={busy} onClick={localLogin}>
            {busy ? "Entrando…" : "Entrar no ambiente local"}
          </button>
          <small>Sessão de desenvolvimento disponível apenas no ambiente local.</small>
        </>
      )}
      {account &&
        !account.options.google &&
        !account.options.github &&
        !account.options.development && (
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
export function LogoutButton({
  compact = false,
  dirty = false,
}: {
  compact?: boolean;
  dirty?: boolean;
}) {
  const { account, refresh } = useStudioAuth();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  if (!account?.user) return null;
  async function logout() {
    if (busy || dirty) return;
    setBusy(true);
    setError("");
    try {
      const response = await fetch(`${API_URL}/auth/logout`, {
        method: "POST",
        credentials: "include",
        signal: AbortSignal.timeout(8000),
      });
      if (!response.ok) throw new Error();
      window.location.replace("/login");
      void refresh();
    } catch {
      setError("Não foi possível confirmar a saída. Verifique sua conexão e tente novamente.");
      setBusy(false);
    }
  }
  const close = () => {
    if (!busy) setOpen(false);
  };
  return (
    <>
      <button
        type="button"
        className={compact ? undefined : "logout-action"}
        aria-label="Sair do Zuno"
        title="Sair do Zuno"
        onClick={() => {
          setError("");
          setOpen(true);
        }}
      >
        <LogOut size={compact ? 16 : 18} />
        {!compact && "Sair do Zuno"}
      </button>
      {open && (
        <Modal title="Sair do Zuno?" onClose={close}>
          <p className="muted">
            {dirty
              ? "Salve ou redefina as alterações nas configurações antes de sair."
              : "Sua sessão neste navegador será encerrada. Se estiver em uma chamada, você será desconectado."}
          </p>
          {error && (
            <p role="alert" className="form-error">
              {error}
            </p>
          )}
          <div className="community-actions-row logout-actions">
            <button type="button" className="button subtle" disabled={busy} onClick={close}>
              {dirty ? "Voltar às configurações" : "Cancelar"}
            </button>
            {!dirty && (
              <button
                type="button"
                className="button logout-confirm"
                disabled={busy}
                onClick={logout}
              >
                {busy ? "Saindo…" : "Sair"}
              </button>
            )}
          </div>
        </Modal>
      )}
    </>
  );
}
export function StudioAccount() {
  const { account } = useStudioAuth();
  if (!account?.user) return null;
  return (
    <div className="studio-account">
      <span title={account.user.name}>{account.user.name}</span>
      <LogoutButton compact />
    </div>
  );
}
