import { MascotCompanion } from "@/components/mascot-companion";
import "driver.js/dist/driver.css";
import "./tour.css";
import type { Metadata, Viewport } from "next";
import "./globals.css";
import "./studio/studio.css";
import { StudioAuthProvider } from "@/components/studio/studio-auth";
import { ExperienceProvider } from "@/components/experience-provider";
import "./experience.css";
import "./communities.css";
import "./community-sync.css";
import "./community-management.css";
import "./settings.css";
import { ProfileProvider } from "@/components/profile-provider";
import { PerformanceProbe } from "@/components/performance-probe";

export const metadata: Metadata = {
  title: "Zuno · seu universo de conexões",
  description:
    "Um espaço para conversar, encontrar sua turma e construir coisas juntos. Conheça o protótipo web do Zuno.",
};

export const viewport: Viewport = {
  themeColor: "#05030d",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="pt-BR">
      <body>
        <ExperienceProvider>
          <StudioAuthProvider>
            <ProfileProvider>
              {children}
              <MascotCompanion />
            </ProfileProvider>
          </StudioAuthProvider>
          <PerformanceProbe />
        </ExperienceProvider>
      </body>
    </html>
  );
}
