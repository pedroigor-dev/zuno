"use client";

import { useEffect, useRef, useState } from "react";
import { glTones, zSvg, type Theme } from "@/lib/z-art";
import { useExperience } from "./experience-provider";

const vertex = `attribute vec2 position; varying vec2 v; void main(){ v = position*.5+.5; gl_Position = vec4(position, 0., 1.); }`;

const fragment = `precision highp float;
varying vec2 v;
uniform sampler2D zt;
uniform sampler2D gt;
uniform float t;
uniform float ignite;
uniform float aspect;
uniform float haze;
uniform float streaks;
uniform float smear;
uniform float bands;
uniform vec2 ptr;
uniform vec4 box;
uniform vec3 c1;
uniform vec3 c2;
float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
void main(){
  vec2 uv = v;
  vec2 p = (uv - box.xy) / box.zw + .5;
  vec2 q = (uv - ptr) * vec2(aspect, 1.);
  float near = smoothstep(.5, 0., length(q));
  float by = uv.y * bands;
  float band = floor(by);
  float fb = fract(by);
  float bh = h(vec2(band, 3.7));
  float bh2 = h(vec2(band, 9.1));
  float wave = sin(t*.5 + bh*6.283) * .5 + sin(t*.23 + bh2*6.283) * .5;
  float heat = sin(fb*3.1416*2. + t*1.6 + band) * .006 * haze;
  float sm = smear * mix(1., .45, near);
  float shift = ((bh2 - .5) * .1 + wave * .035) * sm + heat;
  float spread = (.035 + .12*bh) * sm * mix(.45, 1.35, fb);
  float jit = (h(gl_FragCoord.xy + fract(t*7.)) - .5) / 8.;
  vec3 acc = vec3(0.);
  float aa = 0.;
  float ws = 0.;
  for (int i = -8; i <= 8; i++) {
    float k = float(i) / 8. + jit;
    float w = exp(-k*k*2.2);
    vec2 sp = p + vec2(shift + k*spread, (fb - .5) * .012 * sm);
    vec4 s = texture2D(zt, sp);
    acc += s.rgb * s.a * w;
    aa += s.a * w;
    ws += w;
  }
  acc /= ws;
  aa /= ws;
  vec4 g = texture2D(gt, p + vec2(shift*1.2, 0.));
  float pulse = .9 + .1*sin(t*1.1);
  vec3 bloom = g.rgb * g.a * .75 * pulse;
  vec3 tail = vec3(0.);
  for (int i = 1; i < 10; i++) {
    float k = float(i) + jit*8.;
    vec4 s = texture2D(gt, p + vec2(shift - k*.04*(.4 + bh), 0.));
    tail += s.rgb * s.a * (1. - k/10.) * .22;
  }
  vec3 col = acc + bloom * (1. - aa*.6) + tail * streaks * smoothstep(.25, .9, bh);
  col += vec3(1.) * pow(max(acc.r, max(acc.g, acc.b)), 4.) * .12;
  float edge = smoothstep(.05, .0, fb) + smoothstep(.95, 1., fb);
  float lit = smoothstep(.07, .02, abs(fb - .05));
  col *= mix(1., .2, edge);
  col += (bloom + acc) * lit * .18;
  col *= smoothstep(1.16, .52, p.x + (bh - .5) * .16);
  col *= smoothstep(0., .3, ignite);
  col = clamp(col, 0., 1.);
  float a = clamp(max(max(col.r, col.g), col.b), 0., 1.);
  gl_FragColor = vec4(col, a);
}`;

type Props = {
  theme: Theme;
  className?: string;
  reduced?: boolean;
  scale?: number;
  ignite?: boolean;
  streaks?: number;
  smear?: number;
  bands?: number;
  center?: [number, number];
};

function loadArt(theme: Theme) {
  return new Promise<{ sharp: HTMLCanvasElement; glow: HTMLCanvasElement }>((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const sharp = document.createElement("canvas");
      sharp.width = sharp.height = 1024;
      const sctx = sharp.getContext("2d")!;
      sctx.drawImage(img, 0, 0, 1024, 1024);
      const tiny = document.createElement("canvas");
      tiny.width = tiny.height = 48;
      tiny.getContext("2d")!.drawImage(sharp, 0, 0, 48, 48);
      const glow = document.createElement("canvas");
      glow.width = glow.height = 256;
      const gctx = glow.getContext("2d")!;
      gctx.imageSmoothingEnabled = true;
      gctx.imageSmoothingQuality = "high";
      gctx.drawImage(tiny, 0, 0, 256, 256);
      gctx.globalCompositeOperation = "lighter";
      gctx.globalAlpha = 0.6;
      gctx.drawImage(tiny, -8, -8, 272, 272);
      resolve({ sharp, glow });
    };
    img.onerror = reject;
    img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(zSvg(theme));
  });
}

export function RadiantZ({
  theme,
  className = "",
  reduced = false,
  scale = 0.82,
  ignite = false,
  streaks = 0.18,
  smear = 1,
  bands = 14,
  center = [0.5, 0.5],
}: Props) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [fallback, setFallback] = useState(false);
  const [cx, cy] = center;
  const { reducedMotion, effects } = useExperience();
  reduced = reduced || reducedMotion || effects === "minimal";

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const systemReduced = matchMedia("(prefers-reduced-motion: reduce)");
    const still = reduced || systemReduced.matches;
    const gl = canvas.getContext("webgl", {
      premultipliedAlpha: true,
      antialias: false,
      alpha: true,
      powerPreference: "low-power",
    });
    if (!gl) {
      setFallback(true);
      return;
    }
    let disposed = false;
    let frame = 0;
    let visible = true;
    let ready = false;
    let lastDraw = 0;
    const cleanups: (() => void)[] = [];

    const compile = (type: number, source: string) => {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, source);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
        console.warn(gl.getShaderInfoLog(s));
        return null;
      }
      return s;
    };
    const vs = compile(gl.VERTEX_SHADER, vertex);
    const fs = compile(gl.FRAGMENT_SHADER, fragment);
    if (!vs || !fs) {
      setFallback(true);
      return;
    }
    const program = gl.createProgram()!;
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      setFallback(true);
      return;
    }
    gl.useProgram(program);
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW,
    );
    const pos = gl.getAttribLocation(program, "position");
    gl.enableVertexAttribArray(pos);
    gl.vertexAttribPointer(pos, 2, gl.FLOAT, false, 0, 0);
    const u = (name: string) => gl.getUniformLocation(program, name);
    const uT = u("t"),
      uIgnite = u("ignite"),
      uAspect = u("aspect"),
      uHaze = u("haze");
    const uStreaks = u("streaks"),
      uPtr = u("ptr"),
      uBox = u("box"),
      uSmear = u("smear"),
      uBands = u("bands");
    const [t1, t2] = glTones[theme];
    gl.uniform3fv(u("c1"), t1);
    gl.uniform3fv(u("c2"), t2);
    gl.uniform1i(u("zt"), 0);
    gl.uniform1i(u("gt"), 1);

    const makeTexture = (unit: number, source: HTMLCanvasElement) => {
      const tex = gl.createTexture();
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      cleanups.push(() => gl.deleteTexture(tex));
    };

    let px = cx,
      py = cy,
      tx = cx,
      ty = cy,
      hz = 1,
      thz = 1;
    let bounds = canvas.getBoundingClientRect();
    const resize = () => {
      const box = (bounds = canvas.getBoundingClientRect());
      const dpr = Math.min(
        devicePixelRatio || 1,
        1.25,
        Math.sqrt(600000 / Math.max(1, box.width * box.height)),
      );
      canvas.width = Math.max(1, Math.round(box.width * dpr));
      canvas.height = Math.max(1, Math.round(box.height * dpr));
      gl.viewport(0, 0, canvas.width, canvas.height);
      const size = Math.min(canvas.width, canvas.height) * scale;
      gl.uniform4f(uBox, cx, 1 - cy, size / canvas.width, size / canvas.height);
      gl.uniform1f(uAspect, canvas.width / canvas.height);
    };
    const start = performance.now();
    const draw = (now: number) => {
      const time = (now - start) / 1000;
      px += (tx - px) * 0.08;
      py += (ty - py) * 0.08;
      hz += (thz - hz) * 0.05;
      gl.uniform1f(uT, still ? 2.4 : time);
      const ig = ignite && !still ? Math.min(1, Math.max(0, (time - 0.15) / 1.6)) : 1;
      const settle = 1 - Math.pow(1 - ig, 3);
      gl.uniform1f(uIgnite, ig);
      gl.uniform1f(uSmear, smear * (1 + (1 - settle) * 3.5));
      gl.uniform1f(uBands, bands);
      gl.uniform1f(uHaze, still ? 0.35 : hz);
      gl.uniform1f(uStreaks, streaks);
      gl.uniform2f(uPtr, px, 1 - py);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
    };
    const loop = (now: number) => {
      frame = 0;
      if (disposed || !visible || document.hidden || still) return;
      if (now - lastDraw >= 1000 / 24) {
        draw(now);
        lastDraw = now;
      }
      frame = requestAnimationFrame(loop);
    };
    const sync = () => {
      cancelAnimationFrame(frame);
      frame = 0;
      if (!ready || disposed || !visible || document.hidden) return;
      if (still) draw(performance.now());
      else frame = requestAnimationFrame(loop);
    };

    loadArt(theme)
      .then(({ sharp, glow }) => {
        if (disposed) return;
        makeTexture(0, sharp);
        makeTexture(1, glow);
        ready = true;
        resize();
        sync();
      })
      .catch(() => {
        if (!disposed) setFallback(true);
      });

    const ro = new ResizeObserver(() => {
      resize();
      if (still && ready) draw(performance.now());
    });
    ro.observe(canvas);
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    });
    io.observe(canvas);
    const move = (e: PointerEvent) => {
      const b = bounds;
      tx = (e.clientX - b.left) / b.width;
      ty = (e.clientY - b.top) / b.height;
      const inside = tx > -0.2 && tx < 1.2 && ty > -0.2 && ty < 1.2;
      thz = inside ? 1.9 : 1;
      if (!inside) {
        tx = cx;
        ty = cy;
      }
    };
    if (!still) window.addEventListener("pointermove", move, { passive: true });
    document.addEventListener("visibilitychange", sync);

    return () => {
      disposed = true;
      cancelAnimationFrame(frame);
      ro.disconnect();
      io.disconnect();
      window.removeEventListener("pointermove", move);
      document.removeEventListener("visibilitychange", sync);
      cleanups.forEach((fn) => fn());
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
    };
  }, [theme, reduced, scale, ignite, streaks, smear, bands, cx, cy]);

  if (fallback)
    return (
      <img
        className={`radiant-z radiant-fallback ${className}`}
        alt=""
        aria-hidden="true"
        src={"data:image/svg+xml;charset=utf-8," + encodeURIComponent(zSvg(theme, 400))}
      />
    );
  return <canvas ref={ref} className={`radiant-z ${className}`} aria-hidden="true" />;
}
