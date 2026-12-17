"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import {
  ChevronDown,
  Hash,
  Plus,
  Search,
  Settings,
  Users,
  Wifi,
  WifiOff,
  UserPlus,
} from "lucide-react";
import { useStudioAuth } from "./studio/studio-auth";
import { ServerBanner } from "./welcome-banner";
import type { Community } from "@/lib/model";
import type { Theme } from "@/lib/z-art";

export function ChannelCategory({
  title,
  children,
  onAdd,
}: {
  title: string;
  children: ReactNode;
  onAdd?: () => void;
}) {
  const [open, setOpen] = useState(true);
  const id = useId();
  return (
    <section className="channel-category">
      <div className="channel-group-heading">
        <button
          className="category-toggle"
          aria-expanded={open}
          aria-controls={id}
          onClick={() => setOpen(!open)}
        >
          <ChevronDown size={13} /> {title}
        </button>
        {onAdd && (
          <button
            className="icon-button small-icon"
            aria-label="Criar canal"
            title="Criar canal"
            onClick={onAdd}
          >
            <Plus size={15} />
          </button>
        )}
      </div>
      <div id={id} className="channel-list" hidden={!open}>
        {children}
      </div>
    </section>
  );
}

export function CommunityHeader({
  community,
  theme,
  reduced,
  onAction,
  onInvite,
}: {
  community: Community;
  theme: Theme;
  reduced: boolean;
  onInvite?: () => void;
  onAction: (action: "channel" | "search" | "members" | "settings" | "community-settings") => void;
}) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    setOpen(false);
  }, [community.id]);
  useEffect(() => {
    if (!open) return;
    const close = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    const escape = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        root.current?.querySelector<HTMLButtonElement>(".server-banner")?.focus();
      }
    };
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("keydown", escape);
    };
  }, [open]);
  function choose(action: Parameters<typeof onAction>[0]) {
    setOpen(false);
    onAction(action);
  }
  return (
    <div className="community-header" ref={root}>
      <ServerBanner
        community={community}
        theme={theme}
        reduced={reduced}
        expanded={open}
        onOpen={() => setOpen(!open)}
      />
      {onInvite && (
        <button
          type="button"
          className="banner-invite"
          title="Convidar para comunidade"
          aria-label="Convidar para comunidade"
          onClick={() => {
            setOpen(false);
            onInvite();
          }}
        >
          <UserPlus size={18} />
        </button>
      )}
      {open && (
        <div className="community-actions" role="group" aria-label="Ações da comunidade">
          {onInvite && (
            <button
              className="menu-invite"
              onClick={() => {
                setOpen(false);
                onInvite();
              }}
            >
              <UserPlus size={17} />
              Convidar pessoas
            </button>
          )}
          {community.shared && (
            <button onClick={() => choose("community-settings")}>
              <Settings size={17} />
              Configurações da comunidade
            </button>
          )}
          {(!community.shared || community.permissions?.includes("manageChannels")) && (
            <button onClick={() => choose("channel")}>
              <Hash size={17} /> Criar canal <Plus size={14} />
            </button>
          )}
          <button onClick={() => choose("search")}>
            <Search size={17} /> Buscar na comunidade <kbd>Ctrl K</kbd>
          </button>
          <button onClick={() => choose("members")}>
            <Users size={17} /> Ver membros
          </button>

          <hr />
          <button onClick={() => choose("settings")}>
            <Settings size={17} /> Configurações do usuário
          </button>
        </div>
      )}
    </div>
  );
}

export function StudioConnection({ onOpen }: { onOpen: () => void }) {
  const { account, error, refresh, guest } = useStudioAuth();
  const label = error
    ? "Studio indisponível"
    : !account
      ? "Conectando ao Studio…"
      : account.user
        ? guest
          ? "Sessão de visitante"
          : "Conta conectada"
        : "Studio disponível";
  return (
    <div className={`studio-connection ${error ? "unavailable" : account ? "available" : ""}`}>
      {error ? <WifiOff size={16} /> : <Wifi size={16} />}
      <button
        onClick={error ? refresh : onOpen}
        title={error ? "Verificar conexão novamente" : "Abrir o Studio"}
      >
        <strong>{label}</strong>
        <small>
          {error
            ? "Clique para tentar novamente"
            : account?.user
              ? guest
                ? "Acesso por 24 horas"
                : account.user.name
              : "Quadro, código e voz"}
        </small>
      </button>
    </div>
  );
}
