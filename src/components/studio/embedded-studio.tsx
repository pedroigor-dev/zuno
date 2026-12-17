"use client";
import type { VoiceChannel } from "../../../shared/studio";
import { communityRequest } from "@/lib/community-client";
import { useEffect, useState } from "react";
import { createStudioRoom, recentRooms, rememberRoom, type RecentRoom } from "@/lib/studio-client";
import { StudioRoom } from "./studio-room";
import { StudioAuthGate, useStudioAuth } from "./studio-auth";

const pending = new Map<string, Promise<RecentRoom>>();
function openRoom(key: string, title: string, owner: string) {
  if (pending.has(key)) return pending.get(key)!;
  const promise = (async () => {
    let id: string | null = null;
    try {
      id = localStorage.getItem(key);
    } catch {}
    const found = recentRooms(owner).find((r) => r.id === id);
    if (found) return found;
    // Older builds kept one list. Recover only a room already linked to this account.
    if (id && key.startsWith("zuno.studio.community." + owner + ".")) {
      try {
        const legacy = JSON.parse(localStorage.getItem("zuno.studio.rooms") || "[]");
        const room =
          Array.isArray(legacy) &&
          legacy.find(
            (r) => r?.id === id && typeof r.token === "string" && typeof r.title === "string",
          );
        if (room) {
          rememberRoom(room, room.token, owner);
          return room as RecentRoom;
        }
      } catch {}
    }
    const result = await createStudioRoom(`${title} · Studio`.slice(0, 70), "free");
    rememberRoom(result.room, result.token, owner);
    try {
      localStorage.setItem(key, result.room.id);
    } catch {}
    return { ...result.room, token: result.token };
  })().finally(() => pending.delete(key));
  pending.set(key, promise);
  return promise;
}
function OpenWorkspace({
  communityId,
  title,
  name,
  onExit,
  voiceChannel,
  voiceJoinRequest,
  shared,
}: {
  communityId: string;
  title: string;
  name: string;
  onExit: () => void;
  voiceChannel?: VoiceChannel;
  voiceJoinRequest?: number;
  shared?: boolean;
}) {
  const { account } = useStudioAuth();
  const [room, setRoom] = useState<RecentRoom>(),
    [error, setError] = useState(""),
    [retry, setRetry] = useState(0);
  useEffect(() => {
    let alive = true;
    setError("");
    setRoom(undefined);
    void (
      shared
        ? communityRequest(`/` + communityId + `/studio`).then((result) => {
            rememberRoom(result.room, result.token, account!.user!.id);
            return { ...result.room, token: result.token } as RecentRoom;
          })
        : openRoom(
            `zuno.studio.community.${account!.user!.id}.${communityId}`,
            title,
            account!.user!.id,
          )
    )
      .then((r) => {
        if (alive) setRoom(r);
      })
      .catch((e) => {
        if (alive) setError(e.message);
      });
    return () => {
      alive = false;
    };
  }, [communityId, title, account?.user?.id, retry, shared]);
  if (error)
    return (
      <div className="studio-auth-gate">
        <h2>Não conseguimos abrir a bancada.</h2>
        <p role="alert">{error}</p>
        <button className="studio-primary" onClick={() => setRetry((n) => n + 1)}>
          Tentar novamente
        </button>
      </div>
    );
  if (!room)
    return (
      <div className="studio-loading" role="status">
        Abrindo o Studio da comunidade…
      </div>
    );
  return (
    <StudioRoom
      key={room.id}
      roomId={room.id}
      embeddedToken={room.token}
      embeddedName={name}
      onExit={onExit}
      voiceChannel={voiceChannel}
      voiceJoinRequest={voiceJoinRequest}
    />
  );
}
export function EmbeddedStudio(props: {
  shared?: boolean;
  communityId: string;
  title: string;
  name: string;
  onExit: () => void;
  voiceChannel?: VoiceChannel;
  voiceJoinRequest?: number;
}) {
  return (
    <section id="main-content" className="embedded-studio" aria-label="Zuno Studio">
      <StudioAuthGate>
        <OpenWorkspace {...props} />
      </StudioAuthGate>
    </section>
  );
}
