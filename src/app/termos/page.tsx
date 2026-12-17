import { TrustPage, contact } from "@/components/trust-page";
export const metadata = { title: "Termos de uso · Zuno" };
export default function Page() {
  return (
    <TrustPage
      title="Termos de uso"
      summary="O Zuno é um ambiente em beta para conversar, desenhar e programar em grupo. Estas regras também valem para visitantes."
    >
      <h2>Uso responsável</h2>
      <p>
        Respeite as pessoas e as regras das comunidades. Não publique conteúdo ilegal, abusivo ou
        que viole direitos de terceiros. Não se passe por outra pessoa, envie spam, tente acessar
        espaços privados sem autorização ou use o executor para atacar sistemas ou contornar
        limites.
      </p>
      <h2>Seu conteúdo</h2>
      <p>
        Compartilhe apenas material que você tem direito de usar. Você mantém seus direitos e
        permite que o Zuno armazene, processe e exiba o conteúdo para operar os espaços escolhidos.
        Outras pessoas podem editar, copiar ou exportar o trabalho compartilhado. Combine com os
        participantes como reutilizá-lo.
      </p>
      <h2>Acesso e moderação</h2>
      <p>
        O acesso de visitante é temporário. Algumas ações exigem conta. Administradores podem
        restringir canais, remover mensagens ou banir participantes. Podemos limitar ou suspender
        acessos para proteger pessoas e o serviço. Para pedir revisão, escreva a {contact}.
      </p>
      <h2>Disponibilidade</h2>
      <p>
        Recursos e limites podem mudar. Falhas e perda de dados podem ocorrer durante o beta.
        Mantenha cópias do trabalho importante, revise o código antes de executá-lo e não envie
        segredos ou dados sensíveis.
      </p>
      <h2>Saída e dúvidas</h2>
      <p>
        Você pode sair a qualquer momento e excluir a conta nas configurações. Consulte a{" "}
        <a href="/privacidade">política de privacidade</a> para entender o que permanece em espaços
        compartilhados. O responsável pelo projeto é Pedro Igor Campos. Contato por {contact}.
      </p>
    </TrustPage>
  );
}
