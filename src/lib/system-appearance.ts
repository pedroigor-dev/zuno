export function observeSystemAppearance(
  query: (value: string) => MediaQueryList,
  changed: (light: boolean, reducedMotion: boolean) => void,
) {
  const light = query("(prefers-color-scheme: light)");
  const motion = query("(prefers-reduced-motion: reduce)");
  const sync = () => changed(light.matches, motion.matches);
  light.addEventListener("change", sync);
  motion.addEventListener("change", sync);
  sync();
  return () => {
    light.removeEventListener("change", sync);
    motion.removeEventListener("change", sync);
  };
}
