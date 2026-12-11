import type { Socket } from "socket.io-client";
import type { VoiceChannels } from "../../shared/studio";
import type { VoiceView } from "./voice-session";

const empty = {
  roomId: "",
  channels: { revision: -1, lounge: [], focus: [] } as VoiceChannels,
  voice: null as VoiceView | null,
  selfId: "",
};
let snapshot = empty;
let owner: Socket | null = null;
const listeners = new Set<() => void>();
function emit() {
  for (const listener of listeners) listener();
}
export const liveRoom = {
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
  getSnapshot: () => snapshot,
  getServerSnapshot: () => empty,
  open(socket: Socket, roomId: string) {
    owner = socket;
    snapshot = { ...empty, roomId };
    emit();
  },
  channels(socket: Socket, channels: VoiceChannels) {
    if (socket !== owner || channels.revision < snapshot.channels.revision) return;
    snapshot = { ...snapshot, channels, selfId: socket.id || "" };
    emit();
  },
  voice(socket: Socket, voice: VoiceView) {
    if (socket !== owner) return;
    snapshot = { ...snapshot, voice, selfId: socket.id || "" };
    emit();
  },
  clear(socket: Socket) {
    if (socket === owner) {
      snapshot = empty;
      owner = null;
      emit();
    }
  },
};
