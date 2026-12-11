import assert from "node:assert/strict";
import { test } from "node:test";
import { initialWorkspace, decodeWorkspace } from "../src/lib/model";
import { allowsSound, configureSounds, playSound, unlockSounds } from "../src/lib/sounds";

test("old workspaces keep their messages and receive safe appearance/audio defaults", () => {
  const old = {
    ...initialWorkspace,
    preferences: {
      name: "Pedro",
      status: "Criando",
      theme: "ocean",
      compact: true,
      reducedMotion: false,
    },
  };
  const restored = decodeWorkspace(JSON.stringify(old))!;
  assert.equal(restored.preferences.name, "Pedro");
  assert.equal(restored.preferences.theme, "ocean");
  assert.equal(restored.preferences.appearance, "dark");
  assert.equal(restored.preferences.effects, "balanced");
  assert.equal(restored.preferences.soundVolume, 25);
  assert.deepEqual(restored.messages, old.messages);
});

test("invalid stored preferences cannot force extreme volume/font or enable quiet accidentally", () => {
  const result = decodeWorkspace(
    JSON.stringify({
      ...initialWorkspace,
      preferences: {
        ...initialWorkspace.preferences,
        appearance: "invalid",
        effects: "invalid",
        soundVolume: 900,
        fontSize: -1,
        quiet: "false",
        sounds: null,
      },
    }),
  )!;
  assert.equal(result.preferences.appearance, "dark");
  assert.equal(result.preferences.effects, "balanced");
  assert.equal(result.preferences.soundVolume, 100);
  assert.equal(result.preferences.fontSize, 14);
  assert.equal(result.preferences.quiet, false);
  assert.equal(result.preferences.sounds, true);
});

test("audio respects global mute, focus mode, volume and individual event categories", () => {
  const p = initialWorkspace.preferences;
  for (const event of ["room", "message", "success", "error"] as const) {
    assert.equal(allowsSound(event, p), true);
    for (const override of [{ quiet: true }, { sounds: false }, { soundVolume: 0 }])
      assert.equal(allowsSound(event, { ...p, ...override }), false);
  }
  assert.equal(allowsSound("room", { ...p, soundRooms: false }), false);
  assert.equal(allowsSound("message", { ...p, soundMessages: false }), false);
  assert.equal(allowsSound("error", { ...p, soundActions: false }), false);
  assert.equal(allowsSound("room", { ...p, soundMessages: false }), true);
});

test("audio never requires a browser or autoplay to render the app", () => {
  configureSounds(initialWorkspace.preferences);
  assert.doesNotThrow(unlockSounds);
  assert.equal(playSound("room"), false);
});

test("one audio context is reused, bursts are limited and muting stops active tones", () => {
  let created = 0,
    started = 0,
    stopped = 0,
    disconnected = 0;
  const nodes: { onended?: () => void }[] = [];
  class FakeContext {
    state = "running";
    currentTime = 1;
    destination = {};
    constructor() {
      created++;
    }
    createOscillator() {
      const node = {
        frequency: { value: 0 },
        type: "",
        onended: undefined as undefined | (() => void),
        connect: (gain: unknown) => gain,
        start: () => started++,
        stop: () => stopped++,
        disconnect: () => disconnected++,
      };
      nodes.push(node);
      return node;
    }
    createGain() {
      return {
        gain: {
          setValueAtTime() {},
          linearRampToValueAtTime() {},
          exponentialRampToValueAtTime() {},
        },
        connect() {},
        disconnect: () => disconnected++,
      };
    }
  }
  const w = Object.getOwnPropertyDescriptor(globalThis, "window");
  const a = Object.getOwnPropertyDescriptor(globalThis, "AudioContext");
  Object.defineProperty(globalThis, "window", {
    value: { AudioContext: FakeContext },
    configurable: true,
  });
  Object.defineProperty(globalThis, "AudioContext", { value: FakeContext, configurable: true });
  try {
    configureSounds(initialWorkspace.preferences);
    unlockSounds();
    unlockSounds();
    assert.equal(created, 1);
    assert.equal(playSound("room"), true);
    assert.equal(started, 3);
    assert.equal(playSound("room"), false);
    configureSounds({ ...initialWorkspace.preferences, quiet: true });
    assert.equal(stopped, 6); // scheduled finish + immediate cancellation
    assert.equal(playSound("message"), false);
    nodes.forEach((n) => n.onended?.());
    assert.equal(disconnected, 6);
  } finally {
    if (w) Object.defineProperty(globalThis, "window", w);
    else Reflect.deleteProperty(globalThis, "window");
    if (a) Object.defineProperty(globalThis, "AudioContext", a);
    else Reflect.deleteProperty(globalThis, "AudioContext");
  }
});

test("voice entry sound respects room sounds, focus mode and global mute", () => {
  const p = initialWorkspace.preferences;
  assert.equal(
    allowsSound("voiceJoin", {
      ...p,
      sounds: true,
      soundRooms: true,
      soundVolume: 50,
      quiet: false,
    }),
    true,
  );
  assert.equal(allowsSound("voiceJoin", { ...p, soundRooms: false }), false);
  assert.equal(allowsSound("voiceJoin", { ...p, quiet: true }), false);
  assert.equal(allowsSound("voiceJoin", { ...p, sounds: false }), false);
});
