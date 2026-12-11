export type Theme = "violet" | "ocean" | "sunset";

export const Z_PATH = "M-30 36C14 32 58 34 106 48Q70 104 18 152C84 158 150 170 232 194";

export const Z_MARK = "M26 52C62 48 100 50 140 58Q104 112 58 148C98 150 138 156 176 166";

export const palettes: Record<Theme, { outer: string; mid: string; core: string; glow: string }> = {
  violet: { outer: "#7A0BFF", mid: "#FF5468", core: "#FFFFFF", glow: "#B44DFF" },
  ocean: { outer: "#2448FF", mid: "#36D2FF", core: "#FFFFFF", glow: "#4D7BFF" },
  sunset: { outer: "#E0217A", mid: "#FFA43D", core: "#FFFFFF", glow: "#FF4D8D" },
};

export const glTones: Record<Theme, [number[], number[], number[]]> = {
  violet: [
    [0.55, 0.12, 1.0],
    [1.0, 0.33, 0.41],
    [0.16, 0.12, 0.85],
  ],
  ocean: [
    [0.14, 0.28, 1.0],
    [0.21, 0.82, 1.0],
    [0.3, 0.15, 0.9],
  ],
  sunset: [
    [0.88, 0.13, 0.48],
    [1.0, 0.64, 0.24],
    [0.55, 0.12, 0.8],
  ],
};

export const zLayers = [
  { key: "outer", width: 46, dx: -5, dy: -6, blur: 1.6 },
  { key: "mid", width: 31, dx: -1.5, dy: -1.5, blur: 1.2 },
  { key: "core", width: 14, dx: 2.5, dy: 3, blur: 0.8 },
] as const;

export function zSvg(theme: Theme, size = 1024) {
  const c = palettes[theme];
  const body = zLayers
    .map(
      (l, i) =>
        `<filter id="b${i}" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="${l.blur}"/></filter><path filter="url(#b${i})" transform="translate(${l.dx} ${l.dy})" d="${Z_PATH}" fill="none" stroke="${c[l.key]}" stroke-width="${l.width}" stroke-linejoin="miter" stroke-miterlimit="10"/>`,
    )
    .join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 200 200">${body}</svg>`;
}
