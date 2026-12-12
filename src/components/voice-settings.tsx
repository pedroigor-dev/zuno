"use client";
import { useContext, useEffect, useRef, useState, useSyncExternalStore } from "react";
import {
  voicePreferences,
  captureMicrophone,
  type MicrophoneCapture,
  type VoicePreferences,
} from "@/lib/voice-preferences";
import { VoiceMediaContext } from "./studio/voice-media-context";
export function VoiceSettings({
  value: draft,
  onChange,
}: { value?: VoicePreferences; onChange?: (value: VoicePreferences) => void } = {}) {
  const persisted = useSyncExternalStore(
    voicePreferences.subscribe,
    voicePreferences.read,
    voicePreferences.server,
  );
  const value = draft ?? persisted;
  const change = (patch: Partial<VoicePreferences>) =>
    onChange ? onChange({ ...value, ...patch }) : voicePreferences.set(patch);
  const media = useContext(VoiceMediaContext);
  const [devices, setDevices] = useState<MediaDeviceInfo[]>([]),
    [error, setError] = useState("");
  const [testing, setTesting] = useState(false),
    [level, setLevel] = useState(0),
    [supported, setSupported] = useState(false);
  const capture = useRef<MicrophoneCapture | undefined>(undefined),
    generation = useRef(0);
  const meter = useRef<
    | {
        context: AudioContext;
        timer: ReturnType<typeof setInterval>;
        timeout: ReturnType<typeof setTimeout>;
      }
    | undefined
  >(undefined);
  function stop() {
    generation.current++;
    capture.current?.stop();
    capture.current = undefined;
    if (meter.current) {
      clearInterval(meter.current.timer);
      clearTimeout(meter.current.timeout);
      void meter.current.context.close();
      meter.current = undefined;
    }
    setTesting(false);
    setLevel(0);
  }
  async function refresh() {
    try {
      setDevices(await navigator.mediaDevices.enumerateDevices());
      setError("");
    } catch {
      setError("Não foi possível listar os dispositivos. Use HTTPS e autorize o microfone.");
    }
  }
  useEffect(() => {
    setSupported(typeof HTMLMediaElement.prototype.setSinkId === "function");
    void refresh();
    navigator.mediaDevices?.addEventListener("devicechange", refresh);
    return () => {
      stop();
      navigator.mediaDevices?.removeEventListener("devicechange", refresh);
    };
  }, []);
  useEffect(() => {
    capture.current?.gain(value.inputVolume);
  }, [value.inputVolume]);
  useEffect(() => {
    stop();
  }, [value.input]);
  async function test() {
    if (testing) {
      stop();
      return;
    }
    stop();
    const epoch = generation.current;
    setTesting(true);
    setError("");
    try {
      const mic = await captureMicrophone(value.input, value.inputVolume, media);
      if (epoch !== generation.current) {
        mic.stop();
        return;
      }
      capture.current = mic;
      await refresh();
      if (epoch !== generation.current) return;
      const context = new AudioContext(),
        analyser = context.createAnalyser();
      analyser.fftSize = 256;
      context.createMediaStreamSource(mic.stream).connect(analyser);
      const samples = new Float32Array(256);
      const timer = setInterval(() => {
        analyser.getFloatTimeDomainData(samples);
        setLevel(
          Math.min(100, Math.sqrt(samples.reduce((s, n) => s + n * n, 0) / samples.length) * 300),
        );
      }, 80);
      meter.current = { context, timer, timeout: setTimeout(stop, 30000) };
    } catch (e) {
      if (epoch === generation.current) {
        stop();
        setError(
          (e as Error).name === "NotAllowedError"
            ? "Permita o microfone para testar. Nenhum áudio é enviado pelo teste."
            : "Não foi possível abrir o microfone selecionado. Confira se ele está conectado.",
        );
      }
    }
  }
  return (
    <section className="voice-settings" aria-label="Dispositivos de voz">
      <div className="voice-device-grid">
        <label>
          Microfone
          <select
            aria-label="Dispositivo de entrada"
            value={value.input}
            onChange={(e) => {
              stop();
              change({ input: e.target.value });
            }}
          >
            <option value="">Padrão do sistema</option>
            {devices
              .filter((d) => d.kind === "audioinput" && d.deviceId && d.deviceId !== "default")
              .map((d, i) => (
                <option key={d.deviceId} value={d.deviceId}>
                  {d.label || `Microfone ${i + 1}`}
                </option>
              ))}
            {value.input && !devices.some((d) => d.deviceId === value.input) && (
              <option value={value.input}>Microfone selecionado indisponível</option>
            )}
          </select>
        </label>
        <label>
          Alto-falante
          <select
            aria-label="Dispositivo de saída"
            disabled={!supported}
            value={value.output}
            onChange={(e) => change({ output: e.target.value })}
          >
            <option value="">Padrão do sistema</option>
            {devices
              .filter((d) => d.kind === "audiooutput" && d.deviceId && d.deviceId !== "default")
              .map((d, i) => (
                <option key={d.deviceId} value={d.deviceId}>
                  {d.label || `Saída ${i + 1}`}
                </option>
              ))}
            {value.output && !devices.some((d) => d.deviceId === value.output) && (
              <option value={value.output}>Saída selecionada indisponível</option>
            )}
          </select>
        </label>
        <label>
          Volume do microfone <output>{value.inputVolume}%</output>
          <input
            aria-label="Volume do microfone"
            type="range"
            min="0"
            max="100"
            value={value.inputVolume}
            onChange={(e) => change({ inputVolume: Number(e.target.value) })}
          />
        </label>
        <label>
          Volume do alto-falante <output>{value.outputVolume}%</output>
          <input
            aria-label="Volume do alto-falante"
            type="range"
            min="0"
            max="100"
            value={value.outputVolume}
            onChange={(e) => change({ outputVolume: Number(e.target.value) })}
          />
        </label>
      </div>
      <div className="voice-mic-test">
        <button type="button" className="button primary" onClick={() => void test()}>
          {testing ? "Parar teste" : "Testar microfone"}
        </button>
        <meter aria-label="Nível do microfone" min={0} max={100} value={level} />
      </div>
      <button type="button" className="community-invite-button" onClick={() => void refresh()}>
        Atualizar dispositivos
      </button>
      {error && <p role="alert">{error}</p>}
      <p className="muted">
        O teste é local, termina em 30 segundos e não envia áudio. Autorize o microfone pelo teste
        para ver os nomes dos dispositivos.{" "}
        {onChange
          ? "Salve para aplicar os dispositivos e volumes à chamada."
          : "Alterações são aplicadas imediatamente."}
      </p>
      {!supported && (
        <p>
          Este navegador usa a saída padrão do sistema; altere-a nas configurações do dispositivo.
        </p>
      )}
    </section>
  );
}
