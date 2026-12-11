import { initialWorkspace, type Preferences } from "./model";

export type SoundEvent = "room" | "message" | "success" | "error" | "voiceJoin";
let preferences = initialWorkspace.preferences;
let context: AudioContext | undefined;
let lastPlayed = -Infinity;
const voices = new Set<OscillatorNode>();

export function allowsSound(event: SoundEvent, p: Preferences) {
  return (
    p.sounds &&
    !p.quiet &&
    p.soundVolume > 0 &&
    (event === "room" || event === "voiceJoin"
      ? p.soundRooms
      : event === "message"
        ? p.soundMessages
        : p.soundActions)
  );
}

export function configureSounds(next: Preferences) {
  preferences = next;
  if (!next.sounds || next.quiet || next.soundVolume === 0) {
    for (const voice of voices) {
      try {
        voice.stop();
      } catch {
        /* already stopped */
      }
    }
    voices.clear();
  }
}

// Created/resumed only from an actual user gesture. Never auto-play on navigation.
export function unlockSounds() {
  if (
    typeof window === "undefined" ||
    !window.AudioContext ||
    !preferences.sounds ||
    preferences.quiet
  )
    return;
  try {
    context ??= new AudioContext();
    if (context.state === "suspended") void context.resume().catch(() => {});
  } catch {
    /* Sound is progressive enhancement, never a prerequisite. */
  }
}

// Original synthesized Zuno earcons: no external audio, trackers or Discord assets.
export function playSound(event: SoundEvent, preview?: Preferences): boolean {
  const prefs = preview ?? preferences;
  if (!allowsSound(event, prefs) || !context || context.state !== "running") return false;
  const now = context.currentTime;
  if (now - lastPlayed < 0.18) return false;
  lastPlayed = now;
  const notes = {
    voiceJoin: [440, 659.25],
    room: [523.25, 659.25, 783.99],
    message: [740, 988],
    success: [587.33, 783.99],
    error: [330, 261.63],
  }[event];
  try {
    notes.forEach((frequency, index) => {
      const oscillator = context!.createOscillator();
      const envelope = context!.createGain();
      const start = now + index * 0.065;
      oscillator.type = "sine";
      oscillator.frequency.value = frequency;
      envelope.gain.setValueAtTime(0, start);
      envelope.gain.linearRampToValueAtTime((prefs.soundVolume / 100) * 0.12, start + 0.012);
      envelope.gain.exponentialRampToValueAtTime(0.0001, start + 0.16);
      oscillator.connect(envelope).connect(context!.destination);
      voices.add(oscillator);
      oscillator.onended = () => {
        voices.delete(oscillator);
        oscillator.disconnect();
        envelope.disconnect();
      };
      oscillator.start(start);
      oscillator.stop(start + 0.18);
    });
    return true;
  } catch {
    // Device loss or browser audio restrictions must not fail the underlying action.
    return false;
  }
}
