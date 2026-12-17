import { SocketAudio } from "./socket-audio";
import { VoiceLevelMeter } from "./voice-levels";
import {
  captureMicrophone,
  setAudioOutput,
  voicePreferences,
  type MicrophoneCapture,
} from "./voice-preferences";
import { playSound } from "./sounds";
import type { Socket } from "socket.io-client";
import type {
  VoiceChannel,
  VoiceConfig,
  VoiceJoinResult,
  VoiceMember,
  VoiceRoster,
  VoiceSignal,
} from "../../shared/studio";

export type VoiceView = {
  status: "idle" | "joining" | "joined";
  channel: VoiceChannel;
  members: VoiceMember[];
  muted: boolean;
  deafened: boolean;
  volume: number;
  error: string;
  playbackBlocked: boolean;
  connections: Record<string, RTCPeerConnectionState>;
  speaking: string[];
};
export const emptyVoice: VoiceView = {
  status: "idle",
  channel: "lounge",
  members: [],
  muted: false,
  deafened: false,
  volume: 80,
  error: "",
  playbackBlocked: false,
  connections: {},
  speaking: [],
};
type Peer = {
  pc: RTCPeerConnection;
  audio: HTMLAudioElement;
  member: VoiceMember;
  makingOffer: boolean;
  ignoreOffer: boolean;
  settingAnswer: boolean;
  candidates: RTCIceCandidateInit[];
  chain: Promise<void>;
  retries: number;
  outputReady?: boolean;
  outputRevision?: number;
  timer?: ReturnType<typeof setTimeout>;
};
type Incoming = VoiceSignal & { from: string };
type Options = {
  direct?: boolean;
  relay?: boolean;
  media?: () => Promise<MediaStream>;
  changed: (view: VoiceView) => void;
};

/** One explicitly joined audio session. No capture until join(); dispose() releases everything. */
export class VoiceSession {
  private view = { ...emptyVoice };
  private relay?: SocketAudio;
  private stream?: MediaStream;
  private self?: VoiceMember;
  private config?: VoiceConfig;
  private peers = new Map<string, Peer>();
  private generation = 0;
  private revision = -1;
  private roster?: VoiceRoster;
  private pending: Incoming[] = [];
  private expiry?: ReturnType<typeof setTimeout>;
  private meter?: ReturnType<typeof setInterval>;
  private disposed = false;
  private levelMeter?: VoiceLevelMeter;
  private readingLevels = false;
  private capture?: MicrophoneCapture;
  private input = "";
  private output = "";
  private deviceChange = 0;
  private unsubscribeDevices?: () => void;
  constructor(
    private socket: Socket,
    private options: Options,
  ) {
    socket.on("voice.frame", this.frame);
    socket.on("voice.members", this.onMembers);
    socket.on("voice.signal", this.onSignal);
    socket.on("voice.ended", this.onEnded);
    socket.on("disconnect", this.onDisconnect);
    const prefs = voicePreferences.read();
    this.input = prefs.input;
    this.output = prefs.output;
    this.view.volume = prefs.outputVolume;
    this.unsubscribeDevices = voicePreferences.subscribe(() => void this.configureDevices());
  }
  private update(patch: Partial<VoiceView>) {
    this.view = { ...this.view, ...patch };
    if (!this.disposed) this.options.changed(this.view);
  }
  private request<T>(event: string, data?: unknown): Promise<T> {
    return new Promise((resolve, reject) =>
      this.socket
        .timeout(8000)
        .emit(event, data, (error: Error | null, response: T & { ok: boolean; error?: string }) => {
          if (error) reject(new Error("A confirmação da voz demorou. Tente entrar novamente."));
          else if (!response?.ok)
            reject(new Error(response?.error || "Não foi possível conectar a voz."));
          else resolve(response);
        }),
    );
  }
  async enter(channel: VoiceChannel, consent = false) {
    if (this.view.status !== "idle" && this.view.channel === channel) return;
    if (this.view.status !== "idle") this.leave();
    await this.join(channel, consent);
  }
  async join(channel: VoiceChannel, consent = false) {
    if (this.disposed || this.view.status !== "idle") return;
    if (!this.socket.connected) {
      this.update({ error: "Reconecte à sala antes de entrar na voz." });
      return;
    }
    if ((this.options.direct || this.options.relay) && !consent) return;
    const generation = ++this.generation;
    this.update({ status: "joining", channel, error: "", muted: false, deafened: false });
    try {
      if (this.options.relay) this.relay = new SocketAudio();
      const prefs = voicePreferences.read();
      this.input = prefs.input;
      this.output = prefs.output;
      const capture = await captureMicrophone(this.input, prefs.inputVolume, this.options.media);
      const stream = capture.stream;
      if (generation !== this.generation) {
        capture.stop();
        return;
      }
      this.capture = capture;
      this.stream = stream;
      const track = stream.getAudioTracks()[0];
      if (!track) throw new Error("Nenhum microfone foi encontrado.");
      capture.raw.getAudioTracks()[0].onended = () => {
        this.leave();
        this.update({
          error: "O microfone foi desconectado. Escolha um dispositivo e entre novamente.",
        });
      };
      if (this.relay) {
        const relay = this.relay;
        await relay.start(
          stream,
          (opus) => {
            if (
              this.relay === relay &&
              this.self &&
              this.view.status === "joined" &&
              !this.view.muted &&
              !this.view.deafened &&
              this.view.members.some((m) => m.id !== this.self!.id && !m.deafened) &&
              this.socket.connected &&
              this.socket.io.engine.transport.writable
            )
              this.socket.emit("voice.frame", { opus, session: this.self.session });
          },
          () => {
            if (this.relay === relay) {
              this.leave();
              this.update({ error: "O Opus parou. Entre novamente na voz." });
            }
          },
        );
        if (generation !== this.generation) return;
        relay.volume(this.view.volume);
        void this.resumeAudio();
      }
      const result = await this.request<Extract<VoiceJoinResult, { ok: true }>>(
        "voice.join",
        this.options.relay
          ? { channel, socketConsent: true, codec: "opus1" }
          : this.options.direct
            ? { channel, directConsent: true }
            : channel,
      );
      if (generation !== this.generation) return;
      this.self = result.self;
      this.levelMeter = new VoiceLevelMeter();
      this.levelMeter.watch(this.self.id, stream);
      this.config = result.config;
      this.update({ status: "joined" });
      playSound("voiceJoin");
      this.onMembers(result.roster);
      if (this.roster) {
        this.update({ members: this.roster.members });
        this.syncPeers(this.roster.members);
      }
      const signals = this.pending.splice(0);
      signals.forEach(this.onSignal);
      this.expiry = setTimeout(
        () => {
          this.leave();
          this.update({ error: "Sua sessão de voz terminou. Entre novamente para continuar." });
        },
        Math.max(0, result.config.expiresAt - Date.now()),
      );
      this.meter = setInterval(() => void this.levels(), 150);
    } catch (error) {
      if (generation !== this.generation) return;
      this.leave();
      const name = error instanceof Error ? error.name : "";
      this.update({
        error:
          name === "NotAllowedError"
            ? "O microfone não foi autorizado. Permita o acesso nas configurações deste site e tente novamente."
            : name === "NotFoundError"
              ? "Não encontramos um microfone conectado."
              : name === "NotReadableError"
                ? "Não foi possível abrir o microfone. Confira se outro aplicativo está usando o dispositivo."
                : error instanceof Error
                  ? error.message
                  : "Não foi possível entrar na voz.",
      });
    }
  }
  leave = () => {
    ++this.generation;
    ++this.deviceChange;
    if (this.socket.connected && this.view.status !== "idle") this.socket.emit("voice.leave");
    clearTimeout(this.expiry);
    clearInterval(this.meter);
    this.relay?.close();
    this.relay = undefined;
    this.levelMeter?.close();
    this.levelMeter = undefined;
    for (const id of this.peers.keys()) this.closePeer(id);
    this.stream?.getTracks().forEach((t) => {
      t.onended = null;
      t.stop();
    });
    this.stream = undefined;
    this.capture?.stop();
    this.capture = undefined;
    this.self = undefined;
    this.config = undefined;
    this.roster = undefined;
    this.revision = -1;
    this.pending = [];
    this.update({
      status: "idle",
      members: [],
      connections: {},
      speaking: [],
      playbackBlocked: false,
      muted: false,
      deafened: false,
    });
  };
  dispose() {
    this.disposed = true;
    this.unsubscribeDevices?.();
    this.leave();
    this.socket.off("voice.frame", this.frame);
    this.socket.off("voice.members", this.onMembers);
    this.socket.off("voice.signal", this.onSignal);
    this.socket.off("voice.ended", this.onEnded);
    this.socket.off("disconnect", this.onDisconnect);
  }
  private onDisconnect = () => {
    if (this.view.status !== "idle") {
      this.leave();
      this.update({
        error:
          "A conexão caiu e o microfone foi desligado. Entre novamente quando a sala reconectar.",
      });
    }
  };
  private onEnded = (event: { error: string }) => {
    this.leave();
    this.update({ error: event.error });
  };
  private onMembers = (roster: VoiceRoster) => {
    if (this.view.status === "idle" || roster.revision < this.revision) return;
    this.revision = roster.revision;
    this.roster = roster;
    if (!this.self) return;
    if (!roster.members.some((m) => m.id === this.self!.id && m.session === this.self!.session)) {
      this.leave();
      return;
    }
    this.update({ members: roster.members });
    this.syncPeers(roster.members);
  };
  private frame = (packet: ArrayBuffer) => {
    if (
      !this.relay ||
      !this.self ||
      this.view.deafened ||
      !(packet instanceof ArrayBuffer) ||
      packet.byteLength !== 272
    )
      return;
    // Two binary UUIDs bind the audio to this exact pair of channel sessions.
    const bytes = new Uint8Array(packet);
    const uuid = (offset: number) =>
      Array.from(bytes.subarray(offset, offset + 16), (b) => b.toString(16).padStart(2, "0")).join(
        "",
      );
    if (uuid(16) !== this.self.session.replaceAll("-", "")) return;
    const from = uuid(0);
    const member = this.view.members.find((m) => m.session.replaceAll("-", "") === from);
    if (member && !member.muted && !member.deafened)
      this.relay.decode(member.session, bytes.subarray(32));
  };
  private syncPeers(members: VoiceMember[]) {
    if (!this.self || !this.stream || !this.config) return;
    if (this.options.relay) {
      const remote = members.filter((m) => m.id !== this.self!.id);
      this.relay?.keep(remote);
      return;
    }
    for (const [id, peer] of this.peers)
      if (!members.some((m) => m.id === id && m.session === peer.member.session))
        this.closePeer(id);
    for (const member of members) {
      if (member.id === this.self.id) continue;
      const existing = this.peers.get(member.id);
      if (existing) {
        existing.member = member;
        continue;
      }
      const pc = new RTCPeerConnection(this.config),
        audio = new Audio();
      audio.autoplay = true;
      audio.volume = this.view.volume / 100;
      audio.muted = true;
      const peer: Peer = {
        pc,
        audio,
        member,
        makingOffer: false,
        ignoreOffer: false,
        settingAnswer: false,
        candidates: [],
        chain: Promise.resolve(),
        retries: 0,
      };
      this.peers.set(member.id, peer);
      pc.ontrack = (event) => {
        if (event.track.kind !== "audio") {
          event.track.stop();
          return;
        }
        audio.srcObject = event.streams[0] ?? new MediaStream([event.track]);
        this.levelMeter?.watch(member.id, audio.srcObject as MediaStream);
        void this.routeOutput(peer)
          .then(() => audio.play())
          .catch(() => {
            if (this.peers.get(member.id) === peer) this.update({ playbackBlocked: true });
          });
      };
      pc.onicecandidate = (event) => {
        if (event.candidate) this.signal(peer, { candidate: event.candidate.toJSON() });
      };
      pc.onnegotiationneeded = async () => {
        try {
          peer.makingOffer = true;
          await pc.setLocalDescription();
          if (pc.localDescription)
            this.signal(peer, {
              description: {
                type: pc.localDescription.type as "offer" | "answer",
                sdp: pc.localDescription.sdp,
              },
            });
        } catch {
          if (this.peers.get(member.id) === peer)
            this.update({
              error:
                "Não foi possível negociar áudio com um participante. Saia e entre na voz para tentar novamente.",
            });
        } finally {
          peer.makingOffer = false;
        }
      };
      pc.onconnectionstatechange = () => {
        if (this.peers.get(member.id) !== peer) return;
        this.update({ connections: { ...this.view.connections, [member.id]: pc.connectionState } });
        clearTimeout(peer.timer);
        if (pc.connectionState === "failed" || pc.connectionState === "disconnected")
          peer.timer = setTimeout(
            () => {
              if (this.peers.get(member.id) !== peer) return;
              if (peer.retries++ < 2 && this.self!.id < member.id) pc.restartIce();
              else
                this.update({
                  error:
                    "O áudio de um participante não conectou. Tente reentrar; algumas redes precisam de um servidor TURN.",
                });
            },
            pc.connectionState === "failed" ? 0 : 5000,
          );
      };
      for (const track of this.stream.getAudioTracks()) pc.addTrack(track, this.stream);
    }
  }
  private signal(
    peer: Peer,
    part: { description?: VoiceSignal["description"]; candidate?: RTCIceCandidateInit },
  ) {
    if (!this.self || this.peers.get(peer.member.id) !== peer) return;
    void this.request("voice.signal", {
      to: peer.member.id,
      session: this.self.session,
      targetSession: peer.member.session,
      ...part,
    }).catch(() => {
      if (this.peers.get(peer.member.id) === peer)
        this.update({ error: "Um participante ficou indisponível. Confira a conexão de voz." });
    });
  }
  private onSignal = (signal: Incoming) => {
    if (this.view.status === "joining") {
      if (this.pending.length < 100) this.pending.push(signal);
      return;
    }
    const peer = this.peers.get(signal.from);
    if (
      !peer ||
      !this.self ||
      signal.session !== peer.member.session ||
      signal.targetSession !== this.self.session
    )
      return;
    peer.chain = peer.chain
      .then(async () => {
        if (this.peers.get(signal.from) !== peer) return;
        const pc = peer.pc;
        if (signal.description) {
          const ready = !peer.makingOffer && (pc.signalingState === "stable" || peer.settingAnswer);
          const collision = signal.description.type === "offer" && !ready;
          peer.ignoreOffer = this.self!.id > peer.member.id && collision;
          if (peer.ignoreOffer) return;
          peer.settingAnswer = signal.description.type === "answer";
          await pc.setRemoteDescription(signal.description);
          peer.settingAnswer = false;
          for (const candidate of peer.candidates.splice(0)) await pc.addIceCandidate(candidate);
          if (signal.description.type === "offer") {
            await pc.setLocalDescription();
            this.signal(peer, { description: { type: "answer", sdp: pc.localDescription!.sdp } });
          }
        } else if (signal.candidate && !peer.ignoreOffer) {
          if (pc.remoteDescription) await pc.addIceCandidate(signal.candidate);
          else if (peer.candidates.length < 100) peer.candidates.push(signal.candidate);
        }
      })
      .catch(() => {
        if (this.peers.get(signal.from) === peer && !peer.ignoreOffer)
          this.update({
            error: "Falha ao conectar o áudio. Saia e entre no canal para tentar novamente.",
          });
      });
  };
  private closePeer(id: string) {
    const peer = this.peers.get(id);
    if (!peer) return;
    this.peers.delete(id);
    this.levelMeter?.drop(id);
    clearTimeout(peer.timer);
    peer.pc.ontrack = null;
    peer.pc.onicecandidate = null;
    peer.pc.onnegotiationneeded = null;
    peer.pc.onconnectionstatechange = null;
    peer.pc.close();
    peer.audio.pause();
    peer.audio.srcObject = null;
    peer.audio.remove();
    const connections = { ...this.view.connections };
    delete connections[id];
    this.update({ connections });
  }
  setMuted(muted: boolean) {
    this.update({ muted });
    this.applyState();
  }
  setDeafened(deafened: boolean) {
    this.update({ deafened });
    this.applyState();
  }
  private applyState() {
    this.relay?.mute(this.view.deafened);
    if ((this.view.muted || this.view.deafened) && this.self) {
      this.update({ speaking: this.view.speaking.filter((id) => id !== this.self!.id) });
    }
    this.stream?.getAudioTracks().forEach((t) => {
      t.enabled = !this.view.muted && !this.view.deafened;
    });
    for (const peer of this.peers.values())
      peer.audio.muted = this.view.deafened || !peer.outputReady;
    if (this.view.status === "joined")
      void this.request("voice.state", {
        muted: this.view.muted || this.view.deafened,
        deafened: this.view.deafened,
      }).catch(() =>
        this.update({
          error:
            "Seu áudio foi silenciado localmente, mas o estado não sincronizou. Tente reconectar.",
        }),
      );
  }
  setVolume(volume: number) {
    volume = Math.max(0, Math.min(100, volume));
    this.update({ volume });
    this.relay?.volume(volume);
    for (const peer of this.peers.values()) peer.audio.volume = volume / 100;
  }
  private async configureDevices() {
    const prefs = voicePreferences.read();
    this.setVolume(prefs.outputVolume);
    this.capture?.gain(prefs.inputVolume);
    if (this.output !== prefs.output) {
      this.output = prefs.output;
      if (this.relay) void this.resumeAudio();
      const results = await Promise.allSettled(
        [...this.peers.values()].map((p) => this.routeOutput(p)),
      );
      if (results.some((r) => r.status === "rejected"))
        this.update({
          error:
            "Não foi possível usar a saída selecionada. Confira as permissões e escolha outro dispositivo; o áudio afetado permanece silenciado.",
        });
    }
    if (voicePreferences.read().input !== prefs.input || this.view.status !== "joined") return;
    const revision = ++this.deviceChange;
    if (this.input === prefs.input) return;
    const epoch = this.generation,
      old = this.capture;
    try {
      const next = await captureMicrophone(prefs.input, prefs.inputVolume, this.options.media);
      if (revision !== this.deviceChange || epoch !== this.generation) {
        next.stop();
        return;
      }
      const track = next.stream.getAudioTracks()[0];
      track.enabled = !this.view.muted && !this.view.deafened;
      const senders = [...this.peers.values()]
        .flatMap((p) => p.pc.getSenders())
        .filter((s) => s.track?.kind === "audio");
      try {
        await Promise.all(senders.map((s) => s.replaceTrack(track)));
      } catch (e) {
        await Promise.allSettled(
          senders.map((s) => s.replaceTrack(old?.stream.getAudioTracks()[0] || null)),
        );
        next.stop();
        throw e;
      }
      if (revision !== this.deviceChange || epoch !== this.generation) {
        next.stop();
        return;
      }
      try {
        this.relay?.replace(next.stream);
      } catch (e) {
        next.stop();
        throw e;
      }
      this.capture = next;
      this.stream = next.stream;
      this.input = prefs.input;
      next.raw.getAudioTracks()[0].onended = () => {
        this.leave();
        this.update({
          error:
            "O microfone selecionado foi desconectado. Escolha outro dispositivo para entrar novamente.",
        });
      };
      if (this.self) this.levelMeter?.watch(this.self.id, next.stream);
      old?.stop();
      this.applyState();
      this.update({ error: "" });
    } catch {
      if (epoch === this.generation && revision === this.deviceChange) {
        voicePreferences.set({ input: this.input });
        this.update({
          error:
            "Não foi possível trocar o microfone. Confira o dispositivo selecionado. A entrada anterior foi mantida.",
        });
      }
    }
  }
  async resumeAudio() {
    if (this.relay) {
      const relay = this.relay;
      try {
        await relay.route(this.output);
        if (this.relay === relay) this.update({ playbackBlocked: false });
      } catch {
        if (this.relay === relay) this.update({ playbackBlocked: true });
      }
      return;
    }
    const results = await Promise.allSettled(
      [...this.peers.values()]
        .filter((p) => p.audio.srcObject)
        .map(async (p) => {
          await this.routeOutput(p);
          await p.audio.play();
        }),
    );
    this.update({ playbackBlocked: results.some((r) => r.status === "rejected") });
  }
  private async routeOutput(peer: Peer) {
    const revision = (peer.outputRevision || 0) + 1;
    peer.outputRevision = revision;
    peer.outputReady = false;
    peer.audio.muted = true;
    await setAudioOutput(peer.audio, this.output);
    if (peer.outputRevision !== revision) return;
    peer.outputReady = true;
    peer.audio.muted = this.view.deafened;
  }
  async stats() {
    const reports = await Promise.all([...this.peers.values()].map((p) => p.pc.getStats()));
    let received = 0,
      sent = 0;
    const routes: string[] = [];
    for (const report of reports)
      report.forEach((s) => {
        if (s.type === "inbound-rtp" && s.kind === "audio") received += s.bytesReceived || 0;
        if (s.type === "outbound-rtp" && s.kind === "audio") sent += s.bytesSent || 0;
        if (s.type === "transport" && s.selectedCandidatePairId) {
          const pair = report.get(s.selectedCandidatePairId);
          const candidate = pair && report.get(pair.localCandidateId);
          if (candidate) routes.push(candidate.candidateType);
        }
      });
    return {
      received,
      sent,
      tracks:
        this.stream?.getAudioTracks().map((t) => ({ enabled: t.enabled, state: t.readyState })) ??
        [],
      peers: this.peers.size,
      routes,
    };
  }
  private async levels() {
    if (this.readingLevels || this.view.status !== "joined") return;
    this.readingLevels = true;
    const generation = this.generation,
      speaking = new Set<string>();
    try {
      const now = performance.now();
      if (
        this.self &&
        !this.view.muted &&
        !this.view.deafened &&
        this.levelMeter?.speaking(this.self.id, 0, now)
      )
        speaking.add(this.self.id);
      for (const m of this.view.members) if (this.relay?.speaking(m.id)) speaking.add(m.id);
      for (const [id, peer] of this.peers) {
        let fallback = 0;
        if (peer.member.muted || peer.member.deafened) continue;
        const stats = await peer.pc.getStats();
        stats.forEach((s) => {
          if (s.type === "inbound-rtp" && s.kind === "audio") fallback = s.audioLevel || 0;
        });
        if (this.levelMeter?.speaking(id, fallback, now)) speaking.add(id);
      }
      if (generation !== this.generation) return;
      const next = [...speaking]
        .filter((id) => {
          if (id === this.self?.id) return !this.view.muted && !this.view.deafened;
          return this.view.members.some((m) => m.id === id && !m.muted && !m.deafened);
        })
        .sort();
      if (next.join() !== this.view.speaking.join()) this.update({ speaking: next });
    } catch {
      // A peer may leave while stats are collected.
    } finally {
      this.readingLevels = false;
    }
  }
}
