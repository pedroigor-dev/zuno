import assert from "node:assert/strict";
import { test } from "node:test";
import {
  decodeWorkspace,
  initialWorkspace,
  normalizeChannel,
  toggleReaction,
} from "../src/lib/model";

test("reaction toggles preserve other users' count and do not mutate the original", () => {
  const original = structuredClone(initialWorkspace.messages.geral);
  const reacted = toggleReaction(original, "seed-1", "✨");
  assert.deepEqual(reacted[0].reactions["✨"], { count: 5, selected: true });
  assert.deepEqual(original[0].reactions["✨"], { count: 4, selected: false });
  assert.deepEqual(toggleReaction(reacted, "seed-1", "✨"), original);
});

test("removing the only reaction removes its badge", () => {
  const added = toggleReaction(initialWorkspace.messages.geral, "seed-3", "🌱");
  const removed = toggleReaction(added, "seed-3", "🌱");
  assert.equal(removed[2].reactions["🌱"], undefined);
});

test("channel names normalize accents, whitespace and punctuation", () => {
  assert.equal(normalizeChannel("  Inspirações & café!!!  "), "inspiracoes-cafe");
  assert.equal(normalizeChannel("💜 !!!"), "");
  assert.equal(normalizeChannel("x".repeat(80)).length, 32);
});

test("saved workspace survives a JSON round trip", () => {
  assert.deepEqual(decodeWorkspace(JSON.stringify(initialWorkspace)), initialWorkspace);
});

test("corrupt, obsolete and incomplete storage is rejected", () => {
  for (const raw of [
    "invalid",
    "null",
    "{}",
    JSON.stringify({ ...initialWorkspace, version: 2 }),
    JSON.stringify({ ...initialWorkspace, communities: [] }),
    JSON.stringify({ ...initialWorkspace, messages: { geral: [{ content: "broken" }] } }),
  ]) {
    assert.equal(decodeWorkspace(raw), null);
  }
});
