import { test } from "node:test";
import assert from "node:assert/strict";
import type { Socket } from "socket.io-client";
import { liveRoom } from "../src/lib/live-room";
import { emptyVoice } from "../src/lib/voice-session";
test("sidebar discards stale rosters and events from a previous room", () => {
  const a = { id: "a" } as Socket,
    b = { id: "b" } as Socket;
  liveRoom.open(a, "first");
  liveRoom.channels(a, {
    revision: 2,
    lounge: [{ id: "a", session: "s", name: "Alice", muted: false, deafened: false }],
    focus: [],
  });
  liveRoom.channels(a, { revision: 1, lounge: [], focus: [] });
  assert.equal(liveRoom.getSnapshot().channels.lounge.length, 1);
  liveRoom.voice(a, { ...emptyVoice, speaking: ["a"] });
  assert.deepEqual(liveRoom.getSnapshot().voice?.speaking, ["a"]);
  liveRoom.open(b, "second");
  liveRoom.voice(a, { ...emptyVoice, speaking: ["a"] });
  liveRoom.clear(a);
  assert.equal(liveRoom.getSnapshot().roomId, "second");
  assert.equal(liveRoom.getSnapshot().channels.lounge.length, 0);
  assert.equal(liveRoom.getSnapshot().voice, null);
  liveRoom.clear(b);
  assert.equal(liveRoom.getSnapshot().roomId, "");
});
