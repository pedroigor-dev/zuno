"use client";

import { useExperience } from "./experience-provider";
import { useEffect, useRef } from "react";
import { glTones, type Theme } from "@/lib/z-art";

const vertex = `attribute vec2 position; void main(){ gl_Position = vec4(position, 0., 1.); }`;
const fragment = `precision highp float;
uniform vec2 resolution;
uniform float time;
uniform vec2 pointer;
uniform vec3 c1;
uniform vec3 c2;
uniform vec3 c3;
float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float n(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(h(i),h(i+vec2(1.,0.)),f.x), mix(h(i+vec2(0.,1.)),h(i+vec2(1.,1.)),f.x), f.y); }
float fbm(vec2 p){ float s=0., a=.5; mat2 r=mat2(.8,.6,-.6,.8); for(int i=0;i<5;i++){ s+=a*n(p); p=r*p*2.02; a*=.5; } return s; }
float stars(vec2 uv, float scale, float t){
  vec2 g = uv*scale; vec2 id = floor(g); vec2 f = fract(g)-.5;
  float r = h(id); if (r < .93) return 0.;
  vec2 o = vec2(h(id+1.7), h(id+3.1)) - .5;
  float d = length(f - o*.7);
  float tw = .55 + .45*sin(t*(1.+r*3.) + r*40.);
  return smoothstep(.06, 0., d) * tw * (r-.93)*14.;
}
void main(){
  vec2 uv = gl_FragCoord.xy / resolution;
  float asp = resolution.x / resolution.y;
  vec2 p = vec2(uv.x*asp, uv.y) + pointer*.035;
  float t = time*.035;
  vec2 w = vec2(fbm(p*1.3 + vec2(t, -t*.6)), fbm(p*1.3 + vec2(5.2 - t*.7, 1.3 + t)));
  float neb = fbm(p*1.7 + w*2.2 + t*.4);
  float neb2 = fbm(p*3.1 - w*1.4 - t*.3);
  vec3 col = vec3(.012, .008, .03);
  float m1 = smoothstep(.38, .95, neb) * (.45 + .55*smoothstep(1.1, .1, length((uv - vec2(.18, .92))*vec2(1., 1.4))));
  float m2 = smoothstep(.45, .95, neb2) * smoothstep(1.0, .15, length((uv - vec2(.9, .55))*vec2(1.2, 1.)));
  float m3 = smoothstep(.4, .9, neb) * smoothstep(.95, .1, length((uv - vec2(.55, .02))*vec2(.9, 1.6)));
  col += c1 * m1 * .55 + c2 * m2 * .42 + c3 * m3 * .38;
  col += c1 * pow(neb, 3.) * .18;
  vec2 pc = (uv - vec2(.66, -.62)) * vec2(asp, 1.);
  float pr = length(pc);
  float rim = smoothstep(.95, .92, pr) * smoothstep(.82, .95, pr);
  float halo = smoothstep(1.35, .9, pr) * (1. - smoothstep(.9, .94, pr));
  col += mix(c2, vec3(1., .85, 1.), .35) * rim * .55 + c1 * halo * .22;
  col *= mix(1., .35, smoothstep(.92, .9, pr) * smoothstep(-.1, .3, -pc.y + .5));
  vec2 rp = (uv - vec2(.66, .1)) * vec2(asp, 1.);
  rp = mat2(.97, .25, -.25, .97) * rp;
  float ring = smoothstep(.012, 0., abs(length(rp*vec2(1., 5.2)) - 1.05)) * smoothstep(.0, .3, abs(rp.x));
  col += mix(c2, c1, .5) * ring * .18;
  float s = stars(uv*vec2(asp, 1.), 140., time) + stars(uv*vec2(asp, 1.) + 3., 70., time*.7)*1.3 + stars(uv*vec2(asp,1.) + 9., 34., time*.5)*1.6;
  col += vec3(.95, .9, 1.) * s * (1. - m1*.5);
  float streak = smoothstep(.006, 0., abs(uv.y - .62 - sin(uv.x*3. + time*.1)*.02)) * smoothstep(.0, .5, uv.x) * smoothstep(1., .55, uv.x);
  col += c2 * streak * .08;
  col = pow(col, vec3(.95));
  col *= 1. - .35*length((uv - .5)*vec2(1.1, 1.3));
  gl_FragColor = vec4(col, 1.);
}`;

export function AmbientBackground({
  reduced,
  theme,
  paused = false,
}: {
  reduced: boolean;
  theme: Theme;
  paused?: boolean;
}) {
  const { reducedMotion, effects, appearance } = useExperience();
  reduced = reduced || reducedMotion;
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas || effects === "minimal") return;
    const systemReduced = matchMedia("(prefers-reduced-motion: reduce)");
    const gl = canvas.getContext("webgl", {
      alpha: false,
      antialias: false,
      powerPreference: "low-power",
    });
    if (!gl) return;
    const shader = (type: number, source: string) => {
      const value = gl.createShader(type)!;
      gl.shaderSource(value, source);
      gl.compileShader(value);
      if (!gl.getShaderParameter(value, gl.COMPILE_STATUS)) {
        console.warn(gl.getShaderInfoLog(value));
        gl.deleteShader(value);
        return null;
      }
      return value;
    };
    const vs = shader(gl.VERTEX_SHADER, vertex);
    const fs = shader(gl.FRAGMENT_SHADER, fragment);
    if (!vs || !fs) return;
    const program = gl.createProgram()!;
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;
    gl.useProgram(program);
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW,
    );
    const position = gl.getAttribLocation(program, "position");
    gl.enableVertexAttribArray(position);
    gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
    const res = gl.getUniformLocation(program, "resolution");
    const t = gl.getUniformLocation(program, "time");
    const point = gl.getUniformLocation(program, "pointer");
    const [a, b, c] = glTones[theme];
    gl.uniform3fv(gl.getUniformLocation(program, "c1"), a);
    gl.uniform3fv(gl.getUniformLocation(program, "c2"), b);
    gl.uniform3fv(gl.getUniformLocation(program, "c3"), c);
    let x = 0,
      y = 0,
      sx = 0,
      sy = 0,
      frame = 0,
      last = 0;
    const still = () =>
      reduced || systemReduced.matches || appearance === "light" || effects !== "full" || paused;
    const resize = () => {
      const scale = Math.min(
        effects === "full" ? 0.5 : 0.45,
        Math.sqrt(320000 / (innerWidth * innerHeight)),
      );
      canvas.width = Math.round(innerWidth * scale);
      canvas.height = Math.round(innerHeight * scale);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(res, canvas.width, canvas.height);
      if (still() && !document.hidden) draw(40000);
    };
    const draw = (ms: number) => {
      sx += (x - sx) * 0.06;
      sy += (y - sy) * 0.06;
      gl.uniform1f(t, ms / 1000);
      gl.uniform2f(point, sx, sy);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
    };
    const move = (e: PointerEvent) => {
      x = e.clientX / innerWidth - 0.5;
      y = 0.5 - e.clientY / innerHeight;
    };
    const render = (ms: number) => {
      if (ms - last >= 1000 / 20) {
        draw(ms);
        last = ms;
      }
      frame = requestAnimationFrame(render);
    };
    const sync = () => {
      cancelAnimationFrame(frame);
      if (document.hidden) return;
      if (still()) draw(40000);
      else frame = requestAnimationFrame(render);
    };
    resize();
    if (!still()) sync();
    window.addEventListener("resize", resize);
    if (!still()) window.addEventListener("pointermove", move, { passive: true });
    document.addEventListener("visibilitychange", sync);
    systemReduced.addEventListener("change", sync);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", move);
      document.removeEventListener("visibilitychange", sync);
      systemReduced.removeEventListener("change", sync);
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
    };
  }, [reduced, theme, effects, paused, appearance]);
  return (
    <div className="ambient" aria-hidden="true">
      <canvas ref={ref} />
      <div className="ambient-vignette" />
      <div className="ambient-grain" />
    </div>
  );
}
