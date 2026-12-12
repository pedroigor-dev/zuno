import { test } from "node:test";
import assert from "node:assert/strict";
import { archiveLocalCommunities, ARCHIVE_KEY } from "../src/lib/archive-local-communities";
import { initialWorkspace, personalWorkspace } from "../src/lib/model";
test("legacy reset archives exact messages and preferences before clearing communities, only once", () => {
  const original = JSON.stringify({
    ...initialWorkspace,
    communities: [personalWorkspace],
    joined: ["personal"],
    messages: {
      "personal-notes": [
        {
          id: "old",
          author: "Pedro",
          content: "Preservar",
          time: "12:00",
          avatar: 4,
          reactions: {},
          own: true,
        },
      ],
    },
  });
  const map = new Map([["zuno.workspace.v1", original]]);
  const storage = {
    getItem: (k: string) => map.get(k) || null,
    setItem: (k: string, v: string) => {
      map.set(k, v);
    },
  };
  const clean = JSON.parse(archiveLocalCommunities(storage)!);
  assert.equal(map.get(ARCHIVE_KEY), original);
  assert.deepEqual(clean.communities, []);
  assert.deepEqual(clean.messages, {});
  assert.deepEqual(clean.preferences, initialWorkspace.preferences);
  map.set("zuno.workspace.v1", original);
  assert.equal(archiveLocalCommunities(storage), original, "later updates are not erased");
});
test("storage failure prevents reset and retry cannot overwrite the original archive", () => {
  const original = JSON.stringify(initialWorkspace),
    map = new Map([["zuno.workspace.v1", original]]);
  const storage = {
    getItem: (k: string) => map.get(k) || null,
    setItem: (k: string, v: string) => {
      if (k === ARCHIVE_KEY) throw Error("quota");
      map.set(k, v);
    },
  };
  assert.throws(() => archiveLocalCommunities(storage), /quota/);
  assert.equal(map.get("zuno.workspace.v1"), original);
  map.set(ARCHIVE_KEY, "original backup");
  storage.setItem = (k, v) => {
    if (k.includes("shared-reset")) throw Error("quota");
    map.set(k, v);
  };
  assert.throws(() => archiveLocalCommunities(storage));
  assert.equal(map.get(ARCHIVE_KEY), "original backup");
  assert.throws(() => archiveLocalCommunities(storage));
  assert.equal(map.get(ARCHIVE_KEY), "original backup");
});
