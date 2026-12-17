import { TrustPage, contact } from "@/components/trust-page";
export const metadata = { title: "Segurança · Zuno" };
export default function Page() {
  return (
    <TrustPage
      title="Segurança"
      summary="Confira o endereço do provedor antes de entrar. O Zuno nunca pede sua senha do Google ou do GitHub."
    >
      <h2>Google</h2>
      <p>
        Em <strong>accounts.google.com</strong>, usamos OpenID Connect com as permissões{" "}
        <code>openid profile</code>. Validamos o token de identidade e usamos o identificador e o
        nome. Não pedimos acesso ao Gmail, Drive, contatos ou agenda.
      </p>
      <h2>GitHub</h2>
      <p>
        Em <strong>github.com</strong>, pedimos acesso padrão de leitura pública. Usamos o
        identificador e o login. Se a autorização incluir permissões adicionais, recusamos a
        entrada. Isso pode acontecer se você já autorizou outra versão do aplicativo. Revogue a
        autorização antiga antes de tentar novamente.
      </p>
      <h2>Como protegemos a sessão</h2>
      <p>
        Cada tentativa usa um código temporário, uma verificação vinculada ao navegador e PKCE. O
        backend não salva os tokens do provedor. O Zuno mantém seu próprio cookie HttpOnly. Na
        configuração pública, ele exige HTTPS. Você pode usar o modo visitante sem conectar um
        provedor.
      </p>
      <h2>Como sair e revogar o acesso</h2>
      <p>
        Em Configurações → Segurança e sessões, confira os navegadores conectados e encerre sessões
        desconhecidas. Use Sair do Zuno para encerrar a atual. Remova também a autorização nas{" "}
        <a href="https://myaccount.google.com/connections">conexões do Google</a> ou nos{" "}
        <a href="https://github.com/settings/applications">aplicativos autorizados do GitHub</a>.
        Revogar no provedor não encerra automaticamente uma sessão já aberta no Zuno.
      </p>
      <h2>Encontrou um problema?</h2>
      <p>
        Escreva em particular para {contact}. Descreva o que aconteceu sem incluir dados de outras
        pessoas, senhas, códigos de acesso ou links privados. O Zuno está em beta e ainda não passou
        por auditoria independente.
      </p>
    </TrustPage>
  );
}
