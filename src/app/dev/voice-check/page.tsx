import { notFound } from "next/navigation";
import { VoiceCheck } from "./voice-check";
export default function VoiceCheckPage() {
  if (process.env.NODE_ENV !== "development") notFound();
  return <VoiceCheck />;
}
