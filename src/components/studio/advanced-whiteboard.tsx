"use client";
import dynamic from "next/dynamic";
import type { BoardElement, Drawing, Operation, OperationResult } from "../../../shared/studio";
type Input = Operation extends infer O ? (O extends Operation ? Omit<O, "id"> : never) : never;
export type WhiteboardProps = {
  elements: BoardElement[];
  drawing?: Drawing;
  send: (op: Input) => Promise<OperationResult>;
  connected: boolean;
  roomId: string;
};
const Canvas = dynamic(() => import("./drawing-canvas"), {
  ssr: false,
  loading: () => <p className="editor-loading">Preparando o quadro infinito…</p>,
});
export function Whiteboard(props: WhiteboardProps) {
  return <Canvas {...props} />;
}
