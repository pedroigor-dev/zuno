"use client";

import { useEffect, useRef } from "react";

const vertex = `attribute vec2 position; void main(){ gl_Position = vec4(position, 0., 1.); }`;
const fragment = `precision mediump float;
uniform vec2 resolution; uniform float time; uniform vec2 pointer;
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
void main(){
  vec2 uv=gl_FragCoord.xy/resolution;
  vec2 p=uv + pointer*.025;
  float wave=sin(p.x*4.+time*.12)*.06;
  float a=exp(-length((p-vec2(.25,.85+wave))*vec2(1.6,2.8))*3.8);
  float b=exp(-length((p-vec2(.85,.55-wave))*vec2(2.0,2.2))*4.0);
  float c=exp(-length((p-vec2(.65,.04))*vec2(1.7,2.8))*4.0);
  vec3 col=vec3(.027,.027,.065)+a*vec3(.16,.07,.31)+b*vec3(.24,.035,.18)+c*vec3(.025,.08,.19);
  vec2 grid=floor(gl_FragCoord.xy/4.);
  float star=step(.9985,hash(grid))*step(.83,hash(grid+3.))* .14;
  col+=star; gl_FragColor=vec4(col,1.);
}`;

export function AmbientBackground({ reduced }: { reduced: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    const systemReduced = matchMedia("(prefers-reduced-motion: reduce)");
    if (!canvas || reduced || systemReduced.matches) return;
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
        gl.deleteShader(value);
        return null;
      }
      return value;
    };
    const vs = shader(gl.VERTEX_SHADER, vertex),
      fs = shader(gl.FRAGMENT_SHADER, fragment);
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
    const res = gl.getUniformLocation(program, "resolution"),
      t = gl.getUniformLocation(program, "time"),
      point = gl.getUniformLocation(program, "pointer");
    let x = 0,
      y = 0,
      frame = 0,
      last = 0,
      active = true;
    const resize = () => {
      canvas.width = Math.round(innerWidth * 0.65);
      canvas.height = Math.round(innerHeight * 0.65);
      gl.viewport(0, 0, canvas.width, canvas.height);
    };
    const move = (e: PointerEvent) => {
      x = e.clientX / innerWidth - 0.5;
      y = 0.5 - e.clientY / innerHeight;
    };
    const render = (ms: number) => {
      if (!active) return;
      if (ms - last > 50) {
        gl.uniform2f(res, canvas.width, canvas.height);
        gl.uniform1f(t, ms / 1000);
        gl.uniform2f(point, x, y);
        gl.drawArrays(gl.TRIANGLES, 0, 6);
        last = ms;
      }
      frame = requestAnimationFrame(render);
    };
    const visibility = () => {
      active = !document.hidden && !systemReduced.matches;
      cancelAnimationFrame(frame);
      if (active) frame = requestAnimationFrame(render);
    };
    const motion = () => {
      active = !systemReduced.matches && !document.hidden;
      cancelAnimationFrame(frame);
      if (active) frame = requestAnimationFrame(render);
      else gl.clear(gl.COLOR_BUFFER_BIT);
    };
    resize();
    frame = requestAnimationFrame(render);
    window.addEventListener("resize", resize);
    window.addEventListener("pointermove", move, { passive: true });
    document.addEventListener("visibilitychange", visibility);
    systemReduced.addEventListener("change", motion);
    return () => {
      active = false;
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", move);
      document.removeEventListener("visibilitychange", visibility);
      systemReduced.removeEventListener("change", motion);
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
    };
  }, [reduced]);
  return (
    <div className="ambient" aria-hidden="true">
      <canvas ref={ref} />
      <div className="ambient-grain" />
    </div>
  );
}
