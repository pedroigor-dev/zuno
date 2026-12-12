export type CommunityAsset = { id: string; name: string; kind: string; animated: boolean };
export type CommunityRole = { id: string; name: string; color: string; permissions: string[] };
export type Channel = {
  id: string;
  name: string;
  description: string;
  private?: boolean;
  guests?: boolean;
  allowedRoleIds?: string[];
};
export type Community = {
  shared?: boolean;
  permissions?: string[];
  roles?: CommunityRole[];
  assignments?: { role_id: string; user_id: string }[];
  icon?: CommunityAsset | null;
  banner?: CommunityAsset | null;
  emojis?: CommunityAsset[];
  ownerId?: string;
  participants?: {
    id: string;
    name: string;
    avatar: import("../../shared/studio").ProfileAvatar | null;
  }[];
  id: string;
  name: string;
  initials: string;
  category: string;
  description: string;
  color: string;
  members: string;
  channels: Channel[];
};
export type Message = {
  userId?: string;
  profileAvatar?: import("../../shared/studio").ProfileAvatar | null;
  createdAt?: string;
  id: string;
  author: string;
  avatar: number;
  content: string;
  time: string;
  own?: boolean;
  image?: string;
  attachment?: CommunityAsset;
  reply?: string;
  reactions: Record<string, { count: number; selected: boolean }>;
};
export type Preferences = {
  name: string;
  status: string;
  reducedMotion: boolean;
  effects: "balanced" | "full" | "minimal";
  compact: boolean;
  theme: "violet" | "ocean" | "sunset";
  appearance: "dark" | "light" | "system";
  fontSize: number;
  sounds: boolean;
  soundVolume: number;
  soundRooms: boolean;
  soundMessages: boolean;
  soundActions: boolean;
  quiet: boolean;
};
export type Workspace = {
  version: 1;
  communities: Community[];
  joined: string[];
  messages: Record<string, Message[]>;
  preferences: Preferences;
};

export const personalWorkspace: Community = {
  id: "personal",
  name: "Sua bancada",
  initials: "",
  category: "Pessoal",
  description: "Suas notas locais e seu acesso ao Studio.",
  color: "violet",
  members: "",
  channels: [
    {
      id: "personal-notes",
      name: "notas",
      description:
        "Anotações privadas deste navegador. Convide pessoas pelo Studio para colaborar.",
    },
  ],
};
const demoIds = new Set(["orbita", "dev", "after", "lofi", "estudo"]);
const demoMessageIds = new Set([
  "seed-1",
  "seed-2",
  "seed-3",
  "intro-1",
  "inspo-1",
  "project-1",
  "dev-1",
]);
const demoChannels = new Set([
  "geral",
  "apresentacoes",
  "inspiracoes",
  "projetos",
  "dev-geral",
  "frontend",
  "backend",
  "after-geral",
  "lofi-geral",
  "estudo-geral",
]);

export function removeDemoData(value: Workspace, preserve: string[] = []): Workspace {
  const messages = Object.fromEntries(
    Object.entries(value.messages).map(([id, list]) => [
      id,
      list.filter((m) => !demoMessageIds.has(m.id)),
    ]),
  );
  const communities = value.communities
    .filter(
      (c) =>
        !demoIds.has(c.id) ||
        preserve.includes(c.id) ||
        c.channels.some((ch) => !demoChannels.has(ch.id) || messages[ch.id]?.length),
    )
    .map((c) =>
      demoIds.has(c.id)
        ? {
            ...c,
            name: "Meu espaço",
            initials: "ME",
            description: "Seu trabalho preservado da versão anterior.",
            members: "",
          }
        : c,
    );
  return {
    ...value,
    communities,
    joined: value.joined.filter((id) => communities.some((c) => c.id === id)),
    messages,
  };
}

export const initialWorkspace: Workspace = {
  version: 1,
  communities: [],
  joined: [],
  preferences: {
    name: "",
    status: "Criando algo novo",
    reducedMotion: false,
    effects: "balanced",
    compact: false,
    theme: "violet",
    appearance: "dark",
    fontSize: 16,
    sounds: true,
    soundVolume: 25,
    soundRooms: true,
    soundMessages: true,
    soundActions: true,
    quiet: false,
  },
  messages: {},
};

export function toggleReaction(messages: Message[], id: string, emoji: string): Message[] {
  return messages.map((message) => {
    if (message.id !== id) return message;
    const reaction = message.reactions[emoji] ?? { count: 0, selected: false };
    const next = {
      count: reaction.count + (reaction.selected ? -1 : 1),
      selected: !reaction.selected,
    };
    const reactions = { ...message.reactions, [emoji]: next };
    if (next.count === 0) delete reactions[emoji];
    return { ...message, reactions };
  });
}

export function normalizeChannel(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/[\s-]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 32);
}

export function decodeWorkspace(raw: string, preserveCommunities: string[] = []): Workspace | null {
  try {
    const value = JSON.parse(raw) as Workspace;
    if (
      value.version !== 1 ||
      !Array.isArray(value.communities) ||
      !Array.isArray(value.joined) ||
      !value.messages ||
      !value.preferences
    )
      return null;
    if (
      !value.communities.every(
        (c) =>
          typeof c.id === "string" &&
          typeof c.name === "string" &&
          Array.isArray(c.channels) &&
          c.channels.length > 0 &&
          c.channels.every((ch) => typeof ch.id === "string" && typeof ch.name === "string"),
      )
    )
      return null;
    if (
      !Object.values(value.messages).every(
        (items) =>
          Array.isArray(items) &&
          items.every(
            (m) =>
              typeof m.id === "string" &&
              typeof m.content === "string" &&
              typeof m.author === "string" &&
              typeof m.time === "string" &&
              m.reactions &&
              typeof m.reactions === "object",
          ),
      )
    )
      return null;
    if (
      typeof value.preferences.name !== "string" ||
      !["violet", "ocean", "sunset"].includes(value.preferences.theme)
    )
      return null;
    const prefs = { ...initialWorkspace.preferences, ...value.preferences };
    if (!["balanced", "full", "minimal"].includes(prefs.effects)) prefs.effects = "balanced";
    if (!["dark", "light", "system"].includes(prefs.appearance)) prefs.appearance = "dark";
    prefs.fontSize = Number.isFinite(prefs.fontSize)
      ? Math.max(14, Math.min(20, prefs.fontSize))
      : 16;
    prefs.soundVolume = Number.isFinite(prefs.soundVolume)
      ? Math.max(0, Math.min(100, prefs.soundVolume))
      : 25;
    for (const key of [
      "sounds",
      "soundRooms",
      "soundMessages",
      "soundActions",
      "quiet",
      "compact",
      "reducedMotion",
    ] as const) {
      if (typeof prefs[key] !== "boolean") prefs[key] = initialWorkspace.preferences[key];
    }
    return removeDemoData({ ...value, preferences: prefs }, preserveCommunities);
  } catch {
    return null;
  }
}
