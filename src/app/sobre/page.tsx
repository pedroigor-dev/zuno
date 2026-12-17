import { TrustPage, contact } from "@/components/trust-page";
export const metadata = { title: "Sobre o Zuno" };
export default function Page() {
  return (
    <TrustPage
      title="Zuno"
      summary="Uma comunidade para desenhar, programar e conversar no navegador."
    >
      <h2>Como funciona</h2>
      <p>
        Na Zuno Central, entre como visitante para experimentar os canais, a voz e o quadro
        colaborativo. No Studio, a equipe pode planejar tarefas, registrar decisões e editar código
        em conjunto. A Central é pública.
      </p>
      <h2>Por que pedimos acesso ao perfil?</h2>
      <p>
        Você pode entrar com Google ou GitHub para manter seu perfil e participar de comunidades
        privadas. Usamos o identificador da conta para reconhecer você e o nome para mostrar sua
        participação. Não pedimos acesso ao Gmail, ao Drive ou a repositórios privados.
      </p>
      <p>
        Consulte a <a href="/privacidade">Política de Privacidade</a> e os{" "}
        <a href="/termos">Termos de Uso</a> ou <a href="/login">entre no Zuno</a>.
      </p>
      <h2>Contato</h2>
      <p>
        O Zuno é um projeto de Pedro Igor Campos. Para suporte ou solicitações de privacidade,
        escreva para {contact}.
      </p>
    </TrustPage>
  );
}
