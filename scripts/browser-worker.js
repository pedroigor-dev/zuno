import { WASI } from "@runno/wasi";
import { transform } from "sucrase";
// Only the bundled interpreters run as WASM. No host JS bridge or real filesystem.
self.onmessage = async ({ data: { code, language, stdin } }) => {
  let stdout = "",
    stderr = "",
    status = "error",
    exitCode = null;
  const write = (err, s) => {
    if (stdout.length + stderr.length + s.length > 16384) {
      status = "output_limit";
      throw Error("Limite de saída atingido.");
    }
    if (err) stderr += s;
    else stdout += s;
  };
  try {
    const py = language === "python";
    if (language === "typescript") code = transform(code, { transforms: ["typescript"] }).code;
    if (!py) {
      const lines = JSON.stringify(stdin.split(/\r?\n/));
      code = `globalThis.prompt=globalThis.readline=(()=>{const lines=${lines};return ()=>lines.shift()??null})();console.error=console.warn=console.log;\n${code}`;
    }
    const path = py ? "/main.py" : "/main.js";
    const now = new Date(),
      timestamps = { access: now, change: now, modification: now };
    const fs = Object.create(null);
    fs[path] = { path, timestamps, mode: "string", content: code };
    async function asset(name) {
      const r = await fetch("/runtime/" + name, { credentials: "omit", redirect: "error" });
      if (!r.ok) throw Error("Não foi possível carregar o interpretador.");
      return r;
    }
    const [wasm] = await Promise.all([
      asset(py ? "python-3.11.3.wasm" : "wasmedge_quickjs.wasm"),
      ...(py
        ? ["python311.zip", "python3.11/os.py"].map(async (name) => {
            const file = "/usr/local/lib/" + name;
            const data = await asset(name.split("/").pop());
            fs[file] = {
              path: file,
              timestamps,
              mode: "binary",
              content: new Uint8Array(await data.arrayBuffer()),
            };
          })
        : []),
    ]);
    await wasm.clone().arrayBuffer();
    self.postMessage("ready");
    const input = new TextEncoder().encode(stdin);
    let i = 0;
    const result = await WASI.start(wasm, {
      args: [py ? "python" : "quickjs", path],
      fs,
      stdout: (s) => write(false, s),
      stderr: (s) => write(true, s),
      stdin: (n) => {
        let b = input.slice(i, i + n);
        i += b.length;
        return b.length ? new TextDecoder().decode(b) : null;
      },
    });
    // This QuickJS build also exits with 0 after an unhandled exception.
    exitCode = !py && stderr && result.exitCode === 0 ? 1 : result.exitCode;
    if (status !== "output_limit") status = exitCode === 0 ? "success" : "error";
  } catch (e) {
    if (!stderr) stderr = String(e.message || e).slice(0, 1024);
  }
  self.postMessage({ stdout, stderr, status, exitCode });
};
