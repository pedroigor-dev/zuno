export type VoicePreferences = {
  input: string;
  output: string;
  inputVolume: number;
  outputVolume: number;
};
const defaults: VoicePreferences = { input: "", output: "", inputVolume: 100, outputVolume: 80 };
let current = defaults;
let loaded = false;
const listeners = new Set<() => void>();
export const voicePreferences = {
  read() {
    if (!loaded && typeof window !== "undefined") {
      loaded = true;
      try {
        const v = JSON.parse(localStorage.getItem("zuno.voice.devices.v1") || "{}");
        current = {
          input: typeof v.input === "string" ? v.input : "",
          output: typeof v.output === "string" ? v.output : "",
          inputVolume: Number.isFinite(v.inputVolume)
            ? Math.max(0, Math.min(100, v.inputVolume))
            : 100,
          outputVolume: Number.isFinite(v.outputVolume)
            ? Math.max(0, Math.min(100, v.outputVolume))
            : 80,
        };
      } catch {}
    }
    return current;
  },
  server: () => defaults,
  subscribe(fn: () => void) {
    listeners.add(fn);
    return () => {
      listeners.delete(fn);
    };
  },
  set(patch: Partial<VoicePreferences>) {
    current = { ...voicePreferences.read(), ...patch };
    try {
      localStorage.setItem("zuno.voice.devices.v1", JSON.stringify(current));
    } catch {}
    listeners.forEach((fn) => fn());
  },
};
export type MicrophoneCapture = {
  stream: MediaStream;
  raw: MediaStream;
  gain: (value: number) => void;
  stop: () => void;
};
export async function captureMicrophone(
  input: string,
  volume: number,
  media?: () => Promise<MediaStream>,
): Promise<MicrophoneCapture> {
  const raw = await (media
    ? media()
    : navigator.mediaDevices.getUserMedia({
        video: false,
        audio: {
          ...(input ? { deviceId: { exact: input } } : {}),
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: false,
        },
      }));
  let context: AudioContext | undefined;
  try {
    if (typeof AudioContext === "undefined")
      return {
        stream: raw,
        raw,
        gain: () => {},
        stop: () => raw.getTracks().forEach((t) => t.stop()),
      };
    context = new AudioContext();
    const gain = context.createGain(),
      destination = context.createMediaStreamDestination();
    context.createMediaStreamSource(raw).connect(gain).connect(destination);
    gain.gain.value = volume / 100;
    await context.resume();
    return {
      stream: destination.stream,
      raw,
      gain: (value) => {
        gain.gain.value = value / 100;
      },
      stop: () => {
        raw.getTracks().forEach((t) => {
          t.onended = null;
          t.stop();
        });
        destination.stream.getTracks().forEach((t) => t.stop());
        void context?.close();
      },
    };
  } catch (e) {
    raw.getTracks().forEach((t) => t.stop());
    void context?.close();
    throw e;
  }
}
export async function setAudioOutput(audio: HTMLAudioElement, id: string) {
  if (typeof audio.setSinkId === "function") await audio.setSinkId(id);
  else if (id)
    throw new Error(
      "Este navegador usa a saída padrão do sistema. Escolha o dispositivo nas configurações do Windows.",
    );
}
