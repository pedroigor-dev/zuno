"use client";
import { useEffect, useRef } from "react";
import { useExperience } from "./experience-provider";

const arcs = [
  "M -230 98 C 84 54 227 178 302 337 S 558 584 822 450 S 1200 180 1520 266",
  "M 425 -210 C 172 201 670 355 673 588 S 352 914 38 812 Q -130 750 -240 801",
  "M 1040 -210 C 714 120 1364 303 1016 499 S 662 649 812 1080",
  "M 1550 164 C 1210 260 1106 381 1130 514 S 1440 588 1540 782",
  "M -200 686 C 84 404 438 556 626 657 S 941 1004 1550 810",
];
const spectrum = ["#3015ff", "#006cff", "#00d9ff", "#815aff", "#ffad3d", "#ff3f32", "#ff0d93"];
// Rasterize the optical dispersion once per size. Only the composited layers move.
function paint(canvas: HTMLCanvasElement, layer: number, compact: boolean) {
  const box = canvas.parentElement!;
  const w = Math.min(compact ? 980 : 1560, Math.ceil(box.clientWidth)),
    h = Math.min(compact ? 680 : 1120, Math.ceil(box.clientHeight));
  if (!w || !h) return;
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const temp = document.createElement("canvas");
  temp.width = w;
  temp.height = h;
  const pen = temp.getContext("2d");
  if (!pen) return;
  const sx = w / 1360,
    sy = h / 880;
  const scale = Math.min(sx, sy);
  ctx.globalCompositeOperation = "lighter";
  for (const i of compact ? [1, 3, 0, 2, 4] : layer === 0 ? [1, 3] : layer === 1 ? [0, 2] : [4]) {
    const shape = new Path2D(arcs[i]);
    for (const [blur, width, alpha] of [
      [38, 68, 0.28],
      [10, 20, 0.58],
      [3, 6, 0.56],
      [1, 2, 0.7],
    ]) {
      pen.resetTransform();
      pen.clearRect(0, 0, w, h);
      pen.globalCompositeOperation = "lighter";
      for (let j = 0; j < 7; j++) {
        const shift = (j - 3) * (i % 2 ? -1 : 1);
        pen.setTransform(sx, 0, 0, sy, 0, 0);
        pen.translate(shift * (i === 0 ? 2 : 8), shift * (i === 3 ? 2 : 6));
        pen.transform(1 + shift * 0.004, shift * -0.004, shift * -0.006, 1, 0, 0);
        const gradient =
          i === 0 || i === 4
            ? pen.createLinearGradient(0, 0, 1360, 0)
            : pen.createLinearGradient(0, 0, 0, 880);
        const colors = i % 2 ? [0, 1, 3, 4, 6, 5, 1] : [2, 1, 6, 3, 0, 2, 4];
        const levels = [0.02, 0.15, 0.36, 0.04, 0.11, 0.32, 0.02];
        for (let k = 0; k < 7; k++) {
          const strength =
            levels[(k + i * 2) % 7] * (j === 3 ? (blur < 5 ? 2 : 0.35) : j === 1 ? 1.9 : 1);
          const tint =
            j === 3 ? "#fff7ff" : spectrum[(colors[k] + Math.round((j - 3) / 3) + 7) % 7];
          gradient.addColorStop(
            k / 6,
            tint +
              Math.round(255 * Math.min(1, strength))
                .toString(16)
                .padStart(2, "0"),
          );
        }
        pen.strokeStyle = gradient;
        pen.lineWidth = width;
        pen.stroke(shape);
      }
      ctx.filter = "blur(" + Math.max(0.7, blur * scale) + "px)";
      ctx.globalAlpha = alpha * (i === 4 ? 0.65 : 1);
      ctx.drawImage(temp, 0, 0);
    }
  }
}
export function PrismBackground() {
  const ref = useRef<HTMLDivElement>(null);
  const { reducedMotion, effects } = useExperience();
  const compact = effects !== "full";
  const still = reducedMotion || effects === "minimal";
  useEffect(() => {
    const root = ref.current!;
    const layers = root.querySelectorAll("canvas");
    let timer = 0,
      frame = 0;
    const draw = () => layers.forEach((canvas, i) => paint(canvas, i, compact));
    draw();
    const resize = () => {
      clearTimeout(timer);
      timer = window.setTimeout(draw, 180);
    };
    const move = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        root.style.setProperty("--px", (e.clientX / window.innerWidth - 0.5) * 38 + "px");
        root.style.setProperty("--py", (e.clientY / window.innerHeight - 0.5) * 34 + "px");
      });
    };
    window.addEventListener("resize", resize);
    if (!still && !compact) window.addEventListener("pointermove", move);
    return () => {
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", move);
      clearTimeout(timer);
      cancelAnimationFrame(frame);
    };
  }, [still, compact]);
  return (
    <div ref={ref} className={"prism-scene" + (still ? " still" : "")} aria-hidden="true">
      {(compact ? [0] : [0, 1, 2]).map((i) => (
        <div key={i}>
          <canvas />
        </div>
      ))}
    </div>
  );
}
