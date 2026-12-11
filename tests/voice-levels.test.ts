import { test } from "node:test";
import assert from "node:assert/strict";
import { rms, SpeakingLevels } from "../src/lib/voice-levels";
test("speech indicator ignores silence, holds across syllables and expires without audio", () => {
  const levels = new SpeakingLevels();
  assert.equal(rms(new Float32Array(1024)), 0);
  assert.ok(rms(new Float32Array([0.1, -0.1])) > 0.09);
  assert.equal(levels.sample("a", 0, 0), false);
  assert.equal(levels.sample("a", 0.1, 100), true);
  assert.equal(levels.sample("a", 0, 300), true);
  assert.equal(levels.sample("b", 0, 300), false);
  assert.equal(levels.sample("a", 0, 401), false);
  levels.sample("a", 0.1, 500);
  levels.drop("a");
  assert.equal(levels.sample("a", 0, 501), false);
});
