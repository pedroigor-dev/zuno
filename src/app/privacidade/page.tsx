import { TrustPage, contact } from "@/components/trust-page";
export const metadata = { title: "Privacidade · Zuno" };
export default function Page() {
  return (
    <TrustPage
      title="Privacidade"
      summary="O Zuno é um projeto de Pedro Igor Campos. Aqui você encontra quais dados usamos, quem pode vê-los e como excluir sua conta."
    >
      <h2>Quando você entra</h2>
      <p>
        Usamos seu identificador do Google ou GitHub e seu nome ou login público para reconhecer sua
        conta. O provedor pode devolver outros campos do perfil, como foto. Não guardamos esses
        campos no login nem armazenamos sua senha ou os tokens do provedor. Cada provedor cria uma
        conta distinta.
      </p>
      <p>
        O navegador recebe um cookie de sessão. Guardamos uma referência protegida, a data de
        criação, o vencimento e uma indicação aproximada do navegador e sistema para você reconhecer
        as sessões. A sessão dura até sete dias ou, como visitante, 24 horas. O estado temporário do
        login vale por até dez minutos.
      </p>
      <p>
        A Vercel entrega a interface e encaminha as solicitações da API ao Render. As conexões em
        tempo real de chat, Studio e voz vão diretamente ao servidor do Zuno no Render. Para abrir
        cada conexão, usamos um passe de uso único que expira em 30 segundos.
      </p>
      <h2>Dados compartilhados</h2>
      <p>
        As mensagens, reações e atividades da Zuno Central ficam visíveis a quem entrar, inclusive
        visitantes. Um canal aberto à Central permite ler as novas mensagens a partir da abertura.
        Membros de comunidades veem os canais permitidos. Em salas independentes, trate o link de
        convite como uma chave. Não envie dados confidenciais.
      </p>
      <p>
        Armazenamos no servidor o perfil, as comunidades, os cargos, os canais, as mensagens, os
        arquivos e o trabalho do Studio para permitir colaboração. Quem tiver o endereço de uma foto
        de perfil poderá vê-la. O navegador pode manter uma cópia por até 24 horas. Mensagens de
        visitante podem permanecer após o fim da sessão. Se você entrar na conta e escolher
        vinculá-las, passarão a mostrar seu nome.
      </p>
      <h2>Áudio, código e serviços externos</h2>
      <p>
        O microfone depende da autorização do navegador. Na voz via Zuno, o áudio passa pelo
        servidor por uma conexão criptografada. O servidor pode processar o áudio e o IP de origem.
        Não há criptografia de ponta a ponta. A chamada não transmite seu IP aos demais
        participantes. O Zuno contabiliza o tráfego para limitar o consumo e não grava as chamadas.
        Os participantes podem fazer gravações por outros meios. O teste de microfone é local.
      </p>
      <p>
        No modo navegador, o programa e a entrada são executados localmente. Compartilhar o código
        envia uma cópia para a sala. No modo servidor, o código e a entrada seguem para um executor.
        Não inclua senhas ou chaves. Hospedagem, armazenamento, autenticação e serviços de rede
        podem processar dados técnicos, inclusive IP, em outros países. Consulte as políticas do{" "}
        <a href="https://policies.google.com/privacy">Google</a> e do{" "}
        <a href="https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement">
          GitHub
        </a>
        .
      </p>
      <h2>Finalidade e duração</h2>
      <p>
        Tratamos esses dados para prestar o serviço solicitado. Para proteger o serviço e seus
        usuários, limitamos tentativas por conta ou endereço de rede e mantemos registros de
        moderação. Contadores temporários expiram conforme a janela de uso. Banimentos podem
        conservar um identificador enquanto estiverem ativos. Esses controles servem à prevenção de
        abuso.
      </p>
      <p>
        O perfil e o conteúdo persistem enquanto necessários para o funcionamento dos espaços ou até
        a remoção. Preferências, status, dispositivos, convites recentes e rascunhos podem ficar
        neste navegador. Para removê-los, limpe os dados do site depois de exportar o que deseja
        conservar.
      </p>
      <h2>Seus controles</h2>
      <p>
        Em Configurações → Segurança e sessões você pode encerrar sessões ou excluir sua conta. A
        exclusão remove dados de perfil, vínculos, mensagens de canais, reações e arquivos enviados.
        Se houver outros membros, escolha quem assume a comunidade. Comunidades em que você está
        sozinho são excluídas com sua confirmação. A remoção física de arquivos pode levar mais
        tempo em caso de falha de armazenamento.
      </p>
      <p>
        Trabalho compartilhado e conversas do Studio, citações, cópias de terceiros e cópias de
        segurança podem permanecer. Excluir a conta do Zuno não apaga sua conta no provedor. Para
        acesso, correção, exportação, exclusão de conteúdo remanescente ou dúvidas, escreva a{" "}
        {contact}. Informe o espaço e a data aproximada. Nunca envie senhas ou tokens.
      </p>
    </TrustPage>
  );
}
