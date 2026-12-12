"use client";

import { useEffect, useRef } from "react";
import { flushSync } from "react-dom";
import type { Driver } from "driver.js";
import { useStudioAuth } from "./studio-auth";
import { useExperience } from "../experience-provider";

const EVENT = "zuno:studio-tour";
const PENDING = "zuno.studio.tour.requested";
const seen = new Set<string>();

export function requestStudioTour() {
  try {
    sessionStorage.setItem(PENDING, "1");
  } catch {}
  // Let the settings dialog close before Driver checks for an existing modal.
  window.setTimeout(() => window.dispatchEvent(new Event(EVENT)), 0);
}

type Tab = "board" | "code" | "decisions" | "tasks";
type Props = {
  ready: boolean;
  tab: Tab;
  showSide: boolean;
  setTab: (tab: Tab) => void;
  setShowSide: (value: boolean) => void;
};

/** The tour never modifies the room, joins voice or submits a draft. */
export function StudioTour(props: Props) {
  const { account } = useStudioAuth();
  const { reducedMotion } = useExperience();
  const current = useRef(props);
  current.current = props;
  const userId = account?.user?.id;

  useEffect(() => {
    if (!props.ready || !userId) return;
    const key = `zuno.studio.tour.v1.${userId}`;
    let tour: Driver | undefined;
    let loading = false;
    let disposed = false;
    const start = async () => {
      if (loading || tour?.isActive() || document.querySelector("dialog[open]")) return;
      loading = true;
      const originalTab = current.current.tab;
      const originalSide = current.current.showSide;
      const scroll = { left: window.scrollX, top: window.scrollY };
      const focus = document.activeElement as HTMLElement | null;
      try {
        const { driver } = await import("driver.js");
        if (disposed) return;
        try {
          sessionStorage.removeItem(PENDING);
        } catch {}
        const select = (tab: Tab) => () => flushSync(() => current.current.setTab(tab));
        tour = driver({
          animate: !reducedMotion,
          showProgress: true,
          progressText: "{{current}} de {{total}}",
          nextBtnText: "Próximo",
          prevBtnText: "Voltar",
          doneBtnText: "Começar",
          popoverClass: "zuno-tour",
          stagePadding: 8,
          stageRadius: 12,
          allowClose: true,
          disableActiveInteraction: true,
          steps: [
            {
              element: "#tab-board",
              onHighlightStarted: select("board"),
              popover: {
                title: "Seu quadro compartilhado",
                description:
                  "Desenhe fluxos, conecte ideias e use R para retângulos. As alterações aparecem para quem está nesta sala.",
              },
            },
            {
              element: "#tab-code",
              onHighlightStarted: select("code"),
              popover: {
                title: "Código, lado a lado",
                description:
                  "Escreva e revise código. Compartilhar envia seu rascunho para a sala. Quando habilitada, a execução mostra o resultado com limites de uso.",
              },
            },
            {
              element: "#tab-decisions",
              onHighlightStarted: select("decisions"),
              popover: {
                title: "Registre as decisões",
                description:
                  "Anote escolhas, motivos e próximos passos. Compartilhe as notas para que todos acompanhem o combinado.",
              },
            },
            {
              element: "#tab-tasks",
              onHighlightStarted: select("tasks"),
              popover: {
                title: "Organize o trabalho",
                description:
                  "Crie cartões e acompanhe o que está a fazer, em andamento e concluído. O quadro de tarefas é compartilhado.",
              },
            },
            {
              element: ".studio-context",
              onHighlightStarted: () => flushSync(() => current.current.setShowSide(true)),
              popover: {
                title: "Contexto e conversa",
                description:
                  "À direita ficam o desafio, o plano da sala e a conversa. Alterne entre Desafio e Conversa para consultar o contexto sem sair da bancada.",
              },
            },
            {
              element: ".voice-dock",
              onHighlightStarted: () => flushSync(() => current.current.setShowSide(false)),
              popover: {
                title: "Converse enquanto cria",
                description:
                  "Entre na voz para conversar. Foto, nome e contorno verde mostram quem está presente e falando. Você controla microfone, áudio e volume.",
              },
            },
            {
              element: ".invite-button",
              popover: {
                title: "Chame sua turma",
                description:
                  "Copie o convite e compartilhe com quem vai colaborar. Alt+Z chama o mascote; o tutorial também fica em Configurações → Atalhos.",
              },
            },
          ],
          onPopoverRender: (popover) => {
            popover.closeButton.setAttribute("aria-label", "Fechar tutorial");
          },
          onDestroyed: () => {
            if (disposed) return;
            seen.add(key);
            try {
              localStorage.setItem(key, "1");
            } catch {}
            current.current.setTab(originalTab);
            current.current.setShowSide(originalSide);
            requestAnimationFrame(() => {
              if (focus?.isConnected) focus.focus({ preventScroll: true });
              window.scrollTo({ ...scroll, behavior: "instant" });
            });
          },
        });
        tour.drive();
      } catch {
        // Leave it unseen so that a transient chunk-loading error can be retried.
      } finally {
        loading = false;
      }
    };
    const requested = () => void start();
    window.addEventListener(EVENT, requested);
    let shouldStart = !seen.has(key);
    try {
      shouldStart =
        sessionStorage.getItem(PENDING) === "1" ||
        (shouldStart && localStorage.getItem(key) !== "1");
    } catch {}
    const timer = shouldStart ? window.setTimeout(requested, 600) : undefined;
    return () => {
      disposed = true;
      clearTimeout(timer);
      window.removeEventListener(EVENT, requested);
      tour?.destroy();
    };
  }, [props.ready, userId, reducedMotion]);
  return null;
}
