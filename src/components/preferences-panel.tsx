"use client";
import { AccountSecurity } from "./account-security";
import { LogoutButton, useStudioAuth } from "./studio/studio-auth";
import { SettingsNavigation } from "./settings-navigation";
import { useProfile } from "./profile-provider";
import { ParticipantAvatar } from "./participant-avatar";
import { ToggleSetting } from "./toggle-setting";
import { VoiceSettings } from "./voice-settings";
import { ProfilePhoto } from "./profile-provider";
import { useEffect, useState, useRef } from "react";
import { voicePreferences, type VoicePreferences } from "@/lib/voice-preferences";
import {
  ShieldCheck,
  Check,
  UserRound,
  Palette,
  Volume2,
  Mic,
  Accessibility,
  Keyboard,
  Moon,
  Sun,
  Monitor,
} from "lucide-react";
import type { Preferences } from "@/lib/model";
import { playSound, type SoundEvent } from "@/lib/sounds";

const sections = [
  ["profile", "Meu perfil", UserRound],
  ["security", "Segurança e sessões", ShieldCheck],
  ["appearance", "Aparência", Palette],
  ["sounds", "Sons e foco", Volume2],
  ["voice", "Voz", Mic],
  ["accessibility", "Acessibilidade", Accessibility],
  ["shortcuts", "Atalhos", Keyboard],
] as const;

export function PreferencesPanel({
  value,
  onChange,
  onSave,
  onTour,
  onPendingChange,
  onClearError,
  error,
}: {
  value: Preferences;
  onChange: (value: Preferences) => void;
  onSave: () => Promise<Preferences | null>;
  onTour?: () => void;
  onPendingChange: (pending: boolean) => void;
  onClearError: () => void;
  error: string;
}) {
  const { guest, requireLogin } = useStudioAuth();
  const [section, setSection] = useState<string>(guest ? "appearance" : "profile");
  const [soundNotice, setSoundNotice] = useState("");
  const [saved, setSaved] = useState(value);
  const [voice, setVoice] = useState<VoicePreferences>(() => voicePreferences.read());
  const [savedVoice, setSavedVoice] = useState(voice);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");
  const content = useRef<HTMLDivElement>(null);
  const { avatar } = useProfile();
  useEffect(() => {
    if (content.current) content.current.scrollTop = 0;
  }, [section]);
  useEffect(() => {
    if (notice && !saving)
      Array.from(
        content.current
          ?.closest("fieldset")
          ?.querySelectorAll<HTMLElement>('nav [aria-current="page"],nav input,nav select') ?? [],
      )
        .find((el) => el.offsetWidth > 0)
        ?.focus();
  }, [notice, saving]);
  const dirty =
    Object.keys(saved).some(
      (key) => value[key as keyof Preferences] !== saved[key as keyof Preferences],
    ) ||
    Object.keys(savedVoice).some(
      (key) => voice[key as keyof VoicePreferences] !== savedVoice[key as keyof VoicePreferences],
    );
  useEffect(() => {
    if (dirty) setNotice("");
  }, [dirty]);
  useEffect(() => {
    onPendingChange(dirty || saving);
    return () => onPendingChange(false);
  }, [dirty, saving, onPendingChange]);
  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);
  async function save() {
    if (!dirty || saving) return;
    setSaving(true);
    try {
      const result = await onSave();
      if (!result) return;
      voicePreferences.set(voice);
      setSavedVoice(voice);
      setSaved(result);
      onChange(result);
      setNotice("Alterações salvas.");
    } finally {
      setSaving(false);
    }
  }
  function reset() {
    onChange(saved);
    setVoice(savedVoice);
    onClearError();
    setNotice("Alterações desfeitas.");
  }
  useEffect(() => {
    window.dispatchEvent(new CustomEvent("zuno:preferences-preview", { detail: value }));
  }, [value]);
  useEffect(
    () => () => {
      window.dispatchEvent(new CustomEvent("zuno:preferences-preview", { detail: null }));
    },
    [],
  );
  const set = <K extends keyof Preferences>(key: K, v: Preferences[K]) =>
    onChange({ ...value, [key]: v });
  function toggle(
    key:
      | "sounds"
      | "quiet"
      | "soundRooms"
      | "soundMessages"
      | "soundActions"
      | "compact"
      | "reducedMotion",
    title: string,
    description: string,
  ) {
    return (
      <ToggleSetting
        title={title}
        description={description}
        checked={value[key]}
        onChange={(checked) => set(key, checked)}
      />
    );
  }
  return (
    <form
      className="preferences-form"
      onSubmit={(e) => {
        e.preventDefault();
        void save();
      }}
    >
      <fieldset className="preferences-fields" disabled={saving}>
        <div className="preferences-layout">
          <SettingsNavigation
            label="Categorias de configurações"
            footer={
              <div className="settings-exit">
                <LogoutButton dirty={dirty} />
              </div>
            }
            active={section}
            select={(id) =>
              guest && (id === "profile" || id === "security") ? requireLogin() : setSection(id)
            }
            identity={
              <>
                <ParticipantAvatar name={value.name || "Você"} avatar={avatar} />
                <strong>{value.name || "Você"}</strong>
              </>
            }
            items={sections.map(([id, name, Icon], i) => ({
              id,
              name,
              Icon,
              group: i <= 1 ? "Conta" : i < 5 ? "Aplicativo" : "Preferências",
              keywords: [
                "foto avatar gif nome status",
                "segurança sessões dispositivos privacidade excluir conta",
                "tema fonte cores mensagens",
                "notificações volume",
                "microfone alto-falante volume entrada saída",
                "efeitos movimento",
                "teclado tutorial",
              ][i],
            }))}
          />
          <div ref={content} className="preferences-content">
            <h3>{sections.find((s) => s[0] === section)?.[1]}</h3>
            {section === "security" && !guest && <AccountSecurity />}
            {section === "voice" && <VoiceSettings value={voice} onChange={setVoice} />}
            {section === "profile" && (
              <div className="form-stack">
                <p className="muted">
                  Foto e nome são compartilhados com sua conta. Seu status fica neste navegador.
                </p>
                <ProfilePhoto />
                <label>
                  Seu nome
                  <input
                    value={value.name}
                    maxLength={32}
                    onChange={(e) => set("name", e.target.value)}
                  />
                </label>
                <label>
                  O que está fazendo?
                  <input
                    value={value.status}
                    maxLength={50}
                    onChange={(e) => set("status", e.target.value)}
                  />
                </label>
                <div className="mobile-exit">
                  <LogoutButton dirty={dirty} />
                </div>
              </div>
            )}
            {section === "appearance" && (
              <div className="form-stack">
                <fieldset className="theme-field">
                  <legend>Tema da interface</legend>
                  <p className="muted">
                    Prévia imediata. Sistema acompanha o tema do dispositivo e pode coincidir com
                    Claro ou Escuro. Salve para manter suas escolhas.
                  </p>
                  <div className="appearance-options">
                    {(
                      [
                        ["dark", "Escuro", Moon],
                        ["light", "Claro", Sun],
                        ["system", "Sistema", Monitor],
                      ] as const
                    ).map(([id, name, Icon]) => (
                      <label className={`appearance-choice ${id}`} key={id}>
                        <input
                          type="radio"
                          name="appearance"
                          checked={value.appearance === id}
                          onChange={() => set("appearance", id)}
                        />
                        <span className="appearance-preview">
                          <i />
                          <i />
                          <i />
                        </span>
                        <span>
                          <Icon size={15} />
                          {name}
                        </span>
                      </label>
                    ))}
                  </div>
                </fieldset>
                <fieldset className="theme-field">
                  <legend>Atmosfera</legend>
                  <div className="theme-options">
                    {(
                      [
                        ["violet", "Órbita violeta"],
                        ["ocean", "Oceano azul"],
                        ["sunset", "Pôr do sol"],
                      ] as const
                    ).map(([id, name]) => (
                      <label className={`theme-choice ${id}`} key={id}>
                        <input
                          type="radio"
                          name="theme"
                          checked={value.theme === id}
                          onChange={() => set("theme", id)}
                        />
                        <span />
                        {name}
                      </label>
                    ))}
                  </div>
                </fieldset>
                {toggle(
                  "compact",
                  "Mensagens compactas",
                  "Reduz o espaço entre mensagens nas comunidades.",
                )}
                <label className="range-setting">
                  Tamanho das mensagens <output>{value.fontSize}px</output>
                  <input
                    type="range"
                    aria-label="Tamanho das mensagens"
                    min="14"
                    max="20"
                    step="1"
                    value={value.fontSize}
                    onChange={(e) => set("fontSize", Number(e.target.value))}
                  />
                </label>
                <div className={`message-preview ${value.compact ? "is-compact" : ""}`}>
                  <span className="preview-avatar">Z</span>
                  <div>
                    <strong>
                      Você <small>agora</small>
                    </strong>
                    <p style={{ fontSize: value.fontSize }}>Bora construir alguma coisa juntos?</p>
                  </div>
                </div>
              </div>
            )}
            {section === "sounds" && (
              <div className="form-stack">
                <p className="muted">
                  Pequenos sinais para acompanhar suas ações. Sem música de fundo.
                </p>
                {toggle(
                  "sounds",
                  "Efeitos sonoros",
                  "Ativa os sons originais do Zuno neste navegador.",
                )}
                {toggle(
                  "quiet",
                  "Não perturbar",
                  "Silencia todos os efeitos, mantendo os avisos visuais.",
                )}
                <label className="range-setting">
                  Volume dos efeitos <output>{value.soundVolume}%</output>
                  <input
                    type="range"
                    aria-label="Volume dos efeitos"
                    min="0"
                    max="100"
                    step="5"
                    value={value.soundVolume}
                    onChange={(e) => set("soundVolume", Number(e.target.value))}
                  />
                </label>
                {toggle(
                  "soundRooms",
                  "Salas e canais",
                  "Um toque quando uma criação é confirmada.",
                )}
                {toggle(
                  "soundMessages",
                  "Mensagens enviadas",
                  "Uma confirmação breve ao enviar sua mensagem.",
                )}
                {toggle(
                  "soundActions",
                  "Confirmações e erros",
                  "Código compartilhado, convite copiado e falhas de operações.",
                )}
                <div className="sound-previews">
                  {(
                    [
                      ["room", "Sala criada"],
                      ["message", "Mensagem"],
                      ["success", "Sucesso"],
                      ["error", "Erro"],
                    ] as [SoundEvent, string][]
                  ).map(([event, label]) => (
                    <button
                      className="button subtle"
                      key={event}
                      type="button"
                      disabled={
                        !value.sounds ||
                        value.quiet ||
                        value.soundVolume === 0 ||
                        !(event === "room"
                          ? value.soundRooms
                          : event === "message"
                            ? value.soundMessages
                            : value.soundActions)
                      }
                      onClick={() =>
                        setSoundNotice(
                          playSound(event, value)
                            ? `Prévia: ${label}.`
                            : "Áudio indisponível ou ainda pausado pelo navegador. Salve as preferências e tente novamente.",
                        )
                      }
                    >
                      <Volume2 size={15} />
                      {label}
                    </button>
                  ))}
                </div>
                <p className="muted" role="status">
                  {soundNotice}
                </p>
              </div>
            )}
            {section === "accessibility" && (
              <div className="form-stack">
                <label className="field-label">
                  Efeitos visuais
                  <select
                    value={value.effects}
                    onChange={(e) => set("effects", e.target.value as Preferences["effects"])}
                  >
                    <option value="balanced">Equilibrado — prioriza desenho e código</option>
                    <option value="full">Animado — movimento nas comunidades</option>
                    <option value="minimal">Econômico — menos efeitos e transparência</option>
                  </select>
                </label>
                <p className="settings-note">
                  O modo equilibrado mantém o fundo estático nas comunidades. No Studio, o fundo
                  fica parado para priorizar desenho, código e voz.
                </p>
                {toggle(
                  "reducedMotion",
                  "Reduzir movimento",
                  "Pausa animações e parallax. A preferência do sistema também é respeitada.",
                )}
                <p className="settings-note">
                  Todas as confirmações continuam visíveis com os sons desligados. Use Tab para
                  navegar, Enter para ativar e Escape para fechar janelas.
                </p>
              </div>
            )}
            {section === "shortcuts" && (
              <dl className="shortcut-list">
                <div>
                  <dt>Chamar o mascote</dt>
                  <dd>
                    <kbd>Alt</kbd> + <kbd>Z</kbd>
                  </dd>
                </div>
                {onTour && (
                  <div>
                    <dt>Tutorial da bancada</dt>
                    <dd>
                      <button type="button" className="button subtle" onClick={onTour}>
                        Rever tutorial do Studio
                      </button>
                    </dd>
                  </div>
                )}
                <div>
                  <dt>Buscar canais e mensagens</dt>
                  <dd>
                    <kbd>Ctrl / ⌘</kbd> + <kbd>K</kbd>
                  </dd>
                </div>
                <div>
                  <dt>Abrir configurações</dt>
                  <dd>
                    <kbd>Ctrl / ⌘</kbd> + <kbd>,</kbd>
                  </dd>
                </div>
                <div>
                  <dt>Enviar mensagem</dt>
                  <dd>
                    <kbd>Enter</kbd>
                  </dd>
                </div>
                <div>
                  <dt>Quebra de linha</dt>
                  <dd>
                    <kbd>Shift</kbd> + <kbd>Enter</kbd>
                  </dd>
                </div>
                <div>
                  <dt>Fechar uma janela</dt>
                  <dd>
                    <kbd>Esc</kbd>
                  </dd>
                </div>
                <p className="settings-note">
                  No editor e no quadro, os atalhos dessas ferramentas têm prioridade.
                </p>
              </dl>
            )}
          </div>
        </div>
        {dirty && (
          <footer className="preferences-savebar" aria-label="Alterações pendentes">
            <div role="status" aria-live="polite">
              {error ? (
                <p className="form-error" role="alert">
                  {error}
                </p>
              ) : (
                <p>Você tem alterações não salvas.</p>
              )}
            </div>
            <div className="preferences-save-actions">
              <button className="button subtle" type="button" onClick={reset}>
                Redefinir
              </button>
              <button className="button primary" type="submit" disabled={!dirty || saving}>
                <Check size={17} />
                {saving ? "Salvando…" : "Salvar alterações"}
              </button>
            </div>
          </footer>
        )}
      </fieldset>
      <span className="sr-only" role="status">
        {notice}
      </span>
    </form>
  );
}
