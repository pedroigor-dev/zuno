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
import { PrismBackground } from "../prism-background";
import { ZGlyph } from "../brand-mark";
import { GoogleIcon, GitHubIcon } from "../provider-icons";
import { LogOut, UserRound } from "lucide-react";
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
  const [showLocal, setShowLocal] = useState(false);
  useEffect(() => setShowLocal(new URLSearchParams(window.location.search).get("dev") === "1"), []);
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
  const loading = !account && !error;
  function signIn(provider: "github" | "google") {
    const { pathname, search, hash } = window.location;
    const destination = pathname === "/login" ? "/" : pathname + search + hash;
    window.location.assign(
      `${API_URL}/auth/${provider}?returnTo=${encodeURIComponent(destination)}`,
    );
  }
  return (
    <section
      className={login ? "prism-login" : "prism-login embedded-login"}
      aria-label="Entrar no Zuno"
    >
      <PrismBackground />
      <div className="entry-glass">
        <ZGlyph size={64} haze={false} />
        <h1>Entrar no Zuno</h1>
        <p>{login ? "Seu espaço para criar em conjunto." : "Entre para continuar no Studio."}</p>
        <div className="entry-options">
          {(loading || account?.options.google) && (
            <button
              type="button"
              disabled={loading}
              className="auth-google"
              onClick={() => signIn("google")}
            >
              <GoogleIcon />
              Continuar com Google
            </button>
          )}
          {(loading || account?.options.github) && (
            <button
              type="button"
              disabled={loading}
              className="auth-github"
              onClick={() => signIn("github")}
            >
              <GitHubIcon />
              Continuar com GitHub
            </button>
          )}
          {(loading || account?.options.github || account?.options.google) && (
            <span className="entry-divider">ou</span>
          )}
          <a href="/visitante">
            <UserRound size={20} />
            Entrar como visitante
          </a>
        </div>
        <small>Converse, desenhe e escreva código sem criar uma conta.</small>
        {account?.options.development &&
          (showLocal || (!account.options.google && !account.options.github)) && (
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
        {loading && (
          <p className="sr-only" role="status">
            Conectando…
          </p>
        )}
        {(error || failure) && (
          <p role="alert">
            {failure || error} <button onClick={refresh}>Tentar novamente</button>
          </p>
        )}
      </div>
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
