import type { Metadata, Viewport } from "next";
import "./globals.css";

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
      <body>{children}</body>
    </html>
  );
}
