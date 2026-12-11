import { test } from "node:test";
import assert from "node:assert/strict";
import { pointBounds, noteGeometry } from "../src/lib/board-geometry";

test("freehand bounds cover strokes going left and up, so dragging cannot clip them", () => {
  assert.deepEqual(
    pointBounds([
      { x: 400, y: 300 },
      { x: 100, y: 50 },
      { x: 800, y: 100 },
    ]),
    {
      x: 100,
      y: 50,
      width: 700,
      height: 250,
    },
  );
});

test("a maximum-length note fits inside its shape and the board at the bottom-right corner", () => {
  const note = noteGeometry({ x: 1599, y: 999 }, "a".repeat(200));
  assert.equal(note.x + note.width, 1600);
  assert.equal(note.y + note.height, 1000);
  assert.ok(note.height > 30 + 9 * 23);
});
