"use client";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { decodeWorkspace, initialWorkspace, type Preferences } from "@/lib/model";
import { configureSounds, unlockSounds } from "@/lib/sounds";
import { observeSystemAppearance } from "@/lib/system-appearance";

const Experience = createContext({
  appearance: "dark" as "light" | "dark",
  reducedMotion: false,
  effects: "balanced" as Preferences["effects"],
  theme: "violet" as Preferences["theme"],
});
export const useExperience = () => useContext(Experience);

export function ExperienceProvider({ children }: { children: ReactNode }) {
  const [savedPreferences, setPreferences] = useState(initialWorkspace.preferences);
  const [preview, setPreview] = useState<Preferences | null>(null);
  const preferences = preview || savedPreferences;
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
    const stopSystem = observeSystemAppearance(matchMedia, (light, motion) => {
      setSystemLight(light);
      setSystemReduced(motion);
    });
    const changed = (e: Event) => setPreferences((e as CustomEvent<Preferences>).detail);
    const previewChanged = (e: Event) => setPreview((e as CustomEvent<Preferences | null>).detail);
    window.addEventListener("storage", read);
    window.addEventListener("zuno:preferences", changed);
    window.addEventListener("zuno:preferences-preview", previewChanged);
    window.addEventListener("pointerdown", unlockSounds, { capture: true });
    window.addEventListener("keydown", unlockSounds, { capture: true });
    return () => {
      stopSystem();
      window.removeEventListener("storage", read);
      window.removeEventListener("zuno:preferences", changed);
      window.removeEventListener("zuno:preferences-preview", previewChanged);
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
    root.dataset.atmosphere = preferences.theme;
    root.dataset.motion = reducedMotion ? "reduced" : "full";
    root.dataset.effects = preferences.effects;
    root.style.setProperty("--chat-font-size", `${preferences.fontSize}px`);
    configureSounds(preferences);
  }, [preferences, appearance, reducedMotion]);
  return (
    <Experience.Provider
      value={{ appearance, reducedMotion, effects: preferences.effects, theme: preferences.theme }}
    >
      {children}
    </Experience.Provider>
  );
}
