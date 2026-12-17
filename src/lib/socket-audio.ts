import { setAudioOutput } from "./voice-preferences";

// One private mix for this listener. Keep the jitter buffer short even after a stalled tab.
export class SocketAudio {
  private ctx = new AudioContext({ sampleRate: 16000 });
  private mix = this.ctx.createMediaStreamDestination();
  private output = new Audio();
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

  async start(stream: MediaStream, send: (pcm: Uint8Array) => void) {
    this.output.srcObject = this.mix.stream;
    this.output.muted = true;
    await this.ctx.resume();
    await this.ctx.audioWorklet.addModule("/voice-encoder.js");
    if (this.closed) return;
    this.encoder = new AudioWorkletNode(this.ctx, "zuno-voice", { numberOfOutputs: 0 });
    this.encoder.port.onmessage = ({ data }) => {
      if (!this.closed) send(data);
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
    this.deaf = value;
    this.output.muted = value || !this.ready;
    if (value) this.keep([]);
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
  keep(ids: string[]) {
    for (const [id, q] of this.queued)
      if (!ids.includes(id)) {
        for (const source of q.sources) source.stop();
        this.queued.delete(id);
      }
  }
  speaking(id: string) {
    return (this.queued.get(id)?.active ?? 0) > this.ctx.currentTime;
  }
  play(id: string, pcm: ArrayBuffer) {
    if (
      this.closed ||
      this.deaf ||
      !this.ready ||
      this.ctx.state !== "running" ||
      !(pcm instanceof ArrayBuffer) ||
      pcm.byteLength !== 640
    )
      return;
    const q = this.queued.get(id) ?? {
      until: 0,
      active: 0,
      sources: new Set<AudioBufferSourceNode>(),
    };
    const now = this.ctx.currentTime;
    if (q.until > now + 0.24) return;
    const audio = this.ctx.createBuffer(1, 640, 16000),
      values = audio.getChannelData(0),
      bytes = new Uint8Array(pcm);
    let power = 0;
    for (let i = 0; i < 640; i++) {
      const v = (bytes[i] - 128) / 127;
      values[i] = (Math.sign(v) * (256 ** Math.abs(v) - 1)) / 255;
      power += values[i] * values[i];
    }
    const start = q.until > now ? q.until : now + 0.08;
    q.until = start + audio.duration;
    if (power / 640 > 0.0001) q.active = q.until + 0.2;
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
    this.keep([]);
    this.encoder?.port.close();
    this.input?.disconnect();
    this.encoder?.disconnect();
    this.output.pause();
    this.output.srcObject = null;
    this.mix.stream.getTracks().forEach((t) => t.stop());
    void this.ctx.close();
  }
}
