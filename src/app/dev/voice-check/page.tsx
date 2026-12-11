import { notFound } from "next/navigation";
import { VoiceCheck } from "./voice-check";
export const dynamic = "force-dynamic";
export default function VoiceCheckPage() {
  const development = process.env.NODE_ENV === "development";
  if (!development && process.env.ENABLE_VOICE_CHECK !== "true") notFound();
  return <VoiceCheck requireRelay={!development} />;
}
