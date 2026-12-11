import { StudioRoom } from "@/components/studio/studio-room";
export default async function RoomPage({ params }: { params: Promise<{ roomId: string }> }) {
  const { roomId } = await params;
  return <StudioRoom roomId={roomId} />;
}
