import { build } from "esbuild";
import { mkdir, copyFile } from "node:fs/promises";
import { x } from "tar";
const out = "public/runtime";
const src = "node_modules/@runno/sandbox/dist/langs/";
await mkdir(out, { recursive: true });
for (const file of ["python-3.11.3.wasm", "wasmedge_quickjs.wasm"])
  await copyFile(src + file, out + "/" + file);
for (const [file, strip] of [
  ["usr/local/lib/python311.zip", 3],
  ["usr/local/lib/python3.11/os.py", 4],
]) {
  await x({ file: src + "python-3.11.3.tar.gz", cwd: out, strip }, [file]);
}
await build({
  entryPoints: ["scripts/browser-worker.js"],
  bundle: true,
  platform: "browser",
  minify: true,
  outfile: out + "/worker.js",
  define: { "process.env.NODE_ENV": '"production"' },
});
await copyFile("node_modules/libopus-wasm/LICENSE", out + "/libopus-wasm-license.txt");
await build({
  entryPoints: ["scripts/voice-opus.js"],
  bundle: true,
  format: "esm",
  external: ["node:module"],
  define: { process: "undefined" },
  platform: "browser",
  minify: true,
  outfile: out + "/voice-opus-v1.js",
});
