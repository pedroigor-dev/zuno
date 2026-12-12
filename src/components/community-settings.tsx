"use client";
import { useEffect, useState } from "react";
import { ImagePlus, Shield, Users, Hash, Smile, Link, Folder, Settings } from "lucide-react";
import type { Community, CommunityRole, Channel } from "@/lib/model";
import { communityRequest, uploadCommunityMedia } from "@/lib/community-client";
import { CommunityImage } from "./community-media";
import { ParticipantAvatar } from "./participant-avatar";

const permissionLabels: Record<string, string> = {
  manageCommunity: "Editar comunidade e mídia",
  manageChannels: "Criar, editar e excluir canais",
  inviteMembers: "Criar e revogar convites",
  manageMessages: "Excluir mensagens de outros membros",
  manageEmojis: "Adicionar emojis da comunidade",
};
const tabs = [
  { id: "overview", name: "Visão geral", Icon: Settings },
  { id: "roles", name: "Cargos", Icon: Shield },
  { id: "members", name: "Membros", Icon: Users },
  { id: "channels", name: "Canais", Icon: Hash },
  { id: "emoji", name: "Emojis", Icon: Smile },
  { id: "invites", name: "Convites", Icon: Link },
  { id: "media", name: "Armazenamento", Icon: Folder },
];
export function CommunitySettings({
  community: c,
  userId,
  onRefresh,
}: {
  community: Community;
  userId?: string;
  onRefresh: () => Promise<unknown>;
}) {
  const [tab, setTab] = useState("overview"),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [success, setSuccess] = useState("");
  const [name, setName] = useState(c.name),
    [description, setDescription] = useState(c.description);
  const [role, setRole] = useState<CommunityRole>({
    id: "",
    name: "",
    color: "#a855f7",
    permissions: [],
  });
  const [channel, setChannel] = useState<Channel | null>(null),
    [emojiName, setEmojiName] = useState("");
  const [assets, setAssets] = useState<{ id: string; name: string; kind: string; bytes: number }[]>(
      [],
    ),
    [invites, setInvites] = useState<{ expires: number; uses: number }[]>([]),
    [invite, setInvite] = useState("");
  const owner = c.ownerId === userId;
  const can = (permission: string) => !!c.permissions?.includes(permission);
  async function load() {
    if (can("manageCommunity")) setAssets(await communityRequest(`/${c.id}/assets`));
    if (can("inviteMembers")) setInvites(await communityRequest(`/${c.id}/invites`));
  }
  useEffect(() => {
    void load().catch((e) => setError(e.message));
  }, [c.id, tab]);
  async function run(work: () => Promise<unknown>, text = "Alterações salvas.") {
    if (busy) return;
    setBusy(true);
    setError("");
    setSuccess("");
    try {
      await work();
      await onRefresh();
      await load();
      setSuccess(text);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  const request = (path: string, method: string, body?: unknown) =>
    communityRequest(`/${c.id}${path}`, method, body);
  return (
    <div className="community-settings">
      <nav aria-label="Configurações da comunidade">
        {tabs.map(({ id, name, Icon }) => (
          <button
            key={id}
            className={tab === id ? "active" : ""}
            aria-current={tab === id ? "page" : undefined}
            onClick={() => {
              setTab(id);
              setError("");
              setSuccess("");
            }}
          >
            <Icon size={17} />
            {name}
          </button>
        ))}
        <p>
          A sua comunidade.
          <br />O seu jeito de criar.
        </p>
      </nav>
      <section className="community-settings-content">
        <div className="community-section-heading">
          <span className="eyebrow">{c.name}</span>
          <h3>{tabs.find((t) => t.id === tab)?.name}</h3>
        </div>
        <fieldset disabled={busy} className="community-fields">
          {tab === "overview" && (
            <>
              <div className="community-brand-preview">
                {c.banner ? (
                  <CommunityImage asset={c.banner} alt="Capa da comunidade" />
                ) : (
                  <div className="community-cover-placeholder" />
                )}
                <div className="community-brand-caption">
                  {c.icon && <CommunityImage asset={c.icon} alt="Ícone" />}
                  <strong>{c.name}</strong>
                </div>
              </div>
              <form
                className="form-stack"
                onSubmit={(e) => {
                  e.preventDefault();
                  void run(() => request("/settings", "PATCH", { name, description }));
                }}
              >
                <label>
                  Nome da comunidade
                  <input
                    required
                    minLength={3}
                    maxLength={40}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    disabled={!can("manageCommunity")}
                  />
                </label>
                <label>
                  Descrição
                  <textarea
                    maxLength={140}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    disabled={!can("manageCommunity")}
                  />
                </label>
                {can("manageCommunity") && (
                  <button className="button primary">Salvar comunidade</button>
                )}
              </form>
              {can("manageCommunity") && (
                <div className="community-upload-grid">
                  {(["icon", "banner"] as const).map((kind) => (
                    <label key={kind} className="community-upload">
                      <ImagePlus size={24} />
                      <strong>{kind === "icon" ? "Trocar ícone" : "Trocar capa"}</strong>
                      <small>Imagem ou GIF · até 5 MB</small>
                      <input
                        aria-label={kind === "icon" ? "Enviar ícone" : "Enviar capa"}
                        type="file"
                        accept="image/png,image/jpeg,image/webp,image/gif"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          e.target.value = "";
                          if (file) void run(() => uploadCommunityMedia(c.id, kind, file));
                        }}
                      />
                      {c[kind] && (
                        <button
                          type="button"
                          onClick={() =>
                            void run(() => request(`/assets/${c[kind]!.id}`, "DELETE"))
                          }
                        >
                          Remover
                        </button>
                      )}
                    </label>
                  ))}
                </div>
              )}
              <p className="muted">
                GIFs animam ao passar o mouse ou tocar. Movimento reduzido mantém a imagem estática.
              </p>
            </>
          )}
          {tab === "roles" && (
            <>
              <p className="muted">
                Todos podem conversar, enviar imagens e entrar no Studio. Cargos concedem ações
                adicionais. Só o dono cria e atribui cargos.
              </p>
              <div className="community-role-list">
                {(c.roles || []).map((r) => (
                  <button
                    key={r.id}
                    onClick={() => setRole({ ...r })}
                    className={role.id === r.id ? "active" : ""}
                  >
                    <i style={{ background: r.color }} />
                    {r.name}
                  </button>
                ))}
              </div>
              {owner ? (
                <form
                  className="form-stack"
                  onSubmit={(e) => {
                    e.preventDefault();
                    void run(async () => {
                      await request(
                        role.id ? `/roles/${role.id}` : "/roles",
                        role.id ? "PATCH" : "POST",
                        { name: role.name, color: role.color, permissions: role.permissions },
                      );
                      setRole({ id: "", name: "", color: "#a855f7", permissions: [] });
                    });
                  }}
                >
                  <label>
                    Nome do cargo
                    <input
                      required
                      minLength={2}
                      maxLength={32}
                      value={role.name}
                      onChange={(e) => setRole({ ...role, name: e.target.value })}
                    />
                  </label>
                  <label>
                    Cor do cargo
                    <input
                      type="color"
                      value={role.color}
                      onChange={(e) => setRole({ ...role, color: e.target.value })}
                    />
                  </label>
                  {Object.entries(permissionLabels).map(([key, label]) => (
                    <label className="community-check" key={key}>
                      <input
                        type="checkbox"
                        checked={role.permissions.includes(key)}
                        onChange={(e) =>
                          setRole({
                            ...role,
                            permissions: e.target.checked
                              ? [...role.permissions, key]
                              : role.permissions.filter((p) => p !== key),
                          })
                        }
                      />
                      {label}
                    </label>
                  ))}
                  <div className="community-actions-row">
                    <button className="button primary">
                      {role.id ? "Salvar cargo" : "Criar cargo"}
                    </button>
                    <button
                      type="button"
                      className="button"
                      onClick={() =>
                        setRole({ id: "", name: "", color: "#a855f7", permissions: [] })
                      }
                    >
                      Novo cargo
                    </button>
                    {role.id && (
                      <button
                        className="button danger"
                        type="button"
                        onClick={() => {
                          if (confirm("Excluir este cargo de todos os membros?"))
                            void run(async () => {
                              await request(`/roles/${role.id}`, "DELETE");
                              setRole({ id: "", name: "", color: "#a855f7", permissions: [] });
                            });
                        }}
                      >
                        Excluir
                      </button>
                    )}
                  </div>
                </form>
              ) : (
                <p>
                  Seu acesso:{" "}
                  {(c.permissions || []).map((p) => permissionLabels[p]).join(", ") || "Membro"}
                </p>
              )}
            </>
          )}
          {tab === "members" && (
            <div className="community-member-list">
              {c.participants?.map((m) => (
                <article key={m.id}>
                  <div className="community-member-heading">
                    <ParticipantAvatar name={m.name} avatar={m.avatar} />
                    <strong>{m.name}</strong>
                    {m.id === c.ownerId && <span className="role-badge">Dono</span>}
                  </div>
                  <div className="community-role-list">
                    {c.roles?.map((r) => {
                      const selected =
                        c.assignments?.some((a) => a.role_id === r.id && a.user_id === m.id) ||
                        false;
                      return (
                        <label key={r.id} className="community-check">
                          <input
                            type="checkbox"
                            disabled={!owner || m.id === c.ownerId}
                            checked={selected}
                            onChange={(e) =>
                              void run(() =>
                                request(`/members/${m.id}/roles`, "PATCH", {
                                  roles: e.target.checked
                                    ? [
                                        ...(c.assignments || [])
                                          .filter((a) => a.user_id === m.id)
                                          .map((a) => a.role_id),
                                        r.id,
                                      ]
                                    : (c.assignments || [])
                                        .filter((a) => a.user_id === m.id && a.role_id !== r.id)
                                        .map((a) => a.role_id),
                                }),
                              )
                            }
                          />
                          <span style={{ color: r.color }}>{r.name}</span>
                        </label>
                      );
                    })}
                  </div>
                </article>
              ))}
            </div>
          )}
          {tab === "channels" && (
            <>
              <div className="community-role-list">
                {c.channels.map((ch) => (
                  <button key={ch.id} onClick={() => setChannel({ ...ch })}>
                    # {ch.name}
                  </button>
                ))}
              </div>
              {can("manageChannels") && (
                <form
                  className="form-stack"
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (channel)
                      void run(async () => {
                        await request(
                          channel.id ? `/channels/${channel.id}` : "/channels",
                          channel.id ? "PATCH" : "POST",
                          { name: channel.name, description: channel.description },
                        );
                        setChannel(null);
                      });
                  }}
                >
                  <button
                    type="button"
                    className="button"
                    onClick={() => setChannel({ id: "", name: "", description: "" })}
                  >
                    Novo canal de texto
                  </button>
                  {channel && (
                    <>
                      <label>
                        Nome do canal
                        <input
                          required
                          pattern="[a-z0-9]+(-[a-z0-9]+)*"
                          maxLength={32}
                          value={channel.name}
                          onChange={(e) => setChannel({ ...channel, name: e.target.value })}
                        />
                      </label>
                      <label>
                        Descrição
                        <input
                          maxLength={140}
                          value={channel.description}
                          onChange={(e) => setChannel({ ...channel, description: e.target.value })}
                        />
                      </label>
                      <div className="community-actions-row">
                        <button className="button primary">Salvar canal</button>
                        {channel.id && (
                          <button
                            type="button"
                            className="button danger"
                            onClick={() => {
                              if (confirm("Excluir este canal e todas as suas mensagens?"))
                                void run(async () => {
                                  await request(`/channels/${channel.id}`, "DELETE");
                                  setChannel(null);
                                });
                            }}
                          >
                            Excluir canal
                          </button>
                        )}
                      </div>
                    </>
                  )}
                </form>
              )}
              <p className="muted">
                Canais de texto são compartilhados com todos os membros. As duas salas de voz
                continuam no Studio.
              </p>
            </>
          )}
          {tab === "emoji" && (
            <>
              <p>
                Monte o pacote de emojis da sua comunidade. Use <code>:nome:</code> no chat ou o
                seletor ao lado da mensagem.
              </p>
              <div className="community-custom-emojis">
                {c.emojis?.map((e) => (
                  <div key={e.id}>
                    <CommunityImage asset={e} alt={`:${e.name}:`} />
                    <small>:{e.name}:</small>
                    {can("manageCommunity") && (
                      <button onClick={() => void run(() => request(`/assets/${e.id}`, "DELETE"))}>
                        Remover
                      </button>
                    )}
                  </div>
                ))}
              </div>
              {can("manageEmojis") && (
                <div className="form-stack">
                  <label>
                    Nome do emoji
                    <input
                      placeholder="zuno_feliz"
                      value={emojiName}
                      maxLength={24}
                      onChange={(e) => setEmojiName(e.target.value.toLowerCase())}
                    />
                  </label>
                  <label className="community-upload">
                    <ImagePlus />
                    <strong>Adicionar emoji ou GIF</strong>
                    <small>2–24 letras, números ou _ · até 50 emojis</small>
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp,image/gif"
                      disabled={!/^[a-z0-9_]{2,24}$/.test(emojiName)}
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        e.target.value = "";
                        if (f)
                          void run(async () => {
                            await uploadCommunityMedia(c.id, "emoji", f, emojiName);
                            setEmojiName("");
                          });
                      }}
                    />
                  </label>
                </div>
              )}
            </>
          )}
          {tab === "invites" && (
            <>
              <p>
                Convites dão acesso ao histórico e ao Studio. Cada link vale por 7 dias ou 100
                entradas.
              </p>
              {can("inviteMembers") ? (
                <>
                  <button
                    className="button primary"
                    onClick={() =>
                      void run(async () => {
                        const result = await request("/invite", "POST");
                        setInvite(`${location.origin}/#community-invite=${result.token}`);
                      }, "Convite criado.")
                    }
                  >
                    Criar convite
                  </button>
                  {invite && (
                    <label className="form-stack">
                      Link para compartilhar
                      <input readOnly value={invite} onFocus={(e) => e.target.select()} />
                      <button
                        className="button"
                        onClick={() =>
                          void run(() => navigator.clipboard.writeText(invite), "Link copiado.")
                        }
                      >
                        Copiar link
                      </button>
                    </label>
                  )}
                  <p>{invites.length} convite(s) ativo(s)</p>
                  {invites.map((i, n) => (
                    <p key={n} className="muted">
                      Expira em {new Date(Number(i.expires)).toLocaleDateString("pt-BR")} · {i.uses}
                      /100 entradas
                    </p>
                  ))}
                  <button
                    className="button danger"
                    onClick={() => {
                      if (confirm("Invalidar todos os links de convite desta comunidade?"))
                        void run(async () => {
                          await request("/invites", "DELETE");
                          setInvite("");
                        }, "Convites revogados.");
                    }}
                  >
                    Revogar todos os convites
                  </button>
                </>
              ) : (
                <p>Peça um convite ao dono ou a um cargo autorizado.</p>
              )}
            </>
          )}
          {tab === "media" && (
            <>
              <p>
                Imagens ficam fora do banco. Limite desta versão: 100 MB ou 500 arquivos por
                comunidade, com até 5 MB por upload.
              </p>
              <p className="muted">
                Abaixo: ícones, capas, emojis e anexos que não estão ligados a mensagens. Exclua uma
                mensagem primeiro para liberar seu anexo aqui.
              </p>
              {can("manageCommunity") ? (
                assets.map((a) => (
                  <div className="community-asset-row" key={a.id}>
                    <span>
                      {a.name}
                      <small>
                        {a.kind} · {(a.bytes / 1024).toFixed(0)} KB
                      </small>
                    </span>
                    <button
                      className="button"
                      onClick={() => {
                        if (confirm(`Remover ${a.name}?`))
                          void run(() => request(`/assets/${a.id}`, "DELETE"));
                      }}
                    >
                      Remover
                    </button>
                  </div>
                ))
              ) : (
                <p>Somente cargos com acesso à edição da comunidade podem gerenciar os arquivos.</p>
              )}
            </>
          )}
        </fieldset>
        {busy && <p role="status">Salvando…</p>}
        {error && (
          <p role="alert" className="form-error">
            {error}
          </p>
        )}
        {success && (
          <p role="status" className="community-save-success">
            {success}
          </p>
        )}
      </section>
    </div>
  );
}
