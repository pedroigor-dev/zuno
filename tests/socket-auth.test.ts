import { test } from "node:test";
import assert from "node:assert/strict";
import { socketAuth } from "../src/lib/studio-client";

test("Studio keeps its room credentials and refreshes the ticket after a rename", async (t) => {
  const previous = process.env.NEXT_PUBLIC_SOCKET_ORIGIN;
  process.env.NEXT_PUBLIC_SOCKET_ORIGIN = "https://api.example.org";
  t.after(() => {
    if (previous === undefined) delete process.env.NEXT_PUBLIC_SOCKET_ORIGIN;
    else process.env.NEXT_PUBLIC_SOCKET_ORIGIN = previous;
  });
  let issued = 0;
  t.mock.method(globalThis, "fetch", async () => Response.json({ ticket: String(++issued) }));
  const fields = { roomId: "central", token: "example", name: "Visitante" };
  const auth = socketAuth(fields);
  assert.equal(typeof auth, "function");
  if (typeof auth !== "function") return;
  const connect = () => new Promise<Record<string, string>>((resolve) => void auth(resolve));
  assert.deepEqual(await connect(), { ...fields, ticket: "1" });
  fields.name = "Ana";
  assert.deepEqual(await connect(), { ...fields, ticket: "2" });
});
