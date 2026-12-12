import assert from "node:assert/strict";
import { test } from "node:test";
import { captureMicrophone, setAudioOutput } from "../src/lib/voice-preferences";
import { observeSystemAppearance } from "../src/lib/system-appearance";
import { liveRoom } from "../src/lib/live-room";
import type { Socket } from "socket.io-client";

test("system appearance follows changes in both directions and removes listeners", () => {
  const queries = new Map<string, { matches: boolean; listeners: Set<() => void> }>();
  const changes: boolean[][] = [];
  const stop = observeSystemAppearance(
    (value) => {
      const item = { matches: false, listeners: new Set<() => void>() };
      queries.set(value, item);
      return {
        get matches() {
          return item.matches;
        },
        addEventListener: (_: string, fn: () => void) => item.listeners.add(fn),
        removeEventListener: (_: string, fn: () => void) => item.listeners.delete(fn),
      } as unknown as MediaQueryList;
    },
    (light, motion) => changes.push([light, motion]),
  );
  const light = queries.get("(prefers-color-scheme: light)")!;
  const motion = queries.get("(prefers-reduced-motion: reduce)")!;
  light.matches = true;
  light.listeners.forEach((fn) => fn());
  light.matches = false;
  light.listeners.forEach((fn) => fn());
  motion.matches = true;
  motion.listeners.forEach((fn) => fn());
  assert.deepEqual(changes, [
    [false, false],
    [true, false],
    [false, false],
    [false, true],
  ]);
  stop();
  assert.equal(light.listeners.size + motion.listeners.size, 0);
});

test("microphone gain controls the outgoing track and cleanup releases both streams", async () => {
  const original = Object.getOwnPropertyDescriptor(globalThis, "AudioContext");
  let rawStopped = 0,
    outgoingStopped = 0,
    closed = 0;
  const gain = { gain: { value: 1 }, connect: () => ({}) };
  const raw = {
    getTracks: () => [{ stop: () => rawStopped++, onended: null }],
  } as unknown as MediaStream;
  const outgoing = {
    getTracks: () => [{ stop: () => outgoingStopped++ }],
  } as unknown as MediaStream;
  class Context {
    createGain() {
      return gain;
    }
    createMediaStreamDestination() {
      return { stream: outgoing };
    }
    createMediaStreamSource() {
      return { connect: () => gain };
    }
    async resume() {}
    async close() {
      closed++;
    }
  }
  Object.defineProperty(globalThis, "AudioContext", { value: Context, configurable: true });
  try {
    const capture = await captureMicrophone("", 40, async () => raw);
    assert.equal(capture.stream, outgoing);
    assert.equal(gain.gain.value, 0.4);
    capture.gain(0);
    assert.equal(gain.gain.value, 0);
    capture.gain(100);
    assert.equal(gain.gain.value, 1);
    capture.stop();
    assert.deepEqual([rawStopped, outgoingStopped, closed], [1, 1, 1]);
  } finally {
    if (original) Object.defineProperty(globalThis, "AudioContext", original);
    else Reflect.deleteProperty(globalThis, "AudioContext");
  }
});

test("output selection is explicit and unsupported custom outputs fail visibly", async () => {
  let selected = "";
  await setAudioOutput(
    {
      setSinkId: async (id: string) => {
        selected = id;
      },
    } as HTMLAudioElement,
    "headset",
  );
  assert.equal(selected, "headset");
  await setAudioOutput({} as HTMLAudioElement, "");
  await assert.rejects(setAudioOutput({} as HTMLAudioElement, "headset"), /saída padrão/);
});

test("sidebar audio actions affect only the currently owned studio session", () => {
  const first = {} as Socket,
    second = {} as Socket;
  let muted = 0,
    deafened = 0;
  liveRoom.controls(first, { mute: () => muted++, deafen: () => deafened++ });
  liveRoom.open(first, "one");
  liveRoom.control("mute");
  liveRoom.control("deafen");
  assert.deepEqual([muted, deafened], [1, 1]);
  liveRoom.open(second, "two");
  liveRoom.control("mute");
  assert.equal(muted, 1);
  liveRoom.clear(second);
});
