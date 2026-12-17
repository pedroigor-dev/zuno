import assert from "node:assert/strict";
import { test } from "node:test";
import type { Socket } from "socket.io-client";
import { VoiceSession, type VoiceView } from "../src/lib/voice-session";

function fixture(media: () => Promise<MediaStream>, direct = false) {
  const listeners = new Map<string, unknown>();
  const emitted: string[] = [];
  let view: VoiceView | undefined;
  const socket = {
    connected: true,
    on(event: string, handler: unknown) {
      listeners.set(event, handler);
    },
    off(event: string) {
      listeners.delete(event);
    },
    emit(event: string) {
      emitted.push(event);
    },
  } as unknown as Socket;
  const session = new VoiceSession(socket, {
    media,
    direct,
    changed: (v) => {
      view = v;
    },
  });
  return { session, listeners, emitted, view: () => view };
}

test("cancelling a pending microphone request stops a late stream without joining", async () => {
  let resolve!: (stream: MediaStream) => void;
  let stopped = 0;
  const f = fixture(
    () =>
      new Promise((r) => {
        resolve = r;
      }),
  );
  const joining = f.session.join("lounge");
  f.session.leave();
  resolve({ getTracks: () => [{ stop: () => stopped++ }] } as unknown as MediaStream);
  await joining;
  assert.equal(stopped, 1);
  assert.equal(f.view()?.status, "idle");
  assert.ok(!f.emitted.includes("voice.join"));
  f.session.dispose();
  assert.equal(f.listeners.size, 0);
});

test("denied microphone permission returns to idle with an actionable error", async () => {
  const f = fixture(async () => {
    throw new DOMException("Denied", "NotAllowedError");
  });
  await f.session.join("focus");
  assert.equal(f.view()?.status, "idle");
  assert.match(f.view()!.error, /microfone não foi autorizado/);
  assert.ok(!f.emitted.includes("voice.join"));
  f.session.dispose();
});

test("unmounting during capture releases late media and detaches socket listeners", async () => {
  let resolve!: (stream: MediaStream) => void;
  let stopped = false;
  const f = fixture(
    () =>
      new Promise((r) => {
        resolve = r;
      }),
  );
  const joining = f.session.join("lounge");
  f.session.dispose();
  resolve({
    getTracks: () => [
      {
        stop: () => {
          stopped = true;
        },
      },
    ],
  } as unknown as MediaStream);
  await joining;
  assert.equal(stopped, true);
  assert.equal(f.listeners.size, 0);
  assert.ok(!f.emitted.includes("voice.join"));
});

test("voice channel clicks are idempotent and switching cancels pending microphone capture", async () => {
  const captures: ((stream: MediaStream) => void)[] = [];
  let stopped = 0;
  const f = fixture(() => new Promise((resolve) => captures.push(resolve)));
  const first = f.session.enter("lounge");
  await f.session.enter("lounge");
  assert.equal(captures.length, 1);
  const second = f.session.enter("focus");
  assert.equal(captures.length, 2);
  f.session.leave();
  captures.forEach((resolve) =>
    resolve({ getTracks: () => [{ stop: () => stopped++ }] } as unknown as MediaStream),
  );
  await Promise.all([first, second]);
  assert.equal(stopped, 2);
  assert.equal(f.view()?.status, "idle");
  assert.ok(!f.emitted.includes("voice.join"));
  f.session.dispose();
});
test("declining direct voice never requests audio or joins", async () => {
  let capture = false;
  const f = fixture(async () => {
    capture = true;
    throw Error("unexpected");
  }, true);
  Object.defineProperty(globalThis, "window", {
    value: { confirm: () => false },
    configurable: true,
  });
  try {
    await f.session.join("lounge");
    assert.equal(capture, false);
    assert.equal(f.emitted.length, 0);
  } finally {
    Reflect.deleteProperty(globalThis, "window");
    f.session.dispose();
  }
});
