"use client";
import { useEffect } from "react";
import { StudioAuthGate, useStudioAuth } from "@/components/studio/studio-auth";

export default function LoginPage() {
  const { account } = useStudioAuth();
  useEffect(() => {
    if (account?.user) window.location.replace("/");
  }, [account?.user]);
  return (
    <main className="login-page">
      <StudioAuthGate login>
        <p role="status">Abrindo o Zuno…</p>
      </StudioAuthGate>
    </main>
  );
}
