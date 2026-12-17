"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { io, type Socket } from "socket.io-client";
import type {
  Operation,
  OperationResult,
  Presence,
  Room,
  VoiceChannels,
} from "../../shared/studio";
import { useStudioAuth } from "@/components/studio/studio-auth";
import { liveRoom } from "@/lib/live-room";
import { playSound } from "@/lib/sounds";
import { SOCKET_URL, socketAuth, rememberRoom } from "@/lib/studio-client";
export type OperationInput = Operation extends infer O
  ? O extends Operation
    ? Omit<O, "id">
    : never
  : never;
export function useStudioRoom(roomId: string, token: string, name: string) {
  const { account, refresh } = useStudioAuth();
  const owner = account?.user?.id;
  const [room, setRoom] = useState<Room>();
  const [status, setStatus] = useState<"connecting" | "connected" | "offline" | "error">(
    "connecting",
  );
  const [error, setError] = useState("");
  const [people, setPeople] = useState<Presence[]>([]);
  const ref = useRef<Socket | undefined>(undefined);
  const handshake = useRef<{ roomId: string; token: string; name: string } | null>(null);
  const latestName = useRef(name);
  latestName.current = name;
  const [socket, setSocket] = useState<Socket | null>(null);
  const accept = useCallback(
    (next: Room) =>
      setRoom((current) => (!current || next.revision >= current.revision ? next : current)),
    [],
  );
  useEffect(() => {
    if (!token || !latestName.current) return;
    setStatus("connecting");
    const fields = { roomId, token, name: latestName.current };
    handshake.current = fields;
    const socket = io(SOCKET_URL || window.location.origin, {
      // A pending namespace handshake must not outlive this room's cleanup.
      // Keep it independent from the long-lived communities connection.
      forceNew: true,
      auth: socketAuth(fields),
      withCredentials: true,
      transports: ["websocket"],
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
    });
    ref.current = socket;
    setSocket(socket);
    socket.on("connect", () => {
      liveRoom.open(socket, roomId);
      setStatus("connected");
      setError("");
    });
    socket.on("disconnect", (reason) => {
      if (reason === "io server disconnect") void refresh();
      liveRoom.clear(socket);
      setStatus("offline");
      setPeople([]);
    });
    socket.on("connect_error", (e: Error) => {
      setStatus("error");
      setError(
        e.message === "websocket error"
          ? "Não foi possível conectar à API. Confira se o backend está ligado."
          : e.message,
      );
    });
    socket.on("room.snapshot", (next: Room) => {
      accept(next);
      if (owner) rememberRoom(next, token, owner);
    });
    socket.on("room.presence", setPeople);
    socket.on("room.revoked", () => {
      setRoom(undefined);
      setPeople([]);
      setError("Seu acesso à comunidade foi removido.");
      liveRoom.clear(socket);
      socket.disconnect();
    });
    socket.on("voice.channels", (channels: VoiceChannels) => liveRoom.channels(socket, channels));
    return () => {
      liveRoom.clear(socket);
      socket.disconnect();
      ref.current = undefined;
      handshake.current = null;
    };
  }, [roomId, token, accept, owner, refresh]);
  useEffect(() => {
    // Keep Socket.IO's ticket callback installed for every reconnect.
    const fields = handshake.current;
    if (!socket || socket !== ref.current || !fields || !name || fields.name === name) return;
    fields.name = name;
    if (!socket.connected) return;
    socket
      .timeout(5000)
      .emit(
        "room.rename",
        name,
        (timeout: Error | null, result?: { ok: boolean; error?: string }) => {
          if (ref.current !== socket) return;
          if (timeout || !result?.ok)
            setError(
              result?.error || "Não foi possível atualizar seu nome na sala. Tente novamente.",
            );
        },
      );
  }, [socket, name]);
  const send = useCallback(
    (input: OperationInput): Promise<OperationResult> =>
      new Promise((resolve) => {
        const socket = ref.current;
        if (!socket?.connected) {
          const result: OperationResult = {
            ok: false,
            error: "Você está desconectado. Reconecte antes de compartilhar alterações.",
          };
          setError(result.error);
          playSound("error");
          resolve(result);
          return;
        }
        socket
          .timeout(8000)
          .emit(
            "room.operation",
            { ...input, id: crypto.randomUUID() },
            (timeout: Error | null, result: OperationResult) => {
              if (timeout || !result) {
                const failure: OperationResult = {
                  ok: false,
                  error:
                    "A confirmação demorou. Confira a versão compartilhada antes de tentar novamente.",
                };
                setError(failure.error);
                playSound("error");
                resolve(failure);
                return;
              }
              if (result.room) accept(result.room);
              setError(result.ok ? "" : result.error);
              if (!result.ok) playSound("error");
              resolve(result);
            },
          );
      }),
    [accept],
  );
  return { room, status, error, people, send, socket, clearError: () => setError("") };
}
