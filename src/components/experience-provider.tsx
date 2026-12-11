"use client";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { decodeWorkspace, initialWorkspace, type Preferences } from "@/lib/model";
import { configureSounds, unlockSounds } from "@/lib/sounds";

const Experience = createContext({
  appearance: "dark" as "light" | "dark",
  reducedMotion: false,
  effects: "balanced" as Preferences["effects"],
});
export const useExperience = () => useContext(Experience);

export function ExperienceProvider({ children }: { children: ReactNode }) {
  const [preferences, setPreferences] = useState(initialWorkspace.preferences);
  const [systemLight, setSystemLight] = useState(false);
  const [systemReduced, setSystemReduced] = useState(false);
  useEffect(() => {
    const read = () => {
      try {
        const raw = localStorage.getItem("zuno.workspace.v1");
        setPreferences((raw && decodeWorkspace(raw)?.preferences) || initialWorkspace.preferences);
      } catch {
        /* Keep usable defaults if storage is unavailable. */
      }
    };
    read();
    const light = matchMedia("(prefers-color-scheme: light)");
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => {
      setSystemLight(light.matches);
      setSystemReduced(motion.matches);
    };
    sync();
    const changed = (e: Event) => setPreferences((e as CustomEvent<Preferences>).detail);
    light.addEventListener("change", sync);
    motion.addEventListener("change", sync);
    window.addEventListener("storage", read);
    window.addEventListener("zuno:preferences", changed);
    window.addEventListener("pointerdown", unlockSounds, { capture: true });
    window.addEventListener("keydown", unlockSounds, { capture: true });
    return () => {
      light.removeEventListener("change", sync);
      motion.removeEventListener("change", sync);
      window.removeEventListener("storage", read);
      window.removeEventListener("zuno:preferences", changed);
      window.removeEventListener("pointerdown", unlockSounds, true);
      window.removeEventListener("keydown", unlockSounds, true);
    };
  }, []);
  const appearance =
    preferences.appearance === "system" ? (systemLight ? "light" : "dark") : preferences.appearance;
  const reducedMotion = preferences.reducedMotion || systemReduced;
  useEffect(() => {
    const root = document.documentElement;
    root.dataset.appearance = appearance;
    root.dataset.motion = reducedMotion ? "reduced" : "full";
    root.dataset.effects = preferences.effects;
    root.style.setProperty("--chat-font-size", `${preferences.fontSize}px`);
    configureSounds(preferences);
  }, [preferences, appearance, reducedMotion]);
  return (
    <Experience.Provider value={{ appearance, reducedMotion, effects: preferences.effects }}>
      {children}
    </Experience.Provider>
  );
}
