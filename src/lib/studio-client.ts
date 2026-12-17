import { playSound } from "./sounds";
import type { Room } from "../../shared/studio";
// A same-origin reverse proxy keeps Secure/SameSite cookies working on temporary HTTPS domains.
export const API_URL =
  process.env.NEXT_PUBLIC_STUDIO_API_URL === "same-origin"
    ? ""
    : process.env.NEXT_PUBLIC_STUDIO_API_URL || "http://localhost:3002";
export const SOCKET_URL = process.env.NEXT_PUBLIC_SOCKET_ORIGIN || API_URL;

// Socket.IO invokes this again on reconnect. Never expose the HttpOnly session.
export function socketAuth(fields: Record<string, string> = {}) {
  if (!process.env.NEXT_PUBLIC_SOCKET_ORIGIN) return fields;
  return async (done: (value: Record<string, string>) => void) => {
    try {
      const response = await fetch("/auth/socket-ticket", {
        method: "POST",
        credentials: "same-origin",
        cache: "no-store",
        signal: AbortSignal.timeout(10000),
      });
      if (!response.ok) throw new Error();
      const { ticket } = await response.json();
      done({ ...fields, ticket });
    } catch {
      done({ ...fields, ticket: "" });
    }
  };
}
export type RecentRoom = { id: string; title: string; challengeId: string; token: string };
export function recentRooms(owner: string): RecentRoom[] {
  try {
    const items = JSON.parse(localStorage.getItem("zuno.studio.rooms." + owner) || "[]");
    return Array.isArray(items)
      ? items
          .filter(
            (r) =>
              typeof r.id === "string" &&
              typeof r.token === "string" &&
              typeof r.title === "string",
          )
          .slice(0, 12)
      : [];
  } catch {
    return [];
  }
}
export function rememberRoom(room: Room, token: string, owner: string) {
  if (!owner || owner.startsWith("guest:")) return;
  try {
    localStorage.setItem(
      "zuno.studio.rooms." + owner,
      JSON.stringify(
        [
          { id: room.id, title: room.title, challengeId: room.challengeId, token },
          ...recentRooms(owner).filter((r) => r.id !== room.id),
        ].slice(0, 12),
      ),
    );
  } catch {
    /* The room is still accessible through its invite URL. */
  }
}
export function roomUrl(id: string, token: string) {
  return `/studio/${id}#key=${token}`;
}
export function participantName(owner: string) {
  try {
    return localStorage.getItem("zuno.studio.name." + owner) || "";
  } catch {
    return "";
  }
}
export async function createStudioRoom(title: string, challengeId: string) {
  const response = await fetch(`${API_URL}/rooms`, {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ title, challengeId }),
    signal: AbortSignal.timeout(10000),
  });
  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    throw new Error(body.message || "Não foi possível criar a sala.");
  }
  const result = (await response.json()) as { room: Room; token: string };
  playSound("room");
  return result;
}
