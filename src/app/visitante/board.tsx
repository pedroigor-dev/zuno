"use client";
import { Excalidraw, MainMenu } from "@excalidraw/excalidraw";
import "@excalidraw/excalidraw/index.css";
import { useExperience } from "@/components/experience-provider";
export default function Board() {
  const { appearance } = useExperience();
  return (
    <Excalidraw
      langCode="pt-BR"
      theme={appearance}
      validateEmbeddable={false}
      name="Zuno Visitante"
      UIOptions={{ canvasActions: { saveToActiveFile: false, export: { saveFileToDisk: true } } }}
    >
      <MainMenu>
        <MainMenu.DefaultItems.LoadScene />
        <MainMenu.DefaultItems.Export />
        <MainMenu.DefaultItems.SaveAsImage />
        <MainMenu.DefaultItems.ClearCanvas />
        <MainMenu.DefaultItems.ChangeCanvasBackground />
      </MainMenu>
    </Excalidraw>
  );
}
