export function browserRun(code: string, language: string, stdin: string, signal: AbortSignal) {
  return new Promise<{
    stdout: string;
    stderr: string;
    status: string;
    exitCode: number | null;
    durationMs: number;
  }>((resolve, reject) => {
    signal.throwIfAborted();
    const worker = new Worker("/runtime/worker.js");
    let start = performance.now();
    const stop = () => {
      clearTimeout(timer);
      worker.terminate();
      signal.removeEventListener("abort", cancel);
    };
    const cancel = () => {
      stop();
      reject(new Error("Execução cancelada."));
    };
    let timer = setTimeout(() => {
      stop();
      reject(new Error("O interpretador demorou para carregar. Tente novamente."));
    }, 60000);
    signal.addEventListener("abort", cancel);
    worker.onerror = () => {
      stop();
      reject(new Error("Não foi possível iniciar o interpretador neste navegador."));
    };
    worker.onmessage = ({ data }) => {
      if (data === "ready") {
        clearTimeout(timer);
        start = performance.now();
        timer = setTimeout(() => {
          stop();
          resolve({
            stdout: "",
            stderr: "Tempo máximo de 7 segundos.",
            status: "timeout",
            exitCode: null,
            durationMs: 7000,
          });
        }, 7000);
        return;
      }
      stop();
      resolve({ ...data, durationMs: Math.round(performance.now() - start) });
    };
    worker.postMessage({ code, language, stdin });
  });
}
