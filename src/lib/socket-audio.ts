import { setAudioOutput } from "./voice-preferences";

// One private mix for this listener. Keep the jitter buffer short even after a stalled tab.
export class SocketAudio {
  private ctx = new AudioContext({ sampleRate: 16000 });
  private mix = this.ctx.createMediaStreamDestination();
  private output = new Audio();
  private codec?: Worker;
  private epoch = 0;
  private cancelLoad?: () => void;
  private talkers = new Map<string, string>();
  private input?: MediaStreamAudioSourceNode;
  private encoder?: AudioWorkletNode;
  private queued = new Map<
    string,
    { until: number; active: number; sources: Set<AudioBufferSourceNode> }
  >();
  private closed = false;
  private deaf = false;
  private ready = false;
  private revision = 0;

  async start(stream: MediaStream, send: (opus: Uint8Array) => void, fail: () => void) {
    this.output.srcObject = this.mix.stream;
    this.output.muted = true;
    await this.ctx.resume();
    const worker = (this.codec = new Worker("/runtime/voice-opus-v1.js", { type: "module" }));
    const ready = new Promise<void>((resolve, reject) => {
      const timeout = setTimeout(
        () => reject(Error("O Opus demorou a iniciar. Tente novamente.")),
        15000,
      );
      this.cancelLoad = () => {
        clearTimeout(timeout);
        resolve();
      };
      worker.onerror = () => {
        clearTimeout(timeout);
        reject(Error("Não foi possível carregar o Opus neste navegador."));
      };
      worker.onmessage = ({ data }) => {
        if (data === "ready") {
          clearTimeout(timeout);
          resolve();
        }
      };
    });
    await Promise.all([ready, this.ctx.audioWorklet.addModule("/voice-encoder.js?v=opus1")]);
    if (this.closed) return;
    this.encoder = new AudioWorkletNode(this.ctx, "zuno-voice", { numberOfOutputs: 0 });
    worker.onerror = () => {
      if (!this.closed) fail();
    };
    worker.onmessage = ({ data }) => {
      if (this.closed) return;
      if (data.packet && data.epoch === this.epoch) send(data.packet);
      if (data.samples) {
        const id = this.talkers.get(data.id);
        if (id) this.play(id, data.samples);
      }
    };
    this.encoder.port.onmessage = ({ data }) => {
      if (!this.closed && !this.deaf && this.talkers.size && data.length === 960)
        worker.postMessage({ samples: data, epoch: this.epoch }, [data.buffer]);
    };
    this.replace(stream);
  }
  replace(stream: MediaStream) {
    if (!this.encoder || this.closed) return;
    const next = this.ctx.createMediaStreamSource(stream);
    next.connect(this.encoder);
    this.input?.disconnect();
    this.input = next;
  }
  volume(value: number) {
    this.output.volume = value / 100;
  }
  mute(value: boolean) {
    this.epoch++;
    this.deaf = value;
    this.output.muted = value || !this.ready;
    if (value) this.prune([]);
  }
  async route(id: string) {
    const rev = ++this.revision;
    this.ready = false;
    this.output.muted = true;
    await setAudioOutput(this.output, id);
    if (this.closed || rev !== this.revision) return;
    await this.ctx.resume();
    await this.output.play();
    if (this.closed || rev !== this.revision) return;
    this.ready = true;
    this.output.muted = this.deaf;
  }
  keep(members: { id: string; session: string; muted: boolean; deafened: boolean }[]) {
    this.talkers = new Map(members.map((m) => [m.session, m.id]));
    this.codec?.postMessage({ keep: [...this.talkers.keys()] });
    this.prune(members.filter((m) => !m.muted && !m.deafened).map((m) => m.id));
  }
  decode(session: string, packet: Uint8Array) {
    if (this.ready && !this.closed && !this.deaf && this.talkers.has(session))
      this.codec?.postMessage({ id: session, packet });
  }
  private prune(ids: string[]) {
    for (const [id, q] of this.queued)
      if (!ids.includes(id)) {
        for (const source of q.sources) source.stop();
        this.queued.delete(id);
      }
  }
  speaking(id: string) {
    return (this.queued.get(id)?.active ?? 0) > this.ctx.currentTime;
  }
  private play(id: string, samples: Float32Array) {
    if (
      this.closed ||
      this.deaf ||
      !this.ready ||
      this.ctx.state !== "running" ||
      samples.length !== 960
    )
      return;
    const q = this.queued.get(id) ?? {
      until: 0,
      active: 0,
      sources: new Set<AudioBufferSourceNode>(),
    };
    const now = this.ctx.currentTime;
    if (q.until > now + 0.24) return;
    const audio = this.ctx.createBuffer(1, 960, 16000),
      values = audio.getChannelData(0);
    values.set(samples);
    let power = 0;
    for (const x of values) power += x * x;
    const start = q.until > now ? q.until : now + 0.06;
    q.until = start + audio.duration;
    if (power / 960 > 0.0001) q.active = q.until + 0.2;
    const source = this.ctx.createBufferSource();
    source.buffer = audio;
    source.connect(this.mix);
    q.sources.add(source);
    source.onended = () => {
      source.disconnect();
      q.sources.delete(source);
    };
    source.start(start);
    this.queued.set(id, q);
  }
  close() {
    this.closed = true;
    this.cancelLoad?.();
    this.codec?.terminate();
    this.prune([]);
    this.encoder?.port.close();
    this.input?.disconnect();
    this.encoder?.disconnect();
    this.output.pause();
    this.output.srcObject = null;
    this.mix.stream.getTracks().forEach((t) => t.stop());
    void this.ctx.close();
  }
}
