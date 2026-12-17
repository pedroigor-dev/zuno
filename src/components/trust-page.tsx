import type { ReactNode } from "react";
import { ZGlyph } from "./brand-mark";
export const contact = <a href="mailto:peuigor09@gmail.com">peuigor09@gmail.com</a>;
export function TrustPage({
  title,
  summary,
  children,
}: {
  title: string;
  summary: string;
  children: ReactNode;
}) {
  return (
    <main className="trust-page">
      <div className="trust-wrap">
        <nav aria-label="Zuno">
          <a href="/login">
            <ZGlyph size={34} haze={false} />
            Zuno
          </a>
          <a href="/login">Voltar ao login →</a>
        </nav>
        <article>
          <small>ZUNO · BETA &nbsp; / &nbsp; 17 DE DEZEMBRO DE 2026</small>
          <h1>{title}</h1>
          <p>{summary}</p>
          {children}
        </article>
        <footer>
          <a href="/seguranca">Segurança</a>
          <a href="/privacidade">Privacidade</a>
          <a href="/termos">Termos</a>
          {contact}
        </footer>
      </div>
    </main>
  );
}
