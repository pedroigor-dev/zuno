"use client";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { MascotGuide } from "./mascot-guide";
import { useExperience } from "./experience-provider";
import { requestStudioTour } from "./studio/studio-tour";

export function MascotCompanion() {
  const router = useRouter();
  const [summon, setSummon] = useState(0);
  const clear = useCallback(() => setSummon(0), []);
  const { reducedMotion } = useExperience();
  useEffect(() => {
    const key = (event: KeyboardEvent) => {
      if (
        event.altKey &&
        !event.ctrlKey &&
        !event.metaKey &&
        event.code === "KeyZ" &&
        !event.repeat &&
        !event.isComposing &&
        !document.querySelector("dialog[open], .driver-popover")
      ) {
        event.preventDefault();
        setSummon((n) => n + 1);
      }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, []);
  return (
    <div className="mascot-companion">
      <MascotGuide
        active
        reduced={reducedMotion}
        typing={false}
        summon={summon}
        onSummoned={clear}
        onAction={() => {
          requestStudioTour();
          if (!document.querySelector(".room-shell, .zuno-app")) router.push("/?studio=open");
        }}
      />
    </div>
  );
}
