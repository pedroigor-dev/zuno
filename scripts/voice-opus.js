import { Application, createDecoder, createEncoder } from "libopus-wasm";

// Mono wideband, 60 ms. One independent decoder per remote talker.
const format = { sampleRate: 16000, channels: 1 };
const encoder = await createEncoder({
  ...format,
  application: Application.Voip,
  frameSize: 960,
  bitrate: 32000,
  complexity: 8,
  vbr: false,
});
const pool = await Promise.all(
  Array.from({ length: 5 }, () => createDecoder({ ...format, maxFrameSize: 960 })),
);
const decoders = new Map();
self.onmessage = ({ data }) => {
  if (data.keep) {
    for (const [id, d] of decoders)
      if (!data.keep.includes(id)) {
        decoders.delete(id);
        d.reset();
        pool.push(d);
      }
  } else if (data.samples) {
    const packet = encoder.encodeFloat(data.samples);
    if (packet.length !== 240) throw Error("Unexpected Opus size");
    self.postMessage({ packet, epoch: data.epoch });
  } else if (data.packet) {
    let decoder = decoders.get(data.id);
    if (!decoder) {
      decoder = pool.pop();
      if (!decoder) return;
      decoders.set(data.id, decoder);
    }
    // Invalid data from one participant must not stop the other streams.
    try {
      const samples = decoder.decodeFloat(data.packet);
      if (samples.length === 960) self.postMessage({ samples, id: data.id });
    } catch {
      decoder.reset();
    }
  }
};
self.postMessage("ready");
