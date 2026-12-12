"use client";

import { useEffect, useState } from "react";
import { io } from "socket.io-client";
import { ToggleSetting } from "@/components/toggle-setting";
import { Modal } from "@/components/modal";
import { VoiceChannelMembers } from "@/components/studio/voice-channel-members";
import { ParticipantAvatar } from "@/components/participant-avatar";
import { useProfile } from "@/components/profile-provider";
import { liveRoom } from "@/lib/live-room";
import { emptyVoice } from "@/lib/voice-session";

/** Development-only fixture using the real components and the complete application stylesheet. */
export function UiCheck() {
  const [checked, setChecked] = useState(false);
  const [speaking, setSpeaking] = useState(true);
  const [muted, setMuted] = useState(false);
  const [modal, setModal] = useState(false);
  const [locked, setLocked] = useState(false);
  const [report, setReport] = useState<string[]>([]);
  const { avatar } = useProfile();
  useEffect(() => {
    const socket = io({ autoConnect: false });
    socket.id = "ui-self";
    const members = [
      { id: "ui-self", session: "fixture", name: "Pedro Igor", muted, deafened: false, avatar },
      {
        id: "ui-other",
        session: "fixture",
        name: "NomeMuitoLongoSemEspaçosParaTestar",
        muted: true,
        deafened: false,
      },
    ];
    liveRoom.open(socket, "ui-fixture");
    liveRoom.channels(socket, { revision: 1, lounge: members, focus: [] });
    liveRoom.voice(socket, {
      ...emptyVoice,
      status: "joined",
      members,
      speaking: speaking ? ["ui-self"] : [],
    });
    return () => {
      liveRoom.clear(socket);
      socket.disconnect();
    };
  }, [speaking, muted, avatar]);

  function verify() {
    const results: string[] = [];
    const check = (ok: boolean, label: string) =>
      results.push(`${ok ? "PASS" : "FAIL"} — ${label}`);
    document.querySelectorAll<HTMLElement>(".toggle-control").forEach((control) => {
      const track = control.querySelector(".toggle-track")!.getBoundingClientRect();
      const thumb = control.querySelector(".toggle-thumb")!.getBoundingClientRect();
      check(
        track.width === 50 &&
          track.height === 28 &&
          thumb.left >= track.left &&
          thumb.right <= track.right &&
          thumb.top >= track.top &&
          thumb.bottom <= track.bottom,
        "interruptor mantém o botão dentro da trilha",
      );
    });
    document.querySelectorAll<HTMLElement>(".participant-avatar .sr-only").forEach((el) => {
      const rect = el.getBoundingClientRect();
      check(
        rect.width <= 1 && rect.height <= 1 && getComputedStyle(el).position === "absolute",
        "Falando não ocupa espaço no avatar",
      );
    });
    document.querySelectorAll<HTMLElement>(".sidebar-voice-members > li").forEach((row) => {
      const avatar = row.querySelector(".participant-avatar")!.getBoundingClientRect();
      const name = row.querySelector(".sidebar-voice-name")!.getBoundingClientRect();
      check(
        avatar.right < name.left && name.right <= row.getBoundingClientRect().right,
        "nome não sobrepõe avatar nem sai da linha",
      );
    });
    check(
      !!document.querySelector(".sidebar-voice-members .is-speaking") === (speaking && !muted),
      "microfone silenciado remove o anel de fala",
    );
    check(
      document.documentElement.scrollWidth <= window.innerWidth,
      "sem transbordamento horizontal da página",
    );
    setReport(results);
  }

  return (
    <main style={{ padding: 24, maxWidth: 760, margin: "auto" }}>
      <h1>Regressão visual de componentes</h1>
      <p>Somente desenvolvimento. Não captura microfone nem abre conexão de voz.</p>
      <div style={{ display: "flex", gap: 12, flexWrap: "wrap", margin: "24px 0" }}>
        <button onClick={() => setSpeaking(!speaking)}>Alternar fala</button>
        <button onClick={() => setMuted(!muted)}>Alternar mudo</button>
        <button onClick={() => setModal(true)}>Abrir modal de teste</button>
        <button onClick={verify}>Verificar layout</button>
      </div>
      <section style={{ width: "100%", maxWidth: 300 }}>
        <h2>Canal de voz fora do Studio</h2>
        <VoiceChannelMembers channel="lounge" />
        <ToggleSetting
          title="Mensagens compactas"
          description="Texto suficientemente longo para quebrar em várias linhas numa tela pequena."
          checked={checked}
          onChange={setChecked}
        />
      </section>
      <section className="studio-shell" style={{ minHeight: 0, padding: 16 }}>
        <h2>Avatar no Studio</h2>
        <ParticipantAvatar name="Pedro Igor" avatar={avatar} speaking={speaking && !muted} />
        <ToggleSetting
          title="Sons"
          description="Mesmo componente dentro do Studio."
          checked={!checked}
          onChange={(value) => setChecked(!value)}
        />
      </section>
      <ul aria-label="Resultado da verificação">
        {report.map((line, i) => (
          <li key={i}>{line}</li>
        ))}
      </ul>
      {modal && (
        <Modal
          title="Teste de fechamento"
          onClose={() => {
            if (!locked) setModal(false);
          }}
        >
          <input type="file" hidden aria-label="Arquivo oculto de teste" />
          <label>
            Nome de teste
            <input aria-label="Nome de teste" />
          </label>
          <ToggleSetting
            title="Simular salvamento"
            description="Enquanto ativo, Esc deve manter o modal aberto."
            checked={locked}
            onChange={setLocked}
          />
        </Modal>
      )}
    </main>
  );
}
