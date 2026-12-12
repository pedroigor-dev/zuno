"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { archiveLocalCommunities } from "@/lib/archive-local-communities";
import { decodeWorkspace, initialWorkspace, type Workspace } from "@/lib/model";

const KEY = "zuno.workspace.v1";
function preservedStudios() {
  return Object.keys(localStorage)
    .filter((key) => key.startsWith("zuno.studio.community."))
    .map((key) => key.split(".").at(-1)!);
}

export function useWorkspace() {
  const [workspace, setWorkspace] = useState<Workspace>(initialWorkspace);
  const [ready, setReady] = useState(false);
  const [storageError, setStorageError] = useState(false);
  const current = useRef(workspace);

  useEffect(() => {
    try {
      const raw = archiveLocalCommunities(localStorage);
      const saved = raw ? decodeWorkspace(raw, preservedStudios()) : null;
      if (saved) {
        current.current = saved;
        setWorkspace(saved);
      }
    } catch {
      setStorageError(true);
    }
    setReady(true);
    const sync = (event: StorageEvent) => {
      if (event.key !== KEY || !event.newValue) return;
      const next = decodeWorkspace(event.newValue, preservedStudios());
      if (next) {
        current.current = next;
        setWorkspace(next);
      }
    };
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, []);

  const update = useCallback((recipe: (state: Workspace) => Workspace) => {
    const next = recipe(current.current);
    current.current = next;
    setWorkspace(next);
    window.dispatchEvent(new CustomEvent("zuno:preferences", { detail: next.preferences }));
    try {
      localStorage.setItem(KEY, JSON.stringify(next));
      setStorageError(false);
    } catch {
      setStorageError(true);
    }
  }, []);

  return { workspace, update, ready, storageError };
}
