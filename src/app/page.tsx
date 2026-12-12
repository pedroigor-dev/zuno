import { StudioAuthGate } from "@/components/studio/studio-auth";
import { ZunoApp } from "@/components/zuno-app";

export default function Home() {
  return (
    <StudioAuthGate login>
      <ZunoApp />
    </StudioAuthGate>
  );
}
