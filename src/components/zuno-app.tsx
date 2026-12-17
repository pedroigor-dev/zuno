"use client";
import { SidebarVoiceControls } from "./voice-controls";
import { VoiceChannelMembers } from "./studio/voice-channel-members";
import { useCommunities } from "@/hooks/use-communities";
import { CommunitySettings } from "./community-settings";
import { CommunityImage, communityMediaUrl } from "./community-media";
import dynamic from "next/dynamic";
import type { CommunityAsset } from "@/lib/model";
import { communityRequest, uploadCommunityMedia } from "@/lib/community-client";

import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import {
  ArrowUpRight,
  PencilRuler,
  Bell,
  Check,
  CheckCheck,
  ChevronRight,
  Compass,
  Hash,
  HeadphoneOff,
  Headphones,
  Menu,
  MessageCircle,
  Mic,
  Palette,
  Plus,
  Reply,
  Search,
  Send,
  Settings,
  ShieldCheck,
  Smile,
  Sparkles,
  Users,
  Volume2,
  X,
} from "lucide-react";
import { PreferencesPanel } from "./preferences-panel";
import { useExperience } from "./experience-provider";
import { playSound } from "@/lib/sounds";
import { EmbeddedStudio } from "./studio/embedded-studio";
import { AmbientBackground } from "./ambient-background";
import { Brand, ZGlyph } from "./brand-mark";
import { Splash } from "./splash";
import { Avatar } from "./avatar";
import { ParticipantAvatar } from "./participant-avatar";
import { Mascot } from "./mascot";
import { useStudioAuth } from "./studio/studio-auth";
import { requestStudioTour } from "./studio/studio-tour";
import { Modal } from "./modal";
import { MessageItem } from "./message-item";
import { ChannelStart } from "./welcome-banner";
import { ChannelCategory, CommunityHeader, StudioConnection } from "./community-navigation";
import { useWorkspace } from "@/hooks/use-workspace";
import {
  personalWorkspace,
  normalizeChannel,
  toggleReaction,
  type Community,
  type Message,
  type Preferences,
} from "@/lib/model";

type Dialog =
  | "claim"
  | "community-settings"
  | "space"
  | "channel"
  | "settings"
  | "search"
  | "notifications"
  | "members"
  | "about"
  | "join"
  | "invite"
  | null;
const CommunityEmojiPicker = dynamic(() => import("./community-emoji-picker"), {
  ssr: false,
  loading: () => <p>Carregando emojis…</p>,
});

export function ZunoApp() {
  const { workspace: localWorkspace, update, ready, storageError } = useWorkspace();
  const { reducedMotion } = useExperience();
  const { account, refresh: refreshAccount, guest, requireLogin } = useStudioAuth();
  const [communityId, setCommunityId] = useState(guest ? "central" : "personal");
  const [channelId, setChannelId] = useState(guest ? "central-geral" : "personal-notes");
  const shared = useCommunities(channelId);
  const workspace = {
    ...localWorkspace,
    communities: [...shared.communities, ...(guest ? [] : localWorkspace.communities)],
    joined: [...shared.communities.map((c) => c.id), ...localWorkspace.joined],
    messages: { ...(guest ? {} : localWorkspace.messages), ...shared.messages },
  };
  const [busy, setBusy] = useState(false);
  const inviteAttempt = useRef(0);
  const [inviteValue, setInviteValue] = useState("");
  const [view, setView] = useState<"chat" | "explore" | "studio">("chat");
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("studio") === "open") setView("studio");
  }, []);
  useEffect(() => {
    const open = () => setView("studio");
    window.addEventListener("zuno:studio-tour", open);
    return () => window.removeEventListener("zuno:studio-tour", open);
  }, []);
  const [dialog, setDialog] = useState<Dialog>(null);
  const [mobileNav, setMobileNav] = useState(false);
  const [toast, setToast] = useState("");
  const [unread, setUnread] = useState(false);
  const [messageText, setMessageText] = useState("");
  const [attachment, setAttachment] = useState<string>();
  const [sharedAttachment, setSharedAttachment] = useState<CommunityAsset>();
  const attachmentScope = useRef("");
  const [reply, setReply] = useState<string>();
  const [editing, setEditing] = useState<string>();
  const [emojiOpen, setEmojiOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("Todos");
  const [newName, setNewName] = useState("");
  const [newDescription, setNewDescription] = useState("");
  const [formError, setFormError] = useState("");
  const [draftPreferences, setDraftPreferences] = useState<Preferences>(workspace.preferences);
  const [preferencesPending, setPreferencesPending] = useState(false);
  const [highlight, setHighlight] = useState<string>();
  const [live, setLive] = useState(guest);
  const [membersOpen, setMembersOpen] = useState(true);
  const [voiceChannel, setVoiceChannel] = useState<"lounge" | "focus">("lounge");
  const [voiceJoinRequest, setVoiceJoinRequest] = useState<number>();
  const voiceRequestCounter = useRef(0);
  useEffect(() => {
    if (view !== "studio") setVoiceJoinRequest(undefined);
  }, [view]);
  function openVoice(channel: "lounge" | "focus") {
    if (account?.options.voice === false) {
      setToast("Voz indisponível nesta prévia.");
      return;
    }
    setVoiceChannel(channel);
    setVoiceJoinRequest(++voiceRequestCounter.current);
    setView("studio");
    setMobileNav(false);
  }
  const reveal = useCallback(() => setLive(true), []);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const scrollToNewest = useRef(false);
  const community =
    workspace.communities.find((c) => c.id === communityId) ??
    workspace.communities[0] ??
    personalWorkspace;
  attachmentScope.current = community.id + ":" + channelId;
  const channel = community.channels.find((c) => c.id === channelId) ??
    community.channels[0] ?? {
      id: "",
      name: "Sem canais disponíveis",
      description: "Peça a um administrador um cargo com acesso aos canais.",
    };
  useEffect(() => {
    if (guest && community.id !== "central") return;
    if (channel.id !== channelId) setChannelId(channel.id);
  }, [channel.id, channelId]);
  useEffect(() => {
    if (guest && community.id !== "central") return;
    if (community.id !== communityId) {
      setCommunityId(community.id);
      setView("chat");
      setDialog((current) => (current === "settings" ? current : null));
      setReply(undefined);
      setEditing(undefined);
      setMessageText("");
      setAttachment(undefined);
      setSharedAttachment(undefined);
    }
  }, [community.id, communityId]);
  useEffect(() => {
    if (!live) return;
    const token = new URLSearchParams(window.location.hash.slice(1)).get("community-invite");
    if (token) {
      if (guest) {
        requireLogin();
        return;
      }
      setInviteValue(token);
      setDialog("join");
    }
  }, [live, guest, requireLogin]);
  const messages = workspace.messages[channel.id] ?? [];

  const accountId = account?.user?.id;
  const [localStatus, setLocalStatus] = useState({ id: "", text: "" });
  useEffect(() => {
    if (!accountId) return;
    let text = "";
    try {
      text = localStorage.getItem("zuno.status." + accountId) ?? "";
    } catch {}
    setLocalStatus({ id: accountId, text });
  }, [accountId]);
  const activePreferences = {
    ...workspace.preferences,
    name: account?.user?.name || workspace.preferences.name || "Visitante",
    status: accountId
      ? localStatus.id === accountId
        ? localStatus.text
        : ""
      : workspace.preferences.status,
  };
  const preferences = dialog === "settings" ? draftPreferences : activePreferences;
  const previousAccount = useRef(accountId);
  useEffect(() => {
    if (previousAccount.current !== accountId) {
      previousAccount.current = accountId;
      setDialog((current) =>
        current === "settings" || current === "community-settings" ? null : current,
      );
    }
  }, [accountId]);

  useEffect(() => {
    // Drawing emits many pointer events. Keep the decorative spotlight out of that path.
    if (view === "studio" || reducedMotion || preferences.effects === "minimal") return;
    let frame = 0;
    let pending: PointerEvent | undefined;
    const paint = () => {
      frame = 0;
      const event = pending;
      if (!event) return;
      const target = (event.target as Element | null)?.closest?.<HTMLElement>(
        ".glass, .discover-card",
      );
      if (!target) return;
      const box = target.getBoundingClientRect();
      target.style.setProperty("--mx", `${event.clientX - box.left}px`);
      target.style.setProperty("--my", `${event.clientY - box.top}px`);
    };
    const spot = (event: PointerEvent) => {
      pending = event;
      if (!frame) frame = requestAnimationFrame(paint);
    };
    window.addEventListener("pointermove", spot, { passive: true });
    return () => {
      window.removeEventListener("pointermove", spot);
      cancelAnimationFrame(frame);
    };
  }, [view, reducedMotion, preferences.effects]);
  useEffect(() => {
    if (!toast) return;
    const id = setTimeout(() => setToast(""), 4000);
    return () => clearTimeout(id);
  }, [toast]);
  useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      if (document.querySelector("dialog[open], .driver-popover")) return;
      if ((event.ctrlKey || event.metaKey) && event.key === ",") {
        event.preventDefault();
        setDraftPreferences(preferences);
        setFormError("");
        setDialog("settings");
        return;
      }
      if ((event.target as Element)?.closest?.(".cm-editor, .excalidraw")) return;
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setQuery("");
        setDialog("search");
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [workspace.preferences, preferences.name, preferences.status]);
  useEffect(() => {
    const area = scrollRef.current;
    if (area && scrollToNewest.current) {
      area.scrollTo({
        top: area.scrollHeight,
        behavior: reducedMotion ? "instant" : "smooth",
      });
      scrollToNewest.current = false;
    }
  }, [messages.length, reducedMotion]);
  useEffect(() => {
    scrollRef.current?.scrollTo({ top: 0 });
  }, [channel.id]);
  useEffect(() => {
    if (!highlight) return;
    document.getElementById(highlight)?.scrollIntoView({ behavior: "smooth", block: "center" });
    const id = setTimeout(() => setHighlight(undefined), 2500);
    return () => clearTimeout(id);
  }, [highlight]);

  function openDialog(next: Dialog) {
    if (!guest && community.id === "central" && next === "community-settings") {
      setToast("A Zuno Central é um espaço público compartilhado.");
      return;
    }
    if (
      guest &&
      next &&
      ["community-settings", "space", "channel", "join", "invite"].includes(next)
    )
      return requireLogin();
    setNewName("");
    setNewDescription("");
    setFormError("");
    if (next === "settings") setDraftPreferences(preferences);
    if (next === "search") setQuery("");
    if (next === "notifications") setUnread(false);
    setDialog(next);
  }

  function selectCommunity(item: Community) {
    setCommunityId(item.id);
    setChannelId(item.channels[0]?.id || "");
    setView("chat");
    setMobileNav(false);
    setReply(undefined);
    setEditing(undefined);
    setMessageText("");
    setAttachment(undefined);
    setSharedAttachment(undefined);
  }

  function selectChannel(id: string) {
    setChannelId(id);
    setView("chat");
    setMobileNav(false);
    setReply(undefined);
    setEditing(undefined);
    setMessageText("");
    setAttachment(undefined);
    setSharedAttachment(undefined);
  }

  async function submitMessage(event?: FormEvent) {
    event?.preventDefault();
    const content = messageText.trim();
    if ((!content && !attachment && !sharedAttachment) || !ready || busy || !channel.id) return;
    if (community.shared) {
      if (!content && !sharedAttachment) return;
      setBusy(true);
      try {
        const path = `/channels/${channel.id}/messages`;
        await shared.act(
          editing ? `${path}/${editing}` : path,
          editing ? "PATCH" : "POST",
          editing
            ? { content }
            : {
                id: crypto.randomUUID(),
                content,
                reply: reply || "",
                attachmentId: sharedAttachment?.id,
              },
        );
        scrollToNewest.current = true;
      } catch (e) {
        setToast((e as Error).message);
        return;
      } finally {
        setBusy(false);
      }
    } else if (editing) {
      update((state) => ({
        ...state,
        messages: {
          ...state.messages,
          [channel.id]: (state.messages[channel.id] ?? []).map((m) =>
            m.id === editing && m.own ? { ...m, content } : m,
          ),
        },
      }));
    } else {
      scrollToNewest.current = true;
      const message: Message = {
        id: crypto.randomUUID(),
        author: preferences.name,
        avatar: 4,
        own: true,
        content,
        image: attachment,
        reply,
        time: new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }),
        reactions: {},
      };
      update((state) => ({
        ...state,
        messages: {
          ...state.messages,
          [channel.id]: [...(state.messages[channel.id] ?? []), message],
        },
      }));
    }
    playSound("message");
    setMessageText("");
    setAttachment(undefined);
    setSharedAttachment(undefined);
    setReply(undefined);
    setEditing(undefined);
    setEmojiOpen(false);
    inputRef.current?.focus();
  }

  function reactTo(id: string, emoji: string) {
    if (community.shared) {
      void shared
        .act(`/channels/${channel.id}/messages/${id}/reactions`, "POST", { emoji })
        .catch((e) => setToast(e.message));
      return;
    }
    update((state) => ({
      ...state,
      messages: {
        ...state.messages,
        [channel.id]: toggleReaction(state.messages[channel.id] ?? [], id, emoji),
      },
    }));
  }

  async function createItem(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    if (dialog === "space" || community.shared) {
      if (!account?.user) {
        setFormError("Entre na sua conta pelo Studio para criar uma comunidade compartilhada.");
        return;
      }
      setBusy(true);
      setFormError("");
      try {
        const result = await shared.act(
          dialog === "space" ? "" : `/${community.id}/channels`,
          "POST",
          {
            name: dialog === "space" ? newName.trim() : normalizeChannel(newName),
            description: newDescription.trim(),
          },
        );
        if (dialog === "space") setCommunityId(result.id);
        else setChannelId(result.id);
        setView("chat");
        setDialog(null);
        playSound("room");
        setToast(
          dialog === "space"
            ? "Comunidade criada. Convide seus amigos para participar."
            : "Canal compartilhado criado.",
        );
      } catch (e) {
        setFormError((e as Error).message);
      } finally {
        setBusy(false);
      }
      return;
    }
    {
      const name = normalizeChannel(newName);
      if (!name) {
        setFormError("Use letras ou números no nome do canal.");
        return;
      }
      if (community.channels.some((c) => c.name === name)) {
        setFormError("Já existe um canal com esse nome neste espaço.");
        return;
      }
      const id = crypto.randomUUID();
      update((state) => ({
        ...state,
        joined: state.joined.includes(community.id)
          ? state.joined
          : [...state.joined, community.id],
        communities: (state.communities.some((c) => c.id === community.id)
          ? state.communities
          : [...state.communities, community]
        ).map((c) =>
          c.id === community.id
            ? {
                ...c,
                channels: [
                  ...c.channels,
                  {
                    id,
                    name,
                    description: newDescription.trim() || "Uma nova conversa começa aqui.",
                  },
                ],
              }
            : c,
        ),
      }));
      selectChannel(id);
      setToast("Canal criado. Pode começar a conversa!");
    }
    playSound("room");
    setDialog(null);
  }

  async function attachImage(file?: File) {
    if (community.shared) {
      if (!file || busy) return;
      const scope = community.id + ":" + channelId;
      setBusy(true);
      try {
        const asset = await uploadCommunityMedia(community.id, "attachment", file);
        if (attachmentScope.current === scope) {
          setSharedAttachment(asset);
          setAttachment(communityMediaUrl(asset));
        }
      } catch (e) {
        setToast((e as Error).message);
      } finally {
        setBusy(false);
      }
      return;
    }
    if (!file) return;
    if (!["image/png", "image/jpeg", "image/webp", "image/gif"].includes(file.type)) {
      setToast("Escolha uma imagem PNG, JPG, WebP ou GIF.");
      return;
    }
    if (file.size > 750_000) {
      setToast("Neste protótipo, use imagens de até 750 KB.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setAttachment(String(reader.result));
      inputRef.current?.focus();
    };
    reader.onerror = () => setToast("Não foi possível ler a imagem. Tente novamente.");
    reader.readAsDataURL(file);
  }

  async function copyMessage(content: string) {
    try {
      await navigator.clipboard.writeText(content);
      setToast("Mensagem copiada.");
      playSound("success");
    } catch {
      setToast("Não foi possível acessar a área de transferência.");
    }
  }

  if (guest && community.id !== "central")
    return (
      <div role="status" className="studio-loading">
        {shared.error || "Abrindo a Zuno Central…"}
      </div>
    );
  return (
    <MotionConfig reducedMotion={reducedMotion ? "always" : "user"}>
      <div
        data-view={view}
        className={`zuno-app theme-${preferences.theme} ${preferences.compact ? "compact" : ""} ${reducedMotion ? "reduce-motion" : ""} ${live ? "is-live" : ""}`}
      >
        <AmbientBackground
          reduced={reducedMotion}
          paused={view === "studio" || !live}
          theme={preferences.theme}
        />
        {ready && !guest && (
          <Splash
            theme={preferences.theme}
            reduced={reducedMotion}
            onDone={reveal}
            onExplore={() => setView("explore")}
          />
        )}
        <a className="skip-link" href="#main-content">
          Pular para a conversa
        </a>
        <div className="app-shell">
          {mobileNav && (
            <button
              className="nav-scrim"
              aria-label="Fechar navegação"
              onClick={() => setMobileNav(false)}
            />
          )}
          <nav className={`server-rail ${mobileNav ? "mobile-open" : ""}`} aria-label="Comunidades">
            <button
              className="rail-button rail-brand"
              onClick={() => {
                setView("chat");
                setMobileNav(false);
              }}
              title="Zuno"
              aria-label="Zuno, voltar para a conversa"
            >
              <ZGlyph theme={preferences.theme} size={30} />
            </button>
            <span className="rail-divider" />
            {workspace.communities
              .filter((c) => workspace.joined.includes(c.id))
              .map((item) => (
                <button
                  key={item.id}
                  className={`rail-button community-${item.color} ${community.id === item.id && view !== "explore" ? "selected" : ""}`}
                  onClick={() => selectCommunity(item)}
                  title={item.name}
                  aria-label={item.name}
                  aria-current={community.id === item.id && view !== "explore" ? "page" : undefined}
                >
                  {item.icon ? (
                    <CommunityImage asset={item.icon} alt="" className="community-rail-image" />
                  ) : (
                    item.initials || "ME"
                  )}
                </button>
              ))}
            <button
              className="rail-button rail-tool"
              onClick={() => openDialog("space")}
              title="Criar comunidade"
              aria-label="Criar comunidade"
            >
              <Plus size={22} />
            </button>
            <button
              className={`rail-button rail-tool ${view === "explore" ? "selected" : ""}`}
              onClick={() => {
                setView("explore");
                setMobileNav(false);
              }}
              title="Descobrir comunidades"
              aria-label="Descobrir comunidades"
            >
              <Compass size={22} />
            </button>
            <button
              className="rail-button rail-tool"
              aria-label="Entrar com convite"
              title="Entrar com convite"
              onClick={() => {
                setInviteValue("");
                openDialog("join");
              }}
            >
              <Users size={22} />
            </button>
          </nav>

          <div className="window glass">
            <aside
              className={`channel-sidebar ${mobileNav ? "mobile-open" : ""}`}
              aria-label="Canais da comunidade"
            >
              <CommunityHeader
                community={community}
                theme={preferences.theme}
                reduced={
                  reducedMotion || (view === "studio" && preferences.effects !== "full") || !live
                }
                onAction={openDialog}
                onInvite={
                  guest
                    ? requireLogin
                    : community.shared && community.permissions?.includes("inviteMembers")
                      ? async () => {
                          const attempt = ++inviteAttempt.current;
                          openDialog("invite");
                          setInviteValue("");
                          try {
                            const result = await communityRequest(
                              `/${community.id}/invite`,
                              "POST",
                            );
                            if (attempt === inviteAttempt.current)
                              setInviteValue(
                                `${location.origin}/#community-invite=${result.token}`,
                              );
                          } catch (e) {
                            if (attempt === inviteAttempt.current)
                              setFormError((e as Error).message);
                          }
                        }
                      : undefined
                }
              />
              <div className="sidebar-scroll">
                <button
                  className={`studio-entry-button ${view === "studio" ? "active" : ""}`}
                  onClick={() => {
                    setView("studio");
                    setMobileNav(false);
                  }}
                  aria-pressed={view === "studio"}
                >
                  <PencilRuler size={18} />
                  <span>Zuno Studio</span>
                  <span className="studio-entry-badge">
                    {community.id === "central" ? "ABRIR" : "CRIAR"}
                  </span>
                </button>

                <button className="sidebar-search" onClick={() => openDialog("search")}>
                  <Search size={15} />
                  <span>Buscar uma conversa</span>
                  <kbd>Ctrl K</kbd>
                </button>
                <ChannelCategory
                  title="Canais de texto"
                  onAdd={
                    guest || !community.shared || community.permissions?.includes("manageChannels")
                      ? () => openDialog("channel")
                      : undefined
                  }
                >
                  {community.channels.map((item) => (
                    <button
                      key={item.id}
                      className={`channel-button ${channel.id === item.id && view === "chat" ? "active" : ""}`}
                      onClick={() => selectChannel(item.id)}
                      aria-current={channel.id === item.id && view === "chat" ? "page" : undefined}
                    >
                      <Hash size={18} />
                      <span>
                        {item.private ? "🔒 " : item.guests ? "🌐 " : ""}
                        {item.name}
                      </span>
                    </button>
                  ))}
                </ChannelCategory>
                {account?.options.voice !== false ? (
                  <ChannelCategory title="Canais de voz">
                    <button className="channel-button" onClick={() => openVoice("lounge")}>
                      <Volume2 size={18} />
                      <span>Sala de estar</span>
                    </button>
                    <VoiceChannelMembers channel="lounge" />
                    <button className="channel-button" onClick={() => openVoice("focus")}>
                      <Volume2 size={18} />
                      <span>Foco & companhia</span>
                    </button>
                    <VoiceChannelMembers channel="focus" />
                  </ChannelCategory>
                ) : (
                  <p className="community-local-note">Voz indisponível nesta prévia.</p>
                )}
                <p className="community-local-note">
                  {community.shared
                    ? shared.connected
                      ? "Comunidade sincronizada"
                      : "Reconectando comunidade…"
                    : "Espaço local · crie uma comunidade para compartilhar"}
                </p>
                {shared.error && (
                  <p className="community-local-note" role="alert">
                    {shared.error}
                  </p>
                )}
              </div>
              {guest && (
                <button className="button primary" onClick={requireLogin}>
                  Entrar na conta
                </button>
              )}
              {account?.canClaim && (
                <button className="button" onClick={() => openDialog("claim")}>
                  Vincular mensagens de visitante
                </button>
              )}
              <StudioConnection onOpen={() => setView("studio")} />
              <div className="user-panel">
                <button
                  className="user-panel-profile"
                  onClick={() => (guest ? requireLogin() : openDialog("settings"))}
                  aria-label="Editar meu perfil"
                >
                  <Avatar index={4} online />
                  <span>
                    <strong>{preferences.name}</strong>
                    <small>{preferences.status || "Disponível"}</small>
                  </span>
                </button>
                {account?.options.voice !== false && (
                  <SidebarVoiceControls onOpen={() => openVoice("lounge")} />
                )}
                <button
                  className="icon-button small-icon"
                  aria-label="Configurações"
                  title="Configurações"
                  onClick={() => openDialog("settings")}
                >
                  <Settings size={18} />
                </button>
              </div>
            </aside>

            {view === "studio" ? (
              live && community.id === communityId ? (
                <EmbeddedStudio
                  shared={community.shared}
                  communityId={community.id}
                  title={community.name}
                  name={activePreferences.name}
                  voiceChannel={voiceChannel}
                  voiceJoinRequest={voiceJoinRequest}
                  onExit={() => setView("chat")}
                />
              ) : null
            ) : (
              <main
                id="main-content"
                className={`main-panel ${view === "explore" ? "explore-panel" : ""}`}
              >
                <div className="channel-header">
                  <button
                    className="mobile-menu icon-button"
                    onClick={() => setMobileNav(!mobileNav)}
                    aria-label="Abrir comunidades"
                    aria-expanded={mobileNav}
                  >
                    <Menu size={20} />
                  </button>
                  {view === "chat" ? (
                    <div className="channel-header-name">
                      <Hash size={22} className="header-hash" />
                      <h1>
                        {channel.name}
                        {channel.guests ? " · Público" : ""}
                      </h1>
                      <span className="header-divider" />
                      <p>{channel.description}</p>
                    </div>
                  ) : (
                    <div className="channel-header-name">
                      <Compass size={22} className="header-hash" />
                      <h1>Descobrir</h1>
                    </div>
                  )}
                  <div className="channel-header-actions">
                    <button
                      className="icon-button notification"
                      title="Notificações"
                      aria-label="Notificações"
                      onClick={() => openDialog("notifications")}
                    >
                      <Bell size={20} />
                      {unread && <i />}
                    </button>
                    {view === "chat" && (
                      <button
                        className={`icon-button members-toggle ${membersOpen ? "active" : ""}`}
                        title={membersOpen ? "Ocultar membros" : "Mostrar membros"}
                        aria-label={membersOpen ? "Ocultar membros" : "Mostrar membros"}
                        aria-pressed={membersOpen}
                        onClick={() => setMembersOpen(!membersOpen)}
                      >
                        <Users size={20} />
                      </button>
                    )}
                    <button
                      className="header-search"
                      aria-label="Buscar canais e mensagens"
                      onClick={() => openDialog("search")}
                    >
                      <span>Buscar {view === "chat" ? community.name : "no Zuno"}</span>
                      <Search size={15} />
                    </button>
                  </div>
                </div>
                {workspace.communities.length === 0 && ready ? (
                  <section className="community-onboarding">
                    <span className="community-onboarding-symbol">
                      <Users size={38} />
                    </span>
                    <span className="eyebrow">A SUA TURMA COMEÇA AQUI</span>
                    <h2>
                      Um lugar para
                      <br />
                      <em>construir juntos.</em>
                    </h2>
                    <p>
                      Crie uma comunidade, escolha um nome e convide seus amigos. Canais, mensagens
                      e imagens ficam disponíveis para todas as contas participantes.
                    </p>
                    <div className="community-actions-row">
                      <button className="button primary" onClick={() => openDialog("space")}>
                        <Plus size={18} />
                        Criar comunidade
                      </button>
                      <button className="button" onClick={() => openDialog("join")}>
                        Tenho um convite
                      </button>
                    </div>
                    {!account?.user && (
                      <button className="button" onClick={() => setView("studio")}>
                        Entrar na minha conta
                      </button>
                    )}
                    <button
                      className="community-archive-link"
                      onClick={() => {
                        const raw = localStorage.getItem("zuno.workspace.archive.before-shared.v1");
                        if (!raw) {
                          setToast("Não há comunidades antigas arquivadas neste navegador.");
                          return;
                        }
                        const url = URL.createObjectURL(
                          new Blob([raw], { type: "application/json" }),
                        );
                        const a = document.createElement("a");
                        a.href = url;
                        a.download = "zuno-comunidades-antigas.json";
                        a.click();
                        setTimeout(() => URL.revokeObjectURL(url), 1000);
                      }}
                    >
                      Baixar cópia das comunidades locais antigas
                    </button>
                  </section>
                ) : view === "chat" ? (
                  <>
                    <div className="conversation-scroll" ref={scrollRef}>
                      <ChannelStart channel={channel} theme={preferences.theme} />
                      <div className="date-divider">
                        <span />
                        Hoje
                        <span />
                      </div>
                      <div className="messages" aria-label="Mensagens do canal">
                        {community.shared && shared.more[channel.id] && (
                          <button
                            className="community-invite-button"
                            onClick={() =>
                              void shared.loadOlder().catch((e) => setToast(e.message))
                            }
                          >
                            Carregar mensagens anteriores
                          </button>
                        )}
                        {messages.length === 0 && (
                          <div className="empty-conversation">
                            <MessageCircle size={30} />
                            <h2>O começo de uma boa conversa.</h2>
                            <p>Esse canal ainda está quietinho. Que tal dar um oi?</p>
                          </div>
                        )}
                        <AnimatePresence initial={false}>
                          {messages.map((message) => (
                            <MessageItem
                              emojis={community.emojis}
                              canModerate={community.permissions?.includes("manageMessages")}
                              key={message.id}
                              message={message}
                              highlighted={highlight === message.id}
                              onReact={reactTo}
                              onCopy={copyMessage}
                              onReply={(item) => {
                                setReply(item.author + ": " + item.content.slice(0, 140));
                                inputRef.current?.focus();
                              }}
                              onEdit={(item) => {
                                setEditing(item.id);
                                setMessageText(item.content);
                                inputRef.current?.focus();
                              }}
                              onDelete={(id) => {
                                if (community.shared) {
                                  void shared
                                    .act(`/channels/${channel.id}/messages/${id}`, "DELETE")
                                    .catch((e) => setToast(e.message));
                                  return;
                                }
                                update((state) => ({
                                  ...state,
                                  messages: {
                                    ...state.messages,
                                    [channel.id]: (state.messages[channel.id] ?? []).filter(
                                      (item) => item.id !== id,
                                    ),
                                  },
                                }));
                                if (editing === id) {
                                  setEditing(undefined);
                                  setMessageText("");
                                }
                                setToast("Mensagem excluída.");
                              }}
                            />
                          ))}
                        </AnimatePresence>
                      </div>
                    </div>
                    <div className="composer-area">
                      {(reply || editing) && (
                        <div className="composer-context">
                          <Reply size={14} />
                          <span>{editing ? "Editando sua mensagem" : reply}</span>
                          <button
                            className="icon-button small-icon"
                            aria-label="Cancelar resposta ou edição"
                            onClick={() => {
                              setReply(undefined);
                              setEditing(undefined);
                              setMessageText("");
                            }}
                          >
                            <X size={14} />
                          </button>
                        </div>
                      )}
                      {attachment && (
                        <div className="attachment-preview">
                          <img src={attachment} alt="Imagem pronta para enviar" />
                          <span>Imagem anexada</span>
                          <button
                            className="icon-button"
                            aria-label="Remover imagem"
                            onClick={() => {
                              setAttachment(undefined);
                              setSharedAttachment(undefined);
                            }}
                          >
                            <X size={16} />
                          </button>
                        </div>
                      )}
                      {channel.id ? (
                        <form className="composer" onSubmit={submitMessage}>
                          {
                            <button
                              type="button"
                              className="icon-button attach-button"
                              aria-label="Anexar imagem"
                              onClick={() => {
                                if (guest) return requireLogin();
                                if (community.id === "central") {
                                  setToast("Os canais da Central aceitam apenas texto e emojis.");
                                  return;
                                }
                                if (fileRef.current) {
                                  fileRef.current.accept =
                                    "image/png,image/jpeg,image/webp,image/gif";
                                  fileRef.current.click();
                                }
                              }}
                              disabled={!!editing || busy}
                            >
                              <Plus size={23} />
                            </button>
                          }
                          <input
                            ref={fileRef}
                            type="file"
                            accept="image/png,image/jpeg,image/webp,image/gif"
                            hidden
                            onChange={(e) => {
                              attachImage(e.target.files?.[0]);
                              e.target.value = "";
                            }}
                          />
                          <textarea
                            ref={inputRef}
                            aria-label={`Mensagem em ${channel.name}`}
                            placeholder={`Converse em #${channel.name}`}
                            rows={1}
                            maxLength={guest ? 500 : 2000}
                            value={messageText}
                            onChange={(e) => setMessageText(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                                e.preventDefault();
                                submitMessage();
                              }
                            }}
                          />
                          {community.shared && (
                            <button
                              type="button"
                              className="icon-button gif-button"
                              aria-label="Enviar GIF"
                              title="Enviar GIF do seu dispositivo"
                              disabled={busy || !!editing}
                              onClick={() => {
                                if (guest) return requireLogin();
                                if (community.id === "central") {
                                  setToast("Os canais da Central aceitam apenas texto e emojis.");
                                  return;
                                }
                                if (fileRef.current) {
                                  fileRef.current.accept = "image/gif,image/webp";
                                  fileRef.current.click();
                                }
                              }}
                            >
                              GIF
                            </button>
                          )}
                          <div className="emoji-container">
                            <button
                              type="button"
                              className={`icon-button ${emojiOpen ? "active" : ""}`}
                              aria-label="Escolher emoji"
                              aria-expanded={emojiOpen}
                              onClick={() => setEmojiOpen(!emojiOpen)}
                            >
                              <Smile size={21} />
                            </button>
                            {emojiOpen && (
                              <CommunityEmojiPicker
                                emojis={community.emojis || []}
                                onPick={(emoji) => {
                                  setMessageText((text) => text + emoji);
                                  setEmojiOpen(false);
                                  inputRef.current?.focus();
                                }}
                              />
                            )}
                          </div>
                          <button
                            className="send-button"
                            type="submit"
                            aria-label={editing ? "Salvar mensagem" : "Enviar mensagem"}
                            disabled={
                              !ready ||
                              busy ||
                              (!messageText.trim() && !attachment && !sharedAttachment)
                            }
                          >
                            {editing ? <Check size={19} /> : <Send size={19} />}
                          </button>
                        </form>
                      ) : (
                        <p role="status" className="muted">
                          Nenhum canal disponível para seus cargos. Peça acesso ao dono da
                          comunidade.
                        </p>
                      )}
                      {storageError && (
                        <p className="storage-warning" role="alert">
                          O navegador não conseguiu salvar as alterações. Copie suas mensagens antes
                          de sair.
                        </p>
                      )}
                    </div>
                  </>
                ) : (
                  <div className="explore-content">
                    <div className="explore-heading">
                      <h2>
                        Seus espaços. <span>Do seu jeito.</span>
                      </h2>
                      <p>Crie uma comunidade ou entre com o convite de um amigo.</p>
                    </div>
                    <div className="category-tabs" aria-label="Filtrar comunidades">
                      {["Todos", "Criatividade", "Tecnologia", "Jogos", "Música", "Estudos"].map(
                        (item) => (
                          <button
                            key={item}
                            onClick={() => setCategory(item)}
                            className={item === category ? "active" : ""}
                            aria-pressed={item === category}
                          >
                            {item}
                          </button>
                        ),
                      )}
                    </div>
                    {!workspace.communities.length && (
                      <div className="form-stack">
                        <p>Você ainda não criou um espaço.</p>
                        <button className="button primary" onClick={() => openDialog("space")}>
                          Criar meu primeiro espaço
                        </button>
                      </div>
                    )}
                    <div className="community-grid">
                      {workspace.communities
                        .filter((c) => category === "Todos" || c.category === category)
                        .map((item) => (
                          <motion.article
                            layout
                            className={`discover-card discover-${item.color}`}
                            key={item.id}
                          >
                            <div className="discover-art">
                              <span className="discover-orb" />
                              <span className="discover-sign">{item.initials}</span>
                              <span className="discover-category">{item.category}</span>
                            </div>
                            <div className="discover-info">
                              <h3>{item.name}</h3>
                              <p>{item.description}</p>
                              <div className="discover-bottom">
                                <span>
                                  <Users size={14} />
                                  {item.shared ? "Compartilhado" : "Espaço local"}
                                </span>
                                <button
                                  className="button"
                                  onClick={() => {
                                    if (!workspace.joined.includes(item.id))
                                      update((s) => ({ ...s, joined: [...s.joined, item.id] }));
                                    selectCommunity(item);
                                  }}
                                >
                                  {workspace.joined.includes(item.id) ? "Abrir" : "Participar"}
                                  <ArrowUpRight size={15} />
                                </button>
                              </div>
                            </div>
                          </motion.article>
                        ))}
                    </div>
                  </div>
                )}
              </main>
            )}

            {view === "chat" && membersOpen && (
              <aside className="member-list" aria-label="Membros">
                {community.shared ? (
                  <>
                    <h3>Participantes · {community.participants?.length || 0}</h3>
                    {community.participants?.map((member) => (
                      <div className="member-row" key={member.id}>
                        <ParticipantAvatar name={member.name} avatar={member.avatar} />
                        <span>
                          <strong>{member.name}</strong>
                          {community.roles
                            ?.filter((r) =>
                              community.assignments?.some(
                                (a) => a.role_id === r.id && a.user_id === member.id,
                              ),
                            )
                            .map((r) => (
                              <span key={r.id} className="role-badge" style={{ color: r.color }}>
                                {r.name}
                              </span>
                            ))}
                          <small>
                            {member.id === community.ownerId
                              ? "Criador da comunidade"
                              : "Participante"}
                            {member.id === account?.user?.id ? " · você" : ""}
                          </small>
                        </span>
                      </div>
                    ))}
                  </>
                ) : (
                  <>
                    <h3>Seu perfil</h3>
                    <button className="member-row" onClick={() => openDialog("settings")}>
                      <Avatar index={4} online />
                      <span>
                        <strong>{preferences.name}</strong>
                        <small>{preferences.status}</small>
                      </span>
                    </button>
                  </>
                )}
              </aside>
            )}
          </div>
        </div>
        <AnimatePresence>
          {toast && (
            <motion.div
              role="status"
              className="toast"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 10 }}
            >
              <CheckCheck size={18} />
              {toast}
              <button onClick={() => setToast("")} aria-label="Fechar aviso">
                <X size={16} />
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        {dialog && (
          <Modal
            title={
              {
                claim: "Vincular mensagens de visitante",
                "community-settings": "Configurações da comunidade",
                space: "Um espaço com a sua cara",
                channel: "Uma nova conversa",
                settings: "Configurações",
                search: "Encontre no seu universo",
                notifications: "Suas novidades",
                members: community.name,
                about: "Bem-vindo ao Zuno",
                join: "Entrar em uma comunidade",
                invite: "Convide sua turma",
              }[dialog]
            }
            onClose={() => {
              if (dialog === "invite") inviteAttempt.current++;
              if (dialog === "settings" && preferencesPending) {
                setFormError("Salve ou redefina suas alterações antes de fechar.");
                return;
              }
              setDialog(null);
            }}
            wide={dialog === "search" || dialog === "settings" || dialog === "community-settings"}
            settings={dialog === "settings" || dialog === "community-settings"}
          >
            {dialog === "claim" && (
              <div className="form-stack">
                <p>
                  Suas mensagens de visitante nos canais públicos passarão a mostrar seu nome de
                  conta. As reações também serão vinculadas.
                </p>
                <button
                  className="button primary"
                  disabled={busy}
                  onClick={async () => {
                    setBusy(true);
                    try {
                      await shared.act("/claim", "POST");
                      await refreshAccount();
                      setDialog(null);
                    } catch (e) {
                      setFormError((e as Error).message);
                    } finally {
                      setBusy(false);
                    }
                  }}
                >
                  Vincular à minha conta
                </button>
                {formError && <p role="alert">{formError}</p>}
              </div>
            )}
            {dialog === "community-settings" && community.shared && (
              <CommunitySettings
                community={community}
                userId={account?.user?.id}
                onRefresh={shared.refresh}
              />
            )}
            {dialog === "invite" && (
              <div className="form-stack">
                <p>
                  Quem tiver este convite poderá entrar na comunidade e acessar seu histórico.
                  Válido por 7 dias, até 100 entradas.
                </p>
                <input
                  aria-label="Convite da comunidade"
                  placeholder={formError ? "" : "Criando convite…"}
                  value={inviteValue}
                  readOnly
                  onFocus={(e) => e.currentTarget.select()}
                />
                <p role="status">{formError}</p>
                <button
                  disabled={!inviteValue}
                  className="button primary"
                  onClick={() =>
                    void navigator.clipboard
                      .writeText(inviteValue)
                      .then(() => setFormError("Convite copiado."))
                      .catch(() => setFormError("Selecione e copie o convite acima."))
                  }
                >
                  Copiar convite
                </button>
              </div>
            )}
            {dialog === "join" && (
              <form
                className="form-stack"
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (busy) return;
                  setBusy(true);
                  setFormError("");
                  try {
                    let token = inviteValue.trim();
                    if (token.includes("#"))
                      token =
                        new URLSearchParams(token.split("#")[1]).get("community-invite") || "";
                    const result = await shared.act("/join", "POST", { token });
                    setCommunityId(result.id);
                    setView("chat");
                    setDialog(null);
                    history.replaceState(null, "", location.pathname + location.search);
                    setToast("Você entrou na comunidade.");
                  } catch (e) {
                    setFormError((e as Error).message);
                  } finally {
                    setBusy(false);
                  }
                }}
              >
                <p>Entre na sua conta pelo Studio e cole o link recebido de um amigo.</p>
                <label>
                  Convite
                  <input
                    required
                    aria-label="Link ou código do convite"
                    value={inviteValue}
                    onChange={(e) => setInviteValue(e.target.value)}
                  />
                </label>
                {formError && <p role="alert">{formError}</p>}
                <button className="button primary" disabled={busy || !account?.user}>
                  Entrar na comunidade
                </button>
                {!account?.user && (
                  <button
                    type="button"
                    onClick={() => {
                      setDialog(null);
                      setView("studio");
                    }}
                  >
                    Entrar na minha conta
                  </button>
                )}
              </form>
            )}
            {(dialog === "space" || dialog === "channel") && (
              <form className="form-stack" onSubmit={createItem}>
                <p className="muted">
                  {dialog === "space"
                    ? "Dê um nome ao seu novo cantinho. Você poderá criar canais para cada assunto."
                    : "Organize os assuntos e deixe a conversa fluir."}
                </p>
                <label>
                  Nome {dialog === "channel" ? "do canal" : "da comunidade"}
                  <input
                    autoFocus
                    value={newName}
                    maxLength={40}
                    onChange={(e) => setNewName(e.target.value)}
                    placeholder={
                      dialog === "channel"
                        ? "Ex.: ideias-para-o-fim-de-semana"
                        : "Ex.: Nossa pequena órbita"
                    }
                    required
                  />
                </label>
                <label>
                  Descrição <span className="muted">(opcional)</span>
                  <textarea
                    value={newDescription}
                    maxLength={140}
                    onChange={(e) => setNewDescription(e.target.value)}
                    placeholder="O que vai acontecer por aqui?"
                    rows={3}
                  />
                </label>
                {formError && (
                  <p role="alert" className="form-error">
                    {formError}
                  </p>
                )}
                <p className="form-note">
                  {dialog === "space" || community.shared
                    ? "Salvo na sua conta e compartilhado com participantes por convite."
                    : "Canal privado, salvo neste navegador."}
                </p>
                {!account?.user && dialog === "space" && (
                  <button
                    className="button"
                    type="button"
                    onClick={() => {
                      setDialog(null);
                      setView("studio");
                    }}
                  >
                    Entrar na minha conta
                  </button>
                )}
                <button
                  type="submit"
                  className="button primary"
                  disabled={busy || (dialog === "space" && !account?.user)}
                >
                  {dialog === "space" ? "Criar meu espaço" : "Criar canal"}
                  <Plus size={17} />
                </button>
              </form>
            )}
            {dialog === "settings" && (
              <PreferencesPanel
                onTour={() => {
                  if (preferencesPending) {
                    setFormError("Salve ou redefina suas alterações antes de abrir o tutorial.");
                    return;
                  }
                  setDialog(null);
                  requestStudioTour();
                  setView("studio");
                }}
                value={draftPreferences}
                onChange={setDraftPreferences}
                onPendingChange={setPreferencesPending}
                onClearError={() => setFormError("")}
                error={formError}
                onSave={async () => {
                  const name = draftPreferences.name.trim();
                  if (name.length < 2) {
                    setFormError(
                      "Seu nome precisa de pelo menos 2 caracteres. Confira Meu perfil.",
                    );
                    return null;
                  }
                  setFormError("");
                  try {
                    if (account?.user && name !== account.user.name) {
                      await shared.act("/profile", "PATCH", { name });
                      await refreshAccount();
                    }
                    const next = { ...draftPreferences, name };
                    if (accountId) {
                      setLocalStatus({ id: accountId, text: next.status });
                      try {
                        localStorage.setItem("zuno.status." + accountId, next.status);
                      } catch {}
                    }
                    update((s) => ({
                      ...s,
                      preferences: accountId
                        ? { ...next, name: s.preferences.name, status: s.preferences.status }
                        : next,
                    }));
                    return next;
                  } catch (e) {
                    setFormError(
                      (e as Error).message || "Não foi possível salvar. Tente novamente.",
                    );
                    return null;
                  }
                }}
              />
            )}
            {dialog === "search" && (
              <div className="search-dialog">
                <label className="modal-search">
                  <Search size={20} />
                  <input
                    autoFocus
                    aria-label="Pesquisar canais e mensagens"
                    placeholder="Busque canais, pessoas ou mensagens…"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                  />
                </label>
                <span className="eyebrow">CANAIS</span>
                <div className="search-results">
                  {workspace.communities.flatMap((c) =>
                    c.channels
                      .filter((ch) =>
                        (ch.name + " " + c.name).toLowerCase().includes(query.toLowerCase()),
                      )
                      .map((ch) => (
                        <button
                          key={ch.id}
                          onClick={() => {
                            setCommunityId(c.id);
                            selectChannel(ch.id);
                            setDialog(null);
                          }}
                        >
                          <Hash size={19} />
                          <span>
                            <strong>{ch.name}</strong>
                            <small>{c.name}</small>
                          </span>
                          <ChevronRight size={16} />
                        </button>
                      )),
                  )}
                </div>
                {query.trim() && (
                  <>
                    <span className="eyebrow">MENSAGENS</span>
                    <div className="search-results">
                      {Object.entries(workspace.messages).flatMap(([id, items]) =>
                        items
                          .filter((m) =>
                            (m.content + " " + m.author)
                              .toLowerCase()
                              .includes(query.toLowerCase()),
                          )
                          .slice(0, 20)
                          .map((m) => (
                            <button
                              key={m.id}
                              onClick={() => {
                                const c = workspace.communities.find((c) =>
                                  c.channels.some((ch) => ch.id === id),
                                );
                                if (c) {
                                  setCommunityId(c.id);
                                  selectChannel(id);
                                  setDialog(null);
                                  setTimeout(() => setHighlight(m.id), 100);
                                }
                              }}
                            >
                              <MessageCircle size={19} />
                              <span>
                                <strong>{m.author}</strong>
                                <small>{m.content}</small>
                              </span>
                            </button>
                          )),
                      )}
                      {!Object.values(workspace.messages)
                        .flat()
                        .some((m) =>
                          (m.content + " " + m.author).toLowerCase().includes(query.toLowerCase()),
                        ) && (
                        <p className="search-empty">
                          Nenhuma mensagem encontrada. Tente outra palavra.
                        </p>
                      )}
                    </div>
                  </>
                )}
              </div>
            )}
            {dialog === "notifications" && (
              <p className="muted">
                Nenhuma notificação. Os avisos das suas ações aparecem durante o uso.
              </p>
            )}

            {dialog === "members" && (
              <div className="form-stack">
                <p className="muted">{community.description}</p>
                <div className="member-modal-list">
                  <div className="member-row">
                    <Avatar index={4} online />
                    <span>
                      <strong>{preferences.name}</strong>
                      <small>{preferences.status}</small>
                    </span>
                    <span className="you-tag">você</span>
                  </div>
                </div>
                <p className="form-note">
                  Os participantes conectados aparecem no Studio e nos canais de voz.
                </p>
              </div>
            )}
            {dialog === "about" && (
              <div className="form-stack about-dialog">
                <Mascot reduced={reducedMotion} />
                <Brand theme={preferences.theme} />
                <h3>Seu universo de conexões.</h3>
                <p>
                  Um lugar para conversar, compartilhar descobertas e construir coisas em boa
                  companhia.
                </p>
                <div className="about-features">
                  <span>
                    <MessageCircle size={18} />
                    Mensagens e reações
                  </span>
                  <span>
                    <Users size={18} />
                    Espaços e canais
                  </span>
                  <span>
                    <Palette size={18} />
                    Seu perfil, sua atmosfera
                  </span>
                </div>
                <p className="form-note">
                  Versão 0.1 · Protótipo frontend. Dados no armazenamento local do navegador; sem
                  login, envio para outros usuários ou chamadas reais. Não use para armazenar
                  informações sensíveis.
                </p>
                <button className="button primary" onClick={() => setDialog(null)}>
                  Vamos nessa
                  <Sparkles size={17} />
                </button>
              </div>
            )}
          </Modal>
        )}
      </div>
    </MotionConfig>
  );
}
