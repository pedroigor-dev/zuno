"use client";
import { useEffect, useState, useRef } from "react";
import { API_URL } from "@/lib/studio-client";
import { PrismBackground } from "@/components/prism-background";
export default function Guest() {
  const started = useRef(false);
  const [error, setError] = useState("");
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    void fetch(API_URL + "/auth/guest", {
      method: "POST",
      credentials: "include",
      signal: AbortSignal.timeout(10000),
    })
      .then(async (r) => {
        if (!r.ok) throw new Error((await r.json()).message);
        window.location.replace("/");
      })
      .catch((e) => setError(e instanceof Error ? e.message : "Tente novamente."));
  }, []);
  return (
    <section className="prism-login">
      <PrismBackground />
      <div className="entry-glass">
        <h1>Zuno Central</h1>
        {error ? (
          <>
            <p role="alert">{error}</p>
            <a href="/login">Voltar ao login</a>
          </>
        ) : (
          <p role="status">Entrando como visitante…</p>
        )}
      </div>
    </section>
  );
}
