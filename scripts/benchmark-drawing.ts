import { performance } from "node:perf_hooks";
import { DrawingBuffer, prepareDrawing } from "../src/lib/drawing-buffer";

// CPU/checkpoint microbenchmark, not a browser FPS benchmark. No network or user data.
const elements = Array.from({ length: 400 }, (_, i) => ({
  id: `shape-${i}`,
  type: i === 0 ? "image" : "rectangle",
  fileId: i === 0 ? "photo" : null,
  x: i * 2,
  y: i,
  width: 100,
  height: 50,
  version: 1,
  versionNonce: 1,
  isDeleted: false,
  strokeColor: "#000000",
  backgroundColor: "transparent",
}));
const source = {
  elements,
  files: {
    photo: {
      id: "photo",
      mimeType: "image/png",
      created: 1,
      dataURL: `data:image/png;base64,${"A".repeat(400000)}`,
    },
  },
};
const events = 240;
for (let i = 0; i < 10; i++) prepareDrawing(source);
for (let run = 1; run <= 3; run++) {
  let start = performance.now();
  for (let i = 0; i < events; i++) prepareDrawing(source);
  const eagerMs = performance.now() - start;
  const buffer = new DrawingBuffer();
  start = performance.now();
  for (let i = 0; i < events; i++) buffer.stage(source);
  buffer.checkpoint();
  const bufferedMs = performance.now() - start;
  console.log(
    JSON.stringify({
      run,
      events,
      shapes: elements.length,
      imageBytes: 300000,
      eagerMs: +eagerMs.toFixed(2),
      bufferedMs: +bufferedMs.toFixed(2),
      checkpoints: "240 → 1",
    }),
  );
}
