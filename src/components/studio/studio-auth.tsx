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
import { LogOut, UserRound, ShieldCheck } from "lucide-react";
import { API_URL } from "@/lib/studio-client";

type Account = {
  canClaim?: boolean;
  user: { id: string; name: string } | null;
  options: {
    google: boolean;
    github: boolean;
    development: boolean;
    voice?: boolean;
    socketVoice?: boolean;
    directVoice?: boolean;
    execution?: boolean;
  };
  quota?: { used: number; limit: number; remaining: number; resetsAt: string };
};
const Context = createContext<{
  account: Account | null;
  guest: boolean;
  requireLogin: () => void;
  refresh: () => Promise<void>;
  error: string;
}>({ account: null, guest: false, requireLogin: () => {}, refresh: async () => {}, error: "" });
export function StudioAuthProvider({ children }: { children: ReactNode }) {
  const [account, setAccount] = useState<Account | null>(null),
    [error, setError] = useState("");
  const inFlight = useRef(false);
  const started = useRef(0);
  const ready = useRef(false);
  const refresh = useCallback(async () => {
    if (inFlight.current) return;
    inFlight.current = true;
    if (!started.current) started.current = Date.now();
    try {
      const response = await fetch(`${API_URL}/auth/me`, {
        credentials: "include",
        cache: "no-store",
        signal: AbortSignal.timeout(12000),
      });
      if (!response.ok) throw new Error("Não foi possível consultar sua conta.");
      const data = await response.json();
      if (!data?.options) throw new Error();
      setAccount(data);
      ready.current = true;
      started.current = 0;
      setError("");
    } catch {
      if (ready.current || Date.now() - started.current >= 90000 || !navigator.onLine)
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
    if (account && !error) return;
    const retry = setInterval(
      () => {
        if (!document.hidden) void refresh();
      },
      account || error ? 10000 : 4000,
    );
    const online = () => void refresh();
    window.addEventListener("online", online);
    return () => {
      clearInterval(retry);
      window.removeEventListener("online", online);
    };
  }, [account, error, refresh]);
  const [prompt, setPrompt] = useState(false);
  const guest = !!account?.user?.id.startsWith("guest:");
  const requireLogin = useCallback(() => setPrompt(true), []);
  useEffect(() => {
    if (!guest) {
      setPrompt(false);
      return;
    }
    const timer = setInterval(() => void refresh(), 60000);
    return () => clearInterval(timer);
  }, [guest, refresh]);
  return (
    <Context.Provider value={{ account, refresh, error, guest, requireLogin }}>
      {children}
      {guest && prompt && (
        <Modal title="Entre para continuar" onClose={() => setPrompt(false)}>
          <div className="form-stack">
            <p className="muted">
              Como visitante, você pode conversar e colaborar no Studio da Zuno Central. Entre na
              sua conta para usar este recurso.
            </p>
            {!account?.options.google &&
              !account?.options.github &&
              !account?.options.development && (
                <small>O login com conta ainda não foi habilitado nesta prévia.</small>
              )}
            {account?.options.google && (
              <a className="button primary" href={API_URL + "/auth/google?returnTo=%2F"}>
                <GoogleIcon />
                Continuar com Google
              </a>
            )}
            {account?.options.github && (
              <a className="button" href={API_URL + "/auth/github?returnTo=%2F"}>
                <GitHubIcon />
                Continuar com GitHub
              </a>
            )}
            {account?.options.development && !account.options.github && !account.options.google && (
              <button
                className="button primary"
                onClick={async () => {
                  const r = await fetch(API_URL + "/auth/development", {
                    method: "POST",
                    credentials: "include",
                  });
                  if (r.ok) window.location.replace("/");
                }}
              >
                Entrar no ambiente local
              </button>
            )}
            <button className="button" onClick={() => setPrompt(false)}>
              Continuar como visitante
            </button>
          </div>
        </Modal>
      )}
    </Context.Provider>
  );
}
export const useStudioAuth = () => useContext(Context);
function Session({ children }: { children: ReactNode }) {
  return children;
}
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
  const [details, setDetails] = useState(false);
  const [deleted, setDeleted] = useState(false);
  useEffect(() => setDeleted(new URLSearchParams(location.search).get("deleted") === "1"), []);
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
  const loading = !account;
  const [waiting, setWaiting] = useState(false);
  useEffect(() => {
    if (!loading) return;
    const timer = setTimeout(() => setWaiting(true), 700);
    return () => clearTimeout(timer);
  }, [loading]);
  if (account?.user) return <Session key={account.user.id}>{children}</Session>;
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
        {loading && waiting && !error ? (
          <div className="wake-zuno" role="status">
            <span aria-hidden="true">
              <img src="/zuno-mascot.png" width="46" height="46" alt="" />✦
            </span>
            <div>
              Preparando seu universo…
              <small>O servidor está acordando. A entrada será liberada automaticamente.</small>
            </div>
          </div>
        ) : (
          <p>{login ? "Seu espaço para criar em conjunto." : "Entre para continuar no Studio."}</p>
        )}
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
          {loading ? (
            <button type="button" disabled>
              <UserRound size={20} />
              Entrar como visitante
            </button>
          ) : (
            <a href="/visitante">
              <UserRound size={20} />
              Entrar como visitante
            </a>
          )}
        </div>
        {deleted && <p role="status">Conta do Zuno excluída.</p>}
        <div className="trust-note">
          <small>O Zuno não recebe sua senha. Usamos seu nome e identificador para entrar.</small>
          <button type="button" onClick={() => setDetails(true)}>
            <ShieldCheck size={16} />
            Quais permissões são usadas?
          </button>
          <nav aria-label="Informações do Zuno">
            <a href="/sobre">Sobre</a>
            <a href="/privacidade">Privacidade</a>
            <a href="/termos">Termos</a>
            <a href="/seguranca">Segurança</a>
          </nav>
        </div>
        {details && (
          <Modal title="Permissões de login" onClose={() => setDetails(false)}>
            <div className="form-stack trust-details">
              <strong>Google</strong>
              <p>
                O Google confirma sua identidade e pode retornar dados básicos de perfil. Usamos seu
                nome e um identificador. Não pedimos acesso ao Gmail, Drive ou seus contatos.
              </p>
              <strong>GitHub</strong>
              <p>
                Usamos seu nome de usuário e identificador público. Recusamos permissões adicionais,
                como acesso a repositórios privados ou escrita.
              </p>
              <p>
                Digite sua senha apenas em accounts.google.com ou github.com. Você também pode
                entrar como visitante. A Central é pública.
              </p>
              <a href="/seguranca">Ver detalhes e como revogar o acesso</a>
              <button type="button" className="button primary" onClick={() => setDetails(false)}>
                Entendi
              </button>
            </div>
          </Modal>
        )}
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
            <small>Beta aberta para visitantes. O login com conta será liberado em breve.</small>
          )}
        {loading && !waiting && (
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
