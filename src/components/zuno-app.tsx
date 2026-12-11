"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import {
  ArrowUpRight,
  Bell,
  Check,
  CheckCheck,
  ChevronDown,
  ChevronRight,
  Compass,
  Hash,
  Headphones,
  Leaf,
  Menu,
  MessageCircle,
  MicOff,
  MoreHorizontal,
  Palette,
  Pin,
  Plus,
  Reply,
  Search,
  Send,
  Settings2,
  ShieldCheck,
  Smile,
  Sparkles,
  Users,
  Volume2,
  X,
} from "lucide-react";
import { AmbientBackground } from "./ambient-background";
import { Avatar } from "./avatar";
import { Mascot } from "./mascot";
import { Modal } from "./modal";
import { MessageItem } from "./message-item";
import { Welcome } from "./welcome-banner";
import { useWorkspace } from "@/hooks/use-workspace";
import {
  normalizeChannel,
  toggleReaction,
  type Community,
  type Message,
  type Preferences,
} from "@/lib/model";

type Dialog =
  | "space"
  | "channel"
  | "settings"
  | "search"
  | "notifications"
  | "voice"
  | "members"
  | "about"
  | null;
const members = [
  { name: "Luna Martins", status: "Criando novos mundos", avatar: 0, role: "MOD" },
  { name: "Rafa Costa", status: "No modo criativo", avatar: 1 },
  { name: "Bia Oliveira", status: "Um café e uma ideia", avatar: 2 },
  { name: "Theo Almeida", status: "Escrevendo um novo capítulo", avatar: 3 },
];
const emojis = ["💜", "✨", "🔥", "🪐", "👏", "🌱"];

function Brand({ small = false }: { small?: boolean }) {
  return (
    <span className={`brand ${small ? "brand-small" : ""}`}>
      <span className="brand-symbol">
        z<span />
      </span>
      {!small && (
        <span>
          zuno<span className="brand-period">.</span>
        </span>
      )}
    </span>
  );
}

export function ZunoApp() {
  const { workspace, update, ready, storageError } = useWorkspace();
  const [communityId, setCommunityId] = useState("orbita");
  const [channelId, setChannelId] = useState("geral");
  const [view, setView] = useState<"chat" | "explore">("chat");
  const [dialog, setDialog] = useState<Dialog>(null);
  const [mobileNav, setMobileNav] = useState(false);
  const [toast, setToast] = useState("");
  const [unread, setUnread] = useState(true);
  const [messageText, setMessageText] = useState("");
  const [attachment, setAttachment] = useState<string>();
  const [reply, setReply] = useState<string>();
  const [editing, setEditing] = useState<string>();
  const [emojiOpen, setEmojiOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("Todos");
  const [newName, setNewName] = useState("");
  const [newDescription, setNewDescription] = useState("");
  const [formError, setFormError] = useState("");
  const [draftPreferences, setDraftPreferences] = useState<Preferences>(workspace.preferences);
  const [highlight, setHighlight] = useState<string>();
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const scrollToNewest = useRef(false);
  const community =
    workspace.communities.find((c) => c.id === communityId) ?? workspace.communities[0];
  const channel = community.channels.find((c) => c.id === channelId) ?? community.channels[0];
  const messages = workspace.messages[channel.id] ?? [];
  const { preferences } = workspace;

  useEffect(() => {
    if (!toast) return;
    const id = setTimeout(() => setToast(""), 4000);
    return () => clearTimeout(id);
  }, [toast]);
  useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setQuery("");
        setDialog("search");
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);
  useEffect(() => {
    const area = scrollRef.current;
    if (area && scrollToNewest.current) {
      area.scrollTo({
        top: area.scrollHeight,
        behavior: preferences.reducedMotion ? "instant" : "smooth",
      });
      scrollToNewest.current = false;
    }
  }, [messages.length, preferences.reducedMotion]);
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
    setNewName("");
    setNewDescription("");
    setFormError("");
    if (next === "settings") setDraftPreferences(workspace.preferences);
    if (next === "search") setQuery("");
    if (next === "notifications") setUnread(false);
    setDialog(next);
  }

  function selectCommunity(item: Community) {
    setCommunityId(item.id);
    setChannelId(item.channels[0].id);
    setView("chat");
    setMobileNav(false);
    setReply(undefined);
    setEditing(undefined);
    setMessageText("");
    setAttachment(undefined);
  }

  function selectChannel(id: string) {
    setChannelId(id);
    setView("chat");
    setMobileNav(false);
    setReply(undefined);
    setEditing(undefined);
    setMessageText("");
    setAttachment(undefined);
  }

  function submitMessage(event?: FormEvent) {
    event?.preventDefault();
    const content = messageText.trim();
    if ((!content && !attachment) || !ready) return;
    if (editing) {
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
    setMessageText("");
    setAttachment(undefined);
    setReply(undefined);
    setEditing(undefined);
    setEmojiOpen(false);
    inputRef.current?.focus();
  }

  function reactTo(id: string, emoji: string) {
    update((state) => ({
      ...state,
      messages: {
        ...state.messages,
        [channel.id]: toggleReaction(state.messages[channel.id] ?? [], id, emoji),
      },
    }));
  }

  function createItem(event: FormEvent) {
    event.preventDefault();
    if (dialog === "space") {
      const name = newName.trim();
      if (name.length < 3) {
        setFormError("Escolha um nome com pelo menos 3 caracteres.");
        return;
      }
      const id = crypto.randomUUID(),
        firstChannel = `${id}-geral`;
      const item: Community = {
        id,
        name,
        description: newDescription.trim() || "Um novo espaço para boas conversas.",
        initials: name.slice(0, 2).toLowerCase(),
        category: "Comunidade",
        color: "violet",
        members: "1",
        channels: [
          {
            id: firstChannel,
            name: "geral",
            description: "Este espaço começa com você. Mande a primeira mensagem!",
          },
        ],
      };
      update((state) => ({
        ...state,
        communities: [...state.communities, item],
        joined: [...state.joined, id],
      }));
      selectCommunity(item);
      setToast("Seu espaço foi criado neste navegador.");
    } else {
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
        communities: state.communities.map((c) =>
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
    setDialog(null);
  }

  async function attachImage(file?: File) {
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
    } catch {
      setToast("Não foi possível acessar a área de transferência.");
    }
  }

  return (
    <MotionConfig reducedMotion={preferences.reducedMotion ? "always" : "user"}>
      <div
        className={`zuno-app theme-${preferences.theme} ${preferences.compact ? "compact" : ""} ${preferences.reducedMotion ? "reduce-motion" : ""}`}
      >
        <AmbientBackground reduced={preferences.reducedMotion} />
        <a className="skip-link" href="#main-content">
          Pular para a conversa
        </a>
        <header className="topbar">
          <button
            className="mobile-menu icon-button"
            onClick={() => setMobileNav(!mobileNav)}
            aria-label="Abrir comunidades"
            aria-expanded={mobileNav}
          >
            <Menu size={22} />
          </button>
          <button
            className="brand-button"
            onClick={() => {
              setView("chat");
              setMobileNav(false);
            }}
            aria-label="Zuno, início"
          >
            <Brand />
          </button>
          <div className="top-nav">
            <button className={view === "chat" ? "active" : ""} onClick={() => setView("chat")}>
              Seu espaço
            </button>
            <button
              className={view === "explore" ? "active" : ""}
              onClick={() => setView("explore")}
            >
              Explorar
            </button>
          </div>
          <button
            className="global-search"
            aria-label="Buscar canais e mensagens"
            onClick={() => openDialog("search")}
          >
            <Search size={17} />
            <span>Encontre sua próxima conexão</span>
            <kbd>Ctrl K</kbd>
          </button>
          <div className="top-actions">
            <span className="beta-tag">PRÉVIA LOCAL</span>
            <button
              className="icon-button notification"
              aria-label="Notificações"
              onClick={() => openDialog("notifications")}
            >
              <Bell size={20} />
              {unread && <i />}
            </button>
            <button
              className="profile-button"
              onClick={() => openDialog("settings")}
              aria-label="Editar meu perfil"
            >
              <Avatar index={4} online />
            </button>
          </div>
        </header>

        <div className="app-layout">
          {mobileNav && (
            <button
              className="nav-scrim"
              aria-label="Fechar navegação"
              onClick={() => setMobileNav(false)}
            />
          )}
          <nav
            className={`community-rail glass ${mobileNav ? "mobile-open" : ""}`}
            aria-label="Comunidades"
          >
            <button
              className={`rail-button rail-home ${view === "explore" ? "selected" : ""}`}
              onClick={() => {
                setView("explore");
                setMobileNav(false);
              }}
              title="Explorar comunidades"
              aria-label="Explorar comunidades"
            >
              <Compass size={25} />
            </button>
            <span className="rail-divider" />
            {workspace.communities
              .filter((c) => workspace.joined.includes(c.id))
              .map((item) => (
                <button
                  key={item.id}
                  className={`rail-button community-${item.color} ${community.id === item.id && view === "chat" ? "selected" : ""}`}
                  onClick={() => selectCommunity(item)}
                  title={item.name}
                  aria-label={item.name}
                  aria-current={community.id === item.id && view === "chat" ? "page" : undefined}
                >
                  {item.id === "orbita" ? <span className="orbit-logo">✳</span> : item.initials}
                </button>
              ))}
            <button
              className="rail-button rail-add"
              onClick={() => openDialog("space")}
              title="Criar comunidade"
              aria-label="Criar comunidade"
            >
              <Plus size={23} />
            </button>
            <div className="rail-bottom">
              <button
                className="icon-button"
                aria-label="Sobre o Zuno"
                title="Sobre o Zuno"
                onClick={() => openDialog("about")}
              >
                <Leaf size={21} />
              </button>
              <button
                className="icon-button"
                aria-label="Configurações"
                title="Configurações"
                onClick={() => openDialog("settings")}
              >
                <Settings2 size={21} />
              </button>
            </div>
          </nav>

          <aside
            className={`channel-sidebar glass ${mobileNav ? "mobile-open" : ""}`}
            aria-label="Canais da comunidade"
          >
            <button className="community-title" onClick={() => openDialog("members")}>
              <span className={`space-emblem community-${community.color}`}>✳</span>
              <span>
                <strong>{community.name}</strong>
                <small>um espaço para pertencer</small>
              </span>
              <ChevronDown size={16} />
            </button>
            <div className="sidebar-cover">
              <span className="mini-orbit" />
              <span>
                Gente boa.
                <br />
                Ideias em órbita.
              </span>
              <Sparkles size={20} />
            </div>
            <button
              className={`sidebar-link ${view === "explore" ? "active" : ""}`}
              onClick={() => {
                setView("explore");
                setMobileNav(false);
              }}
            >
              <Compass size={19} />
              Descobrir comunidades
              <ChevronRight size={15} />
            </button>
            <div className="channel-group-heading">
              <span>CONVERSAS</span>
              <button
                className="icon-button small-icon"
                aria-label="Criar canal"
                onClick={() => openDialog("channel")}
              >
                <Plus size={16} />
              </button>
            </div>
            <div className="channel-list">
              {community.channels.map((item) => (
                <button
                  key={item.id}
                  className={`channel-button ${channel.id === item.id && view === "chat" ? "active" : ""}`}
                  onClick={() => selectChannel(item.id)}
                  aria-current={channel.id === item.id && view === "chat" ? "page" : undefined}
                >
                  <Hash size={19} />
                  <span>{item.name}</span>
                  {item.id === channel.id && view === "chat" && <i />}
                </button>
              ))}
            </div>
            <div className="channel-group-heading">
              <span>SALAS DE VOZ</span>
              <span className="soon-tag">EM BREVE</span>
            </div>
            <button className="voice-link" onClick={() => openDialog("voice")}>
              <Volume2 size={19} />
              <span>Sala de estar</span>
              <span className="voice-count">3</span>
            </button>
            <div className="voice-avatars">
              <Avatar index={0} size="small" />
              <Avatar index={1} size="small" />
              <Avatar index={3} size="small" />
              <span>Prévia da sala</span>
            </div>
            <button className="voice-link" onClick={() => openDialog("voice")}>
              <Headphones size={18} />
              <span>Foco & companhia</span>
            </button>
            <div className="sidebar-bottom">
              <div className="invite-card">
                <span className="invite-icon">
                  <Sparkles size={18} />
                </span>
                <strong>Tem espaço pra sua ideia.</strong>
                <p>Crie um cantinho com a sua cara.</p>
                <button onClick={() => openDialog("space")}>
                  Criar meu espaço
                  <Plus size={15} />
                </button>
              </div>
              <button className="self-profile" onClick={() => openDialog("settings")}>
                <Avatar index={4} online />
                <span>
                  <strong>{preferences.name}</strong>
                  <small>{preferences.status || "Por aqui"}</small>
                </span>
                <Settings2 size={17} />
              </button>
            </div>
          </aside>

          <main
            id="main-content"
            className={`main-panel glass ${view === "explore" ? "explore-panel" : ""}`}
          >
            {view === "chat" ? (
              <>
                <div className="channel-header">
                  <div className="channel-header-name">
                    <span className="hash-box">
                      <Hash size={22} />
                    </span>
                    <div>
                      <h1>{channel.name}</h1>
                      <p>{channel.description}</p>
                    </div>
                  </div>
                  <div className="channel-header-actions">
                    <button
                      className="icon-button"
                      title="Buscar mensagens"
                      aria-label="Buscar mensagens"
                      onClick={() => openDialog("search")}
                    >
                      <Search size={19} />
                    </button>
                    <button
                      className="icon-button"
                      title="Ver membros"
                      aria-label="Ver membros"
                      onClick={() => openDialog("members")}
                    >
                      <Users size={20} />
                    </button>
                    <button
                      className="icon-button"
                      title="Informações da comunidade"
                      aria-label="Informações da comunidade"
                      onClick={() => openDialog("about")}
                    >
                      <MoreHorizontal size={21} />
                    </button>
                  </div>
                </div>
                <div className="conversation-scroll" ref={scrollRef}>
                  <Welcome
                    community={community}
                    onExplore={() => setView("explore")}
                    reduced={preferences.reducedMotion}
                  />
                  <div className="pinned-note">
                    <Pin size={14} />
                    <span>
                      Esse espaço é feito de pessoas. Respeito e curiosidade são sempre bem-vindos.
                    </span>
                    <span className="pinned-heart">♡</span>
                  </div>
                  <div className="date-divider">
                    <span />
                    Uma conversa para começar
                    <span />
                  </div>
                  <div className="messages" aria-label="Mensagens do canal">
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
                        onClick={() => setAttachment(undefined)}
                      >
                        <X size={16} />
                      </button>
                    </div>
                  )}
                  <form className="composer" onSubmit={submitMessage}>
                    <button
                      type="button"
                      className="icon-button attach-button"
                      aria-label="Anexar imagem"
                      onClick={() => fileRef.current?.click()}
                      disabled={!!editing}
                    >
                      <Plus size={23} />
                    </button>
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
                      maxLength={2000}
                      value={messageText}
                      onChange={(e) => setMessageText(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                          e.preventDefault();
                          submitMessage();
                        }
                      }}
                    />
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
                        <div className="emoji-picker">
                          {emojis.map((emoji) => (
                            <button
                              key={emoji}
                              type="button"
                              onClick={() => {
                                setMessageText((text) => text + emoji);
                                setEmojiOpen(false);
                                inputRef.current?.focus();
                              }}
                              aria-label={`Inserir ${emoji}`}
                            >
                              {emoji}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                    <button
                      className="send-button"
                      type="submit"
                      aria-label={editing ? "Salvar mensagem" : "Enviar mensagem"}
                      disabled={!ready || (!messageText.trim() && !attachment)}
                    >
                      {editing ? <Check size={19} /> : <Send size={19} />}
                    </button>
                  </form>
                  <div className="composer-footer">
                    <span>
                      <span className="tiny-spark">✦</span> Um oi pode ser o começo de algo
                      incrível.
                    </span>
                    <span>
                      <kbd>Enter</kbd> enviar · <kbd>Shift + Enter</kbd> nova linha
                    </span>
                  </div>
                  {storageError && (
                    <p className="storage-warning" role="alert">
                      O navegador não conseguiu salvar as alterações. Copie suas mensagens antes de
                      sair.
                    </p>
                  )}
                </div>
              </>
            ) : (
              <>
                <div className="channel-header">
                  <div className="channel-header-name">
                    <span className="hash-box">
                      <Compass size={22} />
                    </span>
                    <div>
                      <h1>Explore novos mundos</h1>
                      <p>Sempre tem um lugar com a sua vibe.</p>
                    </div>
                  </div>
                  <button className="button subtle" onClick={() => openDialog("space")}>
                    <Plus size={16} />
                    Criar espaço
                  </button>
                </div>
                <div className="explore-content">
                  <div className="explore-heading">
                    <span className="eyebrow">ENCONTRE SUA TURMA</span>
                    <h2>
                      Conexões de verdade.
                      <br />
                      <span>Possibilidades infinitas.</span>
                    </h2>
                    <p>Escolha um assunto, puxe uma conversa e fique à vontade.</p>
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
                                {item.members} membros de exemplo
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
                  <p className="demo-caption">
                    Comunidades e participantes ilustrativos. Suas alterações ficam neste navegador.
                  </p>
                </div>
              </>
            )}
          </main>

          <aside className="details-sidebar" aria-label="Pessoas e atividades">
            <section className="members-card glass">
              <div className="section-title">
                <h2>
                  Por aqui agora<span>05</span>
                </h2>
                <button
                  className="icon-button small-icon"
                  aria-label="Todos os membros"
                  onClick={() => openDialog("members")}
                >
                  <Users size={17} />
                </button>
              </div>
              <div className="members-list">
                {members.map((member) => (
                  <button
                    key={member.name}
                    className="member-row"
                    onClick={() => openDialog("members")}
                  >
                    <Avatar index={member.avatar} online />
                    <span>
                      <strong>
                        {member.name}
                        {member.role && <span className="member-star">✧</span>}
                      </strong>
                      <small>{member.status}</small>
                    </span>
                  </button>
                ))}
                <div className="member-row self-member">
                  <Avatar index={4} online />
                  <span>
                    <strong>
                      {preferences.name}
                      <em>você</em>
                    </strong>
                    <small>{preferences.status}</small>
                  </span>
                </div>
              </div>
              <span className="sample-label">Participantes de demonstração</span>
            </section>
            <section className="hangout-card glass">
              <span className="eyebrow">
                <span className="live-dot" /> UM CANTINHO PRA FICAR
              </span>
              <div className="hangout-icon">
                <Headphones size={29} />
                <div className="sound-wave">
                  <i />
                  <i />
                  <i />
                  <i />
                  <i />
                </div>
              </div>
              <h2>
                Boa companhia.
                <br />
                Sem pressa.
              </h2>
              <p>As salas de voz estão chegando ao seu universo.</p>
              <button className="button subtle" onClick={() => openDialog("voice")}>
                <Volume2 size={16} />
                Conhecer as salas
              </button>
            </section>
            <section className="mascot-card glass">
              <div className="mascot-card-stars" aria-hidden="true">
                · &nbsp; ✧ &nbsp; ·
              </div>
              <Mascot reduced={preferences.reducedMotion} />
              <h2>
                Pequeno Zuno.
                <br />
                Grandes conexões.
              </h2>
              <p>Seu companheiro de novas órbitas.</p>
              <button className="mascot-caption" onClick={() => openDialog("settings")}>
                <Palette size={13} />
                Deixe esse universo com a sua cara
              </button>
            </section>
            <footer className="side-footer">
              <span>feito para estar junto.</span>
              <span>zuno © 2026</span>
            </footer>
          </aside>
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
                space: "Um espaço com a sua cara",
                channel: "Uma nova conversa",
                settings: "Do seu jeito",
                search: "Encontre no seu universo",
                notifications: "Suas novidades",
                voice: "Uma sala para estar junto",
                members: community.name,
                about: "Bem-vindo ao Zuno",
              }[dialog]
            }
            onClose={() => setDialog(null)}
            wide={dialog === "search"}
          >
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
                  Prévia local: o espaço será salvo apenas neste navegador.
                </p>
                <button type="submit" className="button primary">
                  {dialog === "space" ? "Criar meu espaço" : "Criar canal"}
                  <Plus size={17} />
                </button>
              </form>
            )}
            {dialog === "settings" && (
              <form
                className="form-stack"
                onSubmit={(e) => {
                  e.preventDefault();
                  const name = draftPreferences.name.trim();
                  if (name.length < 2) {
                    setFormError("Seu nome precisa de pelo menos 2 caracteres.");
                    return;
                  }
                  update((s) => ({ ...s, preferences: { ...draftPreferences, name } }));
                  setDialog(null);
                  setToast("Seu universo ganhou a sua cara.");
                }}
              >
                <div className="settings-profile">
                  <Avatar index={4} size="large" />
                  <div>
                    <strong>Esse espaço também é seu.</strong>
                    <p className="muted">Escolha como você aparece por aqui.</p>
                  </div>
                </div>
                <label>
                  Seu nome
                  <input
                    value={draftPreferences.name}
                    maxLength={32}
                    onChange={(e) =>
                      setDraftPreferences({ ...draftPreferences, name: e.target.value })
                    }
                    required
                  />
                </label>
                <label>
                  O que está fazendo?
                  <input
                    value={draftPreferences.status}
                    maxLength={50}
                    onChange={(e) =>
                      setDraftPreferences({ ...draftPreferences, status: e.target.value })
                    }
                  />
                </label>
                <fieldset className="theme-field">
                  <legend>Atmosfera</legend>
                  <div className="theme-options">
                    {(
                      [
                        ["violet", "Órbita violeta"],
                        ["ocean", "Oceano azul"],
                        ["sunset", "Pôr do sol"],
                      ] as const
                    ).map(([value, label]) => (
                      <label key={value} className={`theme-choice ${value}`}>
                        <input
                          type="radio"
                          name="theme"
                          value={value}
                          checked={draftPreferences.theme === value}
                          onChange={() =>
                            setDraftPreferences({ ...draftPreferences, theme: value })
                          }
                        />
                        <span />
                        {label}
                      </label>
                    ))}
                  </div>
                </fieldset>
                <label className="toggle-label">
                  <span>
                    Reduzir movimento<small>Desativa o fundo animado e o parallax.</small>
                  </span>
                  <input
                    type="checkbox"
                    checked={draftPreferences.reducedMotion}
                    onChange={(e) =>
                      setDraftPreferences({ ...draftPreferences, reducedMotion: e.target.checked })
                    }
                  />
                </label>
                <label className="toggle-label">
                  <span>
                    Mensagens compactas<small>Mais conversa no mesmo espaço.</small>
                  </span>
                  <input
                    type="checkbox"
                    checked={draftPreferences.compact}
                    onChange={(e) =>
                      setDraftPreferences({ ...draftPreferences, compact: e.target.checked })
                    }
                  />
                </label>
                {formError && (
                  <p role="alert" className="form-error">
                    {formError}
                  </p>
                )}
                <button className="button primary" type="submit">
                  Salvar preferências
                  <Check size={17} />
                </button>
              </form>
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
              <div className="form-stack">
                <div className="notification-item">
                  <span className="notice-icon">
                    <Sparkles size={22} />
                  </span>
                  <div>
                    <strong>Seu universo começa aqui.</strong>
                    <p>Explore as comunidades, crie seu espaço e dê um oi no canal geral.</p>
                    <small>Boas-vindas ao protótipo</small>
                  </div>
                </div>
                <div className="notification-item">
                  <span className="notice-icon green">
                    <ShieldCheck size={22} />
                  </span>
                  <div>
                    <strong>Você está numa prévia local.</strong>
                    <p>
                      As mensagens são salvas neste navegador. Outros usuários ainda não recebem o
                      que você enviar.
                    </p>
                  </div>
                </div>
                <button
                  className="button primary"
                  onClick={() => {
                    setView("explore");
                    setDialog(null);
                  }}
                >
                  Explorar comunidades
                  <Compass size={17} />
                </button>
              </div>
            )}
            {dialog === "voice" && (
              <div className="voice-preview">
                <div className="voice-preview-orb">
                  <Headphones size={40} />
                </div>
                <h3>A conversa também vai ganhar voz.</h3>
                <p>
                  Esta primeira versão apresenta o visual das salas. Chamadas de áudio, microfone e
                  conexão com outras pessoas ainda não estão disponíveis.
                </p>
                <div className="voice-preview-members">
                  <Avatar index={0} />
                  <Avatar index={1} />
                  <Avatar index={3} />
                </div>
                <div className="voice-controls">
                  <span>
                    <MicOff size={20} />
                  </span>
                  <span>
                    <Headphones size={20} />
                  </span>
                </div>
                <span className="form-note">
                  Prévia visual · nenhum microfone está sendo capturado
                </span>
                <button className="button primary" onClick={() => setDialog(null)}>
                  Continuar no chat
                </button>
              </div>
            )}
            {dialog === "members" && (
              <div className="form-stack">
                <p className="muted">{community.description}</p>
                <div className="member-modal-list">
                  {members.map((member) => (
                    <div className="member-row" key={member.name}>
                      <Avatar index={member.avatar} online />
                      <span>
                        <strong>{member.name}</strong>
                        <small>{member.status}</small>
                      </span>
                      {member.role && <span className="mod-tag">MOD</span>}
                    </div>
                  ))}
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
                  Perfis ilustrativos para demonstrar a interface. Presença e membros reais serão
                  conectados ao backend.
                </p>
              </div>
            )}
            {dialog === "about" && (
              <div className="form-stack about-dialog">
                <Brand />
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
