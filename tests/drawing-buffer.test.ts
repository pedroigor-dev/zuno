import assert from "node:assert/strict";
import test from "node:test";
import { DrawingBuffer, prepareDrawing } from "../src/lib/drawing-buffer";

const element = (version = 1) => ({
  id: "rect",
  type: "rectangle",
  x: 10,
  y: 20,
  width: 100,
  height: 50,
  version,
  versionNonce: version,
  isDeleted: false,
});
const scene = (version = 1) => ({ elements: [element(version)], files: {} });

test("a gesture coalesces into one checkpoint of its latest version", () => {
  const buffer = new DrawingBuffer();
  for (let version = 1; version <= 240; version++) buffer.stage(scene(version));
  assert.equal(buffer.take(), null, "nothing is prepared in the pointer path");
  assert.equal(buffer.dirty, true);
  assert.equal(buffer.checkpoint()?.drawing.elements[0].version, 240);
  assert.equal(buffer.checkpoint(), null, "no duplicate work when nothing changed");
  assert.equal(buffer.take()?.elements[0].version, 240);
  assert.equal(buffer.dirty, false);
});

test("offline checkpoint is serializable and can be sent on reconnect", () => {
  const buffer = new DrawingBuffer();
  buffer.stage(scene());
  const saved = buffer.checkpoint()!;
  assert.deepEqual(JSON.parse(saved.serialized), saved.drawing);
  assert.equal(buffer.dirty, true);
  assert.deepEqual(buffer.take(), saved.drawing);
});

test("failed in-flight requests cannot replace newer saved or unsaved edits", () => {
  for (const saveNewer of [true, false]) {
    const buffer = new DrawingBuffer();
    buffer.stage(scene(1));
    buffer.checkpoint();
    const inFlight = buffer.take()!;
    buffer.stage(scene(2));
    if (saveNewer) buffer.checkpoint();
    buffer.retry(inFlight);
    buffer.checkpoint();
    assert.equal(buffer.take()?.elements[0].version, 2);
  }
});

test("failed send with no newer edit retains its original batch", () => {
  const buffer = new DrawingBuffer();
  buffer.stage(scene());
  buffer.checkpoint();
  const batch = buffer.take()!;
  buffer.retry(batch);
  assert.equal(buffer.dirty, true);
  assert.deepEqual(buffer.take(), batch);
});

test("invalid latest scene stays dirty and can be fixed without losing the previous checkpoint", () => {
  const buffer = new DrawingBuffer();
  buffer.stage(scene());
  buffer.checkpoint();
  buffer.take();
  buffer.stage({ elements: Array.from({ length: 501 }, () => element()), files: {} });
  assert.throws(() => buffer.checkpoint());
  assert.equal(buffer.dirty, true, "an older acknowledgement must not clear its backup");
  buffer.stage(scene(3));
  buffer.checkpoint();
  assert.equal(buffer.take()?.elements[0].version, 3);
});

test("checkpoint preserves used images, text, deleted shapes and arrow points", () => {
  const file = {
    id: "photo",
    mimeType: "image/png",
    dataURL: "data:image/png;base64,AAAA",
    created: 1,
  };
  const source = {
    elements: [
      { ...element(), type: "image", fileId: "photo" },
      { ...element(), id: "text", type: "text", text: "Olá 👋", optional: undefined },
      {
        ...element(),
        id: "arrow",
        type: "arrow",
        points: [
          [0, 0],
          [20, 30],
        ],
      },
      { ...element(), id: "deleted", isDeleted: true },
      { ...element(), id: "embed", type: "embeddable" },
    ],
    files: { photo: file, unused: { ...file, id: "unused" } },
  };
  const result = prepareDrawing(source);
  assert.equal(result.drawing.elements.length, 4);
  assert.deepEqual(result.drawing.files, { photo: file });
  assert.equal(result.drawing.elements[1].text, "Olá 👋");
  assert.deepEqual(result.drawing.elements[2].points, [
    [0, 0],
    [20, 30],
  ]);
  assert.equal(result.drawing.elements[3].isDeleted, true);
  assert.throws(() =>
    prepareDrawing({ ...source, files: { photo: { ...file, mimeType: "image/svg+xml" } } }),
  );
});
