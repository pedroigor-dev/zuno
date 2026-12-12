"use client";
import { createContext } from "react";
/** Injectable capture source for the development-only, two-account browser diagnostic. */
export const VoiceMediaContext = createContext<(() => Promise<MediaStream>) | undefined>(undefined);
