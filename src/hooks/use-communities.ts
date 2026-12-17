"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { io } from "socket.io-client";
import { useStudioAuth } from "@/components/studio/studio-auth";
import { communityRequest } from "@/lib/community-client";
import { socketAuth, SOCKET_URL } from "@/lib/studio-client";
import type { Community, Message } from "@/lib/model";

export function useCommunities(channelId: string) {
  const central = channelId.startsWith("central-") || channelId.startsWith("open-");
  const connection = useRef<ReturnType<typeof io> | null>(null);
  const watching = useRef(central);
  watching.current = central;
  useEffect(() => {
    if (connection.current?.connected) connection.current.emit("central.watch", central);
  }, [central]);
  const { account, refresh: refreshAuth } = useStudioAuth();
  const userId = account?.user?.id;
  const [communities, setCommunities] = useState<Community[]>([]);
  const [messages, setMessages] = useState<Record<string, Message[]>>({});
  const [more, setMore] = useState<Record<string, boolean>>({});
  const [error, setError] = useState("");
  const [connected, setConnected] = useState(false);
  const current = useRef({ channelId, userId });
  current.current = { channelId, userId };
  const channelRef = useRef<string[]>([]);
  const historyRequests = useRef(new Map<string, number>());
  const refreshRequest = useRef(0);
  const history = useCallback(async (id: string, before?: string) => {
    const user = current.current.userId;
    if (!user || !channelRef.current.includes(id)) return;
    const request = (historyRequests.current.get(id) || 0) + 1;
    historyRequests.current.set(id, request);
    const result = await communityRequest<{ messages: Message[]; hasMore: boolean }>(
      `/channels/${id}/messages${before ? `?before=${encodeURIComponent(before)}` : ""}`,
    );
    if (
      current.current.userId !== user ||
      historyRequests.current.get(id) !== request ||
      !channelRef.current.includes(id)
    )
      return;
    setMessages((all) => ({
      ...all,
      [id]: before
        ? [...result.messages, ...(all[id] || [])].filter(
            (m, i, list) => list.findIndex((v) => v.id === m.id) === i,
          )
        : result.messages,
    }));
    setMore((all) => ({ ...all, [id]: result.hasMore }));
  }, []);
  const refresh = useCallback(async () => {
    const user = current.current.userId;
    if (!user) return;
    const request = ++refreshRequest.current;
    const result = await communityRequest<Community[]>("?central=1");
    if (current.current.userId !== user || request !== refreshRequest.current) return;
    channelRef.current = result.flatMap((c) => c.channels.map((ch) => ch.id));
    setMessages((all) =>
      Object.fromEntries(Object.entries(all).filter(([id]) => channelRef.current.includes(id))),
    );
    setMore((all) =>
      Object.fromEntries(Object.entries(all).filter(([id]) => channelRef.current.includes(id))),
    );
    setCommunities(result);
    await history(current.current.channelId);
    setError("");
    return result;
  }, [history]);
  useEffect(() => {
    setCommunities([]);
    setMessages({});
    setMore({});
    setConnected(false);
    channelRef.current = [];
    if (!userId) return;
    let alive = true,
      timer: ReturnType<typeof setTimeout> | undefined;
    const sync = () => {
      clearTimeout(timer);
      timer = setTimeout(() => void refresh().catch((e) => alive && setError(e.message)), 80);
    };
    const socket = io(`${SOCKET_URL}/communities`, {
      forceNew: true,
      auth: socketAuth(),
      withCredentials: true,
      transports: ["websocket", "polling"],
    });
    connection.current = socket;
    socket.on("central.changed", sync);
    socket.on("connect", () => {
      if (alive) {
        socket.emit("central.watch", watching.current);
        setConnected(true);
        sync();
      }
    });
    socket.on("disconnect", (reason) => {
      if (!alive) return;
      setConnected(false);
      if (reason === "io server disconnect") void refreshAuth();
    });
    socket.on(
      "connect_error",
      () => alive && setError("Comunidades desconectadas. Tentando reconectar…"),
    );
    socket.on("community.changed", sync);
    // Periodic repair also covers an event lost between HTTP and socket reconnection.
    const interval = setInterval(() => {
      if (document.visibilityState === "visible") sync();
    }, 30000);
    sync();
    return () => {
      alive = false;
      clearTimeout(timer);
      clearInterval(interval);
      connection.current = null;
      socket.disconnect();
    };
  }, [userId, refresh, refreshAuth]);
  useEffect(() => {
    void history(channelId).catch((e) => setError(e.message));
  }, [channelId, history]);
  const act = useCallback(
    async (path: string, method: string, data?: unknown) => {
      const result = await communityRequest(path, method, data);
      // A confirmed write must not be retried just because the follow-up read failed.
      await refresh().catch((e) => setError(e.message));
      return result;
    },
    [refresh],
  );
  return {
    communities,
    messages,
    more,
    error,
    connected,
    refresh,
    act,
    loadOlder: () => history(channelId, messages[channelId]?.[0]?.id),
  };
}
