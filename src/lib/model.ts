export type Channel = { id: string; name: string; description: string };
export type Community = {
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
  id: string;
  author: string;
  avatar: number;
  content: string;
  time: string;
  own?: boolean;
  image?: string;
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

export const catalog: Community[] = [
  {
    id: "orbita",
    name: "Órbita criativa",
    initials: "oc",
    category: "Criatividade",
    color: "violet",
    members: "128",
    description: "Um cantinho para trocar ideias, criar coisas e conhecer gente boa.",
    channels: [
      {
        id: "geral",
        name: "geral",
        description: "Chega mais. Toda boa ideia começa com uma conversa.",
      },
      {
        id: "apresentacoes",
        name: "apresentações",
        description: "Conta um pouco sobre você e o que gosta de criar.",
      },
      {
        id: "inspiracoes",
        name: "inspirações",
        description: "Referências, descobertas e coisas que merecem ser compartilhadas.",
      },
      {
        id: "projetos",
        name: "mostre-seu-projeto",
        description: "Seu próximo projeto favorito pode estar aqui.",
      },
    ],
  },
  {
    id: "dev",
    name: "Dev sem fronteiras",
    initials: "</>",
    category: "Tecnologia",
    color: "cyan",
    members: "256",
    description: "Código, dúvidas e projetos construídos em boa companhia.",
    channels: [
      { id: "dev-geral", name: "geral", description: "Um espaço para aprender e construir junto." },
      {
        id: "frontend",
        name: "frontend",
        description: "Interfaces, acessibilidade e aquele detalhe que faz diferença.",
      },
      {
        id: "backend",
        name: "backend",
        description: "APIs, arquitetura e o que acontece por trás das telas.",
      },
    ],
  },
  {
    id: "after",
    name: "Depois das seis",
    initials: "✳",
    category: "Jogos",
    color: "pink",
    members: "84",
    description: "Fechou o notebook do trabalho? A próxima partida começa aqui.",
    channels: [
      { id: "after-geral", name: "geral", description: "Puxa uma cadeira e conta como foi o dia." },
    ],
  },
  {
    id: "lofi",
    name: "Frequência lo-fi",
    initials: "♫",
    category: "Música",
    color: "orange",
    members: "92",
    description: "Descobertas musicais, playlists e companhia para desacelerar.",
    channels: [
      { id: "lofi-geral", name: "descobertas", description: "Qual música não sai da sua cabeça?" },
    ],
  },
  {
    id: "estudo",
    name: "Mais um capítulo",
    initials: "mc",
    category: "Estudos",
    color: "green",
    members: "67",
    description: "Uma página de cada vez. Compartilhe leituras e encontre seu ritmo.",
    channels: [
      {
        id: "estudo-geral",
        name: "sala-de-estudos",
        description: "Pequenos passos também levam longe.",
      },
    ],
  },
];

export const initialWorkspace: Workspace = {
  version: 1,
  communities: catalog,
  joined: ["orbita", "dev", "after"],
  preferences: {
    name: "Pedro Igor",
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
  messages: {
    geral: [
      {
        id: "seed-1",
        author: "Luna Martins",
        avatar: 0,
        content: "Bom dia, órbita! ✨ Tem coisa melhor que começar o dia com uma ideia nova?",
        time: "09:41",
        reactions: { "✨": { count: 4, selected: false }, "💜": { count: 2, selected: false } },
      },
      {
        id: "seed-2",
        author: "Rafa Costa",
        avatar: 1,
        content:
          "Tô explorando umas referências de interfaces espaciais. Vidro, luz e um pouquinho de caos organizado 🪐",
        time: "09:43",
        reactions: { "🔥": { count: 3, selected: false } },
      },
      {
        id: "seed-3",
        author: "Bia Oliveira",
        avatar: 2,
        content:
          "Esse é oficialmente meu novo lugar favorito da internet. Bora criar alguma coisa juntos?",
        time: "09:45",
        reactions: {},
      },
    ],
    apresentacoes: [
      {
        id: "intro-1",
        author: "Luna Martins",
        avatar: 0,
        content:
          "Oi, eu sou a Luna! Gosto de design, café e projetos que começam com ‘e se…’. Qual é a sua?",
        time: "09:12",
        reactions: {},
      },
    ],
    inspiracoes: [
      {
        id: "inspo-1",
        author: "Rafa Costa",
        avatar: 1,
        content:
          "Referência da semana: auroras, superfícies de vidro e cores que parecem sair da tela. O que tem inspirado vocês?",
        time: "10:04",
        reactions: { "🪐": { count: 3, selected: false } },
      },
    ],
    projetos: [
      {
        id: "project-1",
        author: "Bia Oliveira",
        avatar: 2,
        content:
          "Espaço aberto para mostrar seu trabalho, mesmo que ainda esteja no começo. Conta o que você está construindo!",
        time: "08:30",
        reactions: {},
      },
    ],
    "dev-geral": [
      {
        id: "dev-1",
        author: "Theo Almeida",
        avatar: 3,
        content:
          "Bem-vindo! Pode trazer aquela dúvida que você acha pequena. Alguém aqui provavelmente já passou por ela.",
        time: "10:00",
        reactions: {},
      },
    ],
  },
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

export function decodeWorkspace(raw: string): Workspace | null {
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
      !value.communities.length ||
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
    return { ...value, preferences: prefs };
  } catch {
    return null;
  }
}
