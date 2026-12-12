"use client";
import { Modal } from "./modal";
import { SettingsNavigation } from "./settings-navigation";
import { MediaReview } from "./media-review";
import { useEffect, useRef, useState } from "react";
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
  kickMembers: "Expulsar membros",
  banMembers: "Banir membros e remover banimentos",
};
const tabs = [
  { id: "overview", name: "Visão geral", Icon: Settings },
  { id: "roles", name: "Cargos", Icon: Shield },
  { id: "members", name: "Membros", Icon: Users },
  { id: "bans", name: "Banimentos", Icon: Shield },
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
  const [confirmation, setConfirmation] = useState<{
    title: string;
    action: string;
    work: () => Promise<unknown>;
  }>();
  function ask(title: string, action: string, work: () => Promise<unknown>) {
    setConfirmation({ title, action, work });
  }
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
  const [bans, setBans] = useState<
    { user_id: string; name: string; reason: string; created_at: string }[]
  >([]);
  const [moderation, setModeration] = useState<{
    id: string;
    name: string;
    action: "kick" | "ban";
  } | null>(null);
  const [reason, setReason] = useState("");
  const can = (permission: string) => !!c.permissions?.includes(permission);
  const content = useRef<HTMLElement>(null);
  const [memberQuery, setMemberQuery] = useState("");
  const [upload, setUpload] = useState<{ file: File; kind: "banner" | "icon" | "emoji" }>();
  const [reload, setReload] = useState(0);
  useEffect(() => {
    if (content.current) content.current.scrollTop = 0;
    setModeration(null);
  }, [tab]);
  useEffect(() => {
    let current = true;
    async function load() {
      if (tab === "media" && can("manageCommunity")) {
        const data = await communityRequest(`/${c.id}/assets`);
        if (current) setAssets(data);
      }
      if (tab === "invites" && can("inviteMembers")) {
        const data = await communityRequest(`/${c.id}/invites`);
        if (current) setInvites(data);
      }
      if (tab === "bans" && can("banMembers")) {
        const data = await communityRequest(`/${c.id}/bans`);
        if (current) setBans(data);
      }
    }
    void load().catch((e) => {
      if (current) setError(e.message);
    });
    return () => {
      current = false;
    };
  }, [c.id, tab, reload, c.permissions?.join(",")]);
  async function run(work: () => Promise<unknown>, text = "Alterações salvas.") {
    if (busy) return;
    setBusy(true);
    setError("");
    setSuccess("");
    try {
      await work();
      await onRefresh();
      setReload((x) => x + 1);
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
      {confirmation && (
        <Modal title={confirmation.title} onClose={() => setConfirmation(undefined)}>
          <div className="community-actions-row">
            <button
              className="button subtle"
              type="button"
              onClick={() => setConfirmation(undefined)}
            >
              Cancelar
            </button>
            <button
              className="button danger"
              type="button"
              onClick={() => {
                setConfirmation(undefined);
                void run(confirmation.work);
              }}
            >
              {confirmation.action}
            </button>
          </div>
        </Modal>
      )}
      <SettingsNavigation
        label="Configurações da comunidade"
        active={tab}
        select={(id) => {
          if (!busy) {
            setTab(id);
            setError("");
            setSuccess("");
          }
        }}
        identity={
          <>
            {c.icon && <CommunityImage asset={c.icon} alt="" />}
            <strong>{c.name}</strong>
          </>
        }
        items={[
          "overview",
          "channels",
          "emoji",
          "roles",
          "members",
          "invites",
          "bans",
          "media",
        ].map((id, i) => ({
          ...tabs.find((t) => t.id === id)!,
          group: i < 3 ? "Comunidade" : i < 6 ? "Pessoas" : "Administração",
          keywords: (
            {
              overview: "nome descrição ícone capa banner",
              roles: "permissões",
              members: "expulsar banir",
              media: "arquivos",
            } as Record<string, string>
          )[id],
        }))}
      />
      <section ref={content} className="community-settings-content">
        {upload && (
          <MediaReview
            {...upload}
            name={c.name}
            cancel={() => setUpload(undefined)}
            apply={() => {
              setUpload(undefined);
              void run(async () => {
                await uploadCommunityMedia(
                  c.id,
                  upload.kind,
                  upload.file,
                  upload.kind === "emoji" ? emojiName : upload.file.name,
                );
                if (upload.kind === "emoji") setEmojiName("");
              }, "Imagem salva.");
            }}
          />
        )}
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
                  <strong>{name || c.name}</strong>
                </div>
              </div>
              <form
                className="form-stack"
                onSubmit={(e) => {
                  e.preventDefault();
                  void run(async () => {
                    await request("/settings", "PATCH", {
                      name: name.trim(),
                      description: description.trim(),
                    });
                    setName(name.trim());
                    setDescription(description.trim());
                  });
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
                {can("manageCommunity") && (name !== c.name || description !== c.description) && (
                  <div className="community-actions-row">
                    <button
                      type="button"
                      className="button subtle"
                      onClick={() => {
                        setName(c.name);
                        setDescription(c.description);
                        setError("");
                      }}
                    >
                      Redefinir
                    </button>
                    <button className="button primary">Salvar comunidade</button>
                  </div>
                )}
              </form>
              {can("manageCommunity") && (
                <div className="community-upload-grid">
                  {(["icon", "banner"] as const).map((kind) => (
                    <div key={kind} className="community-upload">
                      <label>
                        <ImagePlus size={24} />
                        <strong>{kind === "icon" ? "Trocar ícone" : "Trocar capa"}</strong>
                        <small>
                          {kind === "banner" ? "960 × 540 recomendado" : "Imagem quadrada"} · até 5
                          MB
                        </small>
                        <input
                          aria-label={kind === "icon" ? "Enviar ícone" : "Enviar capa"}
                          type="file"
                          accept="image/png,image/jpeg,image/webp,image/gif"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            e.target.value = "";
                            if (file) setUpload({ file, kind });
                          }}
                        />
                      </label>{" "}
                      {c[kind] && (
                        <button
                          className="button danger"
                          type="button"
                          onClick={() =>
                            ask(
                              kind === "banner" ? "Remover a capa?" : "Remover o ícone?",
                              "Remover",
                              () => request(`/assets/${c[kind]!.id}`, "DELETE"),
                            )
                          }
                        >
                          Remover
                        </button>
                      )}
                    </div>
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
                Cargos concedem ações adicionais e acesso aos canais privados selecionados. Só o
                dono cria e atribui cargos. Apenas o dono pode expulsar ou banir outro moderador.
              </p>
              <div className="community-role-list">
                {(c.roles || []).map((r) => (
                  <button
                    key={r.id}
                    disabled={!owner}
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
                          ask(
                            `Excluir o cargo ${role.name} de todos os membros?`,
                            "Excluir cargo",
                            async () => {
                              await request(`/roles/${role.id}`, "DELETE");
                              setRole({ id: "", name: "", color: "#a855f7", permissions: [] });
                            },
                          );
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
              <input
                className="member-filter"
                type="search"
                aria-label="Buscar membros"
                placeholder="Buscar membros"
                value={memberQuery}
                onChange={(e) => setMemberQuery(e.target.value)}
              />
              {!c.participants?.some((m) =>
                m.name.toLowerCase().includes(memberQuery.trim().toLowerCase()),
              ) && <p>Nenhum membro encontrado.</p>}
              {c.participants
                ?.filter((m) => m.name.toLowerCase().includes(memberQuery.trim().toLowerCase()))
                .map((m) => (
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
                    {m.id !== c.ownerId &&
                      m.id !== userId &&
                      (owner ||
                        !(c.roles || []).some(
                          (r) =>
                            r.permissions.some((p) => p === "kickMembers" || p === "banMembers") &&
                            c.assignments?.some((a) => a.user_id === m.id && a.role_id === r.id),
                        )) && (
                        <div className="community-actions-row">
                          {can("kickMembers") && (
                            <button
                              className="button danger"
                              onClick={() => {
                                setSuccess("");
                                setModeration({ id: m.id, name: m.name, action: "kick" });
                                setReason("");
                              }}
                            >
                              Expulsar {m.name}
                            </button>
                          )}
                          {can("banMembers") && (
                            <button
                              className="button danger"
                              onClick={() => {
                                setSuccess("");
                                setModeration({ id: m.id, name: m.name, action: "ban" });
                                setReason("");
                              }}
                            >
                              Banir {m.name}
                            </button>
                          )}
                        </div>
                      )}
                  </article>
                ))}
              {moderation && (
                <form
                  className="form-stack community-moderation-confirm"
                  onSubmit={(e) => {
                    e.preventDefault();
                    void run(
                      async () => {
                        await request(`/members/${moderation.id}/moderate`, "POST", {
                          action: moderation.action,
                          reason,
                        });
                        setModeration(null);
                      },
                      moderation.action === "ban" ? "Membro banido." : "Membro expulso.",
                    );
                  }}
                >
                  <h4>
                    {moderation.action === "ban" ? "Banir" : "Expulsar"} {moderation.name}?
                  </h4>
                  <p>
                    {moderation.action === "ban"
                      ? "O acesso será encerrado e convites ficarão bloqueados até você remover o banimento."
                      : "O acesso será encerrado. A pessoa poderá voltar usando um convite, sem recuperar os cargos anteriores."}{" "}
                    O histórico de mensagens será preservado.
                  </p>
                  <label>
                    Motivo (opcional)
                    <input
                      autoFocus
                      maxLength={300}
                      value={reason}
                      onChange={(e) => setReason(e.target.value)}
                    />
                  </label>
                  <div className="community-actions-row">
                    <button className="button danger">
                      Confirmar {moderation.action === "ban" ? "banimento" : "expulsão"}
                    </button>
                    <button type="button" className="button" onClick={() => setModeration(null)}>
                      Cancelar
                    </button>
                  </div>
                </form>
              )}
            </div>
          )}
          {tab === "bans" &&
            (can("banMembers") ? (
              <>
                <p>
                  Remover um banimento permite entrar com um convite novamente. Não restaura cargos
                  nem adiciona a pessoa automaticamente.
                </p>
                {!bans.length && <p>Nenhum banimento nesta comunidade.</p>}
                {bans.map((b) => (
                  <article className="community-ban" key={b.user_id}>
                    <strong>{b.name}</strong>
                    <p>{b.reason || "Sem motivo informado."}</p>
                    <small>{new Date(b.created_at).toLocaleDateString("pt-BR")}</small>
                    <button
                      className="button"
                      onClick={() =>
                        void run(
                          () => request(`/bans/${b.user_id}`, "DELETE"),
                          "Banimento removido.",
                        )
                      }
                    >
                      Remover banimento de {b.name}
                    </button>
                  </article>
                ))}
              </>
            ) : (
              <p>Seu cargo não permite consultar ou remover banimentos.</p>
            ))}
          {tab === "channels" && (
            <>
              <div className="community-role-list">
                {c.channels.map((ch) => (
                  <button
                    disabled={!can("manageChannels")}
                    className={channel?.id === ch.id ? "active" : ""}
                    key={ch.id}
                    onClick={() => setChannel({ ...ch })}
                  >
                    {ch.private ? "🔒" : "#"} {ch.name}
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
                          {
                            name: channel.name,
                            description: channel.description,
                            private: !!channel.private,
                            guests: !channel.private && !!channel.guests,
                            allowedRoleIds: channel.allowedRoleIds || [],
                          },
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
                      <label className="community-check">
                        <input
                          type="checkbox"
                          checked={!!channel.private}
                          onChange={(e) => setChannel({ ...channel, private: e.target.checked })}
                        />
                        Canal privado por cargo
                      </label>
                      {!channel.private && (
                        <label className="community-check">
                          <input
                            type="checkbox"
                            checked={!!channel.guests}
                            onChange={(e) => setChannel({ ...channel, guests: e.target.checked })}
                          />
                          Abrir na Zuno Central. Visitantes poderão ler as novas mensagens e
                          participar.
                        </label>
                      )}
                      {channel.private && (
                        <div className="form-stack">
                          <p className="muted">
                            O dono e quem gerencia canais têm acesso. Selecione os demais cargos que
                            podem ver e conversar neste canal.
                          </p>
                          {(c.roles || []).map((r) => (
                            <label className="community-check" key={r.id}>
                              <input
                                type="checkbox"
                                checked={channel.allowedRoleIds?.includes(r.id) || false}
                                onChange={(e) =>
                                  setChannel({
                                    ...channel,
                                    allowedRoleIds: e.target.checked
                                      ? [...(channel.allowedRoleIds || []), r.id]
                                      : channel.allowedRoleIds?.filter((id) => id !== r.id),
                                  })
                                }
                              />
                              {r.name}
                            </label>
                          ))}
                          {!c.roles?.length && (
                            <p>Crie um cargo na aba Cargos para conceder acesso.</p>
                          )}
                        </div>
                      )}
                      <div className="community-actions-row">
                        <button className="button primary">Salvar canal</button>
                        {channel.id && (
                          <button
                            type="button"
                            className="button danger"
                            onClick={() => {
                              ask(
                                `Excluir #${channel.name} e todas as mensagens?`,
                                "Excluir canal",
                                async () => {
                                  await request(`/channels/${channel.id}`, "DELETE");
                                  setChannel(null);
                                },
                              );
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
                Canais públicos aparecem para todos; privados somente para cargos autorizados, dono
                e gerentes de canais. As duas salas de voz continuam no Studio.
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
                      <button
                        onClick={() =>
                          ask(`Remover :${e.name}:?`, "Remover emoji", () =>
                            request(`/assets/${e.id}`, "DELETE"),
                          )
                        }
                      >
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
                        if (f) setUpload({ file: f, kind: "emoji" });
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
                    disabled={!invites.length}
                    className="button danger"
                    onClick={() => {
                      ask(
                        "Invalidar todos os convites da comunidade?",
                        "Revogar convites",
                        async () => {
                          await request("/invites", "DELETE");
                          setInvite("");
                        },
                      );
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
              <p>Até 100 MB ou 500 arquivos por comunidade, com até 5 MB por upload.</p>
              <p className="muted">
                Ícones, capas, emojis e anexos que não estão ligados a mensagens. Exclua uma
                mensagem primeiro para liberar seu anexo aqui.
              </p>
              {can("manageCommunity") ? (
                assets.map((a) => (
                  <div className="community-asset-row" key={a.id}>
                    <span>
                      {a.name}
                      <small>
                        {(
                          {
                            icon: "Ícone",
                            banner: "Capa",
                            attachment: "Anexo",
                            emoji: "Emoji",
                          } as Record<string, string>
                        )[a.kind] || a.kind}{" "}
                        · {a.bytes < 1024 ? `${a.bytes} B` : `${Math.round(a.bytes / 1024)} KB`}
                      </small>
                    </span>
                    <button
                      className="button"
                      onClick={() => {
                        ask(`Remover ${a.name}?`, "Remover arquivo", () =>
                          request(`/assets/${a.id}`, "DELETE"),
                        );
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
        <div className="community-feedback">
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
        </div>{" "}
      </section>
    </div>
  );
}
