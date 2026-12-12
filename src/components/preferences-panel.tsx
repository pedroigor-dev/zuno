"use client";
import { ToggleSetting } from "./toggle-setting";
import { VoiceSettings } from "./voice-settings";
import { ProfilePhoto } from "./profile-provider";
import { useEffect, useState } from "react";
import {
  Check,
  UserRound,
  Palette,
  Volume2,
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
  ["appearance", "Aparência", Palette],
  ["sounds", "Sons e foco", Volume2],
  ["voice", "Voz", Volume2],
  ["accessibility", "Acessibilidade", Accessibility],
  ["shortcuts", "Atalhos", Keyboard],
] as const;

export function PreferencesPanel({
  value,
  onChange,
  onSave,
  onTour,
  error,
}: {
  value: Preferences;
  onChange: (value: Preferences) => void;
  onSave: () => void;
  onTour?: () => void;
  error: string;
}) {
  const [section, setSection] = useState<string>("profile");
  const [soundNotice, setSoundNotice] = useState("");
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
        onSave();
      }}
    >
      <div className="preferences-layout">
        <nav className="preferences-nav" aria-label="Categorias de configurações">
          <span className="eyebrow">SEU ZUNO</span>
          {sections.map(([id, label, Icon]) => (
            <button
              key={id}
              type="button"
              aria-pressed={section === id}
              onClick={() => setSection(id)}
            >
              <Icon size={17} />
              {label}
            </button>
          ))}
          <p>
            Seu ritmo.
            <br />
            Seu espaço.
          </p>
        </nav>
        <div className="preferences-content">
          <h3>{sections.find((s) => s[0] === section)?.[1]}</h3>
          {section === "voice" && <VoiceSettings />}
          {section === "profile" && (
            <div className="form-stack">
              <p className="muted">
                Sua foto fica na conta. Nome e status abaixo são preferências deste navegador.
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
            </div>
          )}
          {section === "appearance" && (
            <div className="form-stack">
              <p className="muted">A mesma órbita, em outra luz.</p>
              <fieldset className="theme-field">
                <legend>Tema da interface</legend>
                <p className="muted">
                  Prévia imediata. Sistema acompanha o tema do Windows e pode coincidir com Claro ou
                  Escuro. Salve para manter suas escolhas.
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
              {toggle("soundRooms", "Salas e canais", "Um toque quando uma criação é confirmada.")}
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
                  <option value="full">Animado — mantém os efeitos no Studio</option>
                  <option value="minimal">Econômico — menos efeitos e transparência</option>
                </select>
              </label>
              <p className="settings-note">
                O modo equilibrado mantém a identidade visual e pausa os fundos animados durante o
                trabalho no Studio.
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
      <footer className="preferences-footer">
        <div>
          {error ? (
            <p className="form-error" role="alert">
              {error}
            </p>
          ) : (
            <p>Preferências salvas neste navegador.</p>
          )}
        </div>
        <button className="button primary" type="submit">
          <Check size={17} />
          Salvar preferências
        </button>
      </footer>
    </form>
  );
}
