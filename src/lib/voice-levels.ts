/** A short release avoids flicker between syllables. No audio is retained or transmitted here. */
export class SpeakingLevels {
  private last = new Map<string, number>();
  sample(id: string, level: number, now: number) {
    if (level > 0.025) this.last.set(id, now);
    return now - (this.last.get(id) ?? -Infinity) < 300;
  }
  drop(id: string) {
    this.last.delete(id);
  }
}
export function rms(samples: Float32Array) {
  let energy = 0;
  for (const sample of samples) energy += sample * sample;
  return Math.sqrt(energy / Math.max(1, samples.length));
}
export class VoiceLevelMeter {
  private context?: AudioContext;
  private streams = new Map<
    string,
    { source: MediaStreamAudioSourceNode; analyser: AnalyserNode; data: Float32Array<ArrayBuffer> }
  >();
  private levels = new SpeakingLevels();
  constructor() {
    if (typeof AudioContext !== "undefined") {
      try {
        this.context = new AudioContext();
        void this.context.resume().catch(() => {});
      } catch {
        /* RTP stats remain available. */
      }
    }
  }
  watch(id: string, stream: MediaStream) {
    this.drop(id);
    if (!this.context) return;
    try {
      const source = this.context.createMediaStreamSource(stream),
        analyser = this.context.createAnalyser();
      analyser.fftSize = 1024;
      source.connect(analyser); // Deliberately no connection to speakers.
      this.streams.set(id, { source, analyser, data: new Float32Array(1024) });
    } catch {
      /* A closed stream must not interrupt the call. */
    }
  }
  speaking(id: string, fallback: number, now: number) {
    const stream = this.streams.get(id);
    if (stream && this.context?.state === "running") {
      stream.analyser.getFloatTimeDomainData(stream.data);
      return this.levels.sample(id, rms(stream.data), now);
    }
    return this.levels.sample(id, fallback, now);
  }
  drop(id: string) {
    const stream = this.streams.get(id);
    stream?.source.disconnect();
    stream?.analyser.disconnect();
    this.streams.delete(id);
    this.levels.drop(id);
  }
  close() {
    for (const id of this.streams.keys()) this.drop(id);
    void this.context?.close().catch(() => {});
    this.context = undefined;
  }
}
