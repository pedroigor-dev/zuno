import assert from "node:assert/strict";
import { test } from "node:test";
import {
  decodeWorkspace,
  initialWorkspace,
  normalizeChannel,
  toggleReaction,
  removeDemoData,
  personalWorkspace,
  type Message,
} from "../src/lib/model";

const fixture: Message[] = [
  {
    id: "message-1",
    author: "Teste",
    avatar: 0,
    content: "Mensagem real",
    time: "12:00",
    reactions: { "✨": { count: 4, selected: false } },
  },
];

test("reaction toggles preserve other users' count and do not mutate the original", () => {
  const original = structuredClone(fixture);
  const reacted = toggleReaction(original, "message-1", "✨");
  assert.deepEqual(reacted[0].reactions["✨"], { count: 5, selected: true });
  assert.deepEqual(original[0].reactions["✨"], { count: 4, selected: false });
  assert.deepEqual(toggleReaction(reacted, "message-1", "✨"), original);
});

test("removing the only reaction removes its badge", () => {
  const added = toggleReaction(fixture, "message-1", "🌱");
  const removed = toggleReaction(added, "message-1", "🌱");
  assert.equal(removed[0].reactions["🌱"], undefined);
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
    JSON.stringify({ ...initialWorkspace, communities: [{ id: "invalid", channels: [] }] }),
    JSON.stringify({ ...initialWorkspace, messages: { geral: [{ content: "broken" }] } }),
  ]) {
    assert.equal(decodeWorkspace(raw), null);
  }
});

test("clean installs have no demo accounts, groups or messages", () => {
  assert.equal(initialWorkspace.communities.length, 0);
  assert.deepEqual(initialWorkspace.messages, {});
  assert.equal(initialWorkspace.preferences.name, "");
});

test("migration removes only seeded content, preserves authored work and Studio associations", () => {
  const demo = {
    ...personalWorkspace,
    id: "orbita",
    name: "Órbita criativa",
    channels: [{ id: "geral", name: "geral", description: "" }],
  };
  const value = {
    ...structuredClone(initialWorkspace),
    communities: [demo],
    joined: ["orbita"],
    messages: { geral: [{ ...fixture[0], id: "seed-1" }] },
  };
  assert.equal(removeDemoData(value).communities.length, 0);
  const kept = removeDemoData(value, ["orbita"]);
  assert.equal(kept.communities[0].id, "orbita");
  assert.deepEqual(kept.messages.geral, []);
  assert.deepEqual(removeDemoData(kept, ["orbita"]), kept);
  value.messages.geral.push(fixture[0]);
  const authored = removeDemoData(value);
  assert.equal(authored.communities.length, 1);
  assert.deepEqual(authored.messages.geral, fixture);
  assert.equal(value.messages.geral.length, 2);
});
