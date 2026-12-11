<div align="center">
  <img src="public/zuno-mascot.png" width="150" alt="Zuno: uma pedrinha lilás sorridente com um broto elétrico" />
  <h1>zuno.</h1>
  <p><strong>Seu universo de conexões.</strong></p>
  <p>Comunidades, boas conversas e um espaço com a sua cara.</p>
  <p>Next.js · React · TypeScript · WebGL · Motion</p>
</div>

![Interface desktop do Zuno](docs/screenshots/desktop.jpg)

## A primeira órbita

Zuno é um protótipo de uma plataforma de comunidades que funciona no navegador. A estrutura segue o Discord (barra de comunidades, canais, conversa e membros por cargo) com um visual cinematográfico: abertura com o Z radiante se materializando, um Z em WebGL com distorção de onda de calor, aberração cromática e rastros de luz, fundo de nebulosa em shader, painéis de glassmorphism com bisel e brilho que segue o cursor, e um mascote interativo.

![Abertura do Zuno](docs/screenshots/intro.jpg)

**Esta versão é um frontend com persistência local.** As mensagens e comunidades criadas ficam no navegador. Não há autenticação, comunicação entre pessoas, servidor de mensagens ou chamadas de voz. Os participantes e as comunidades iniciais são dados de demonstração, identificados na interface.

## O que você pode experimentar

- Navegar entre comunidades e canais de conversa.
- Criar comunidades e canais, com validação de nomes duplicados.
- Enviar mensagens com emojis e imagens locais de até 750 KB.
- Responder, copiar, editar e excluir as próprias mensagens.
- Adicionar e remover reações sem alterar a contagem dos participantes de exemplo.
- Encontrar canais e mensagens pela busca ou pelo atalho `Ctrl/Cmd + K`.
- Explorar comunidades por assunto e adicioná-las à navegação.
- Personalizar nome, status, atmosfera e densidade das mensagens.
- Desativar movimento, além do respeito à preferência do sistema operacional.
- Fazer o pequeno Zuno pular com um clique.

O armazenamento usa `localStorage`, com sincronização de alterações entre abas da mesma origem. Essa sincronização usa o último estado gravado; não é um protocolo de colaboração e pode sobrescrever alterações simultâneas. Quando o navegador não permite salvar ou atinge sua cota, a interface exibe um aviso.

## Explore novos mundos

![Exploração de comunidades](docs/screenshots/explore.jpg)

<details>
  <summary>Ver a interface no celular</summary>
  <br />
  <img src="docs/screenshots/mobile.jpg" width="320" alt="Conversa do Zuno em uma tela de 390 pixels, com navegação recolhida" />
</details>

## Rodar localmente

Requisito: Node.js 22.9 ou superior. A versão foi verificada com Node.js 24.

```sh
cd C:/source/zuno
npm ci
npm run dev
```

Abra [localhost:3001](http://localhost:3001). Não é necessário configurar chaves, contas externas ou variáveis de ambiente.

Para executar a compilação de produção, encerre o servidor de desenvolvimento antes de iniciar outro processo na mesma porta:

```sh
npm run build
npm start
```

## Estrutura

```text
src/
  app/                       Página, metadados e estilos responsivos
  components/
    zuno-app.tsx             Navegação, formulários e composição das telas
    message-item.tsx        Mensagem, reações e ações contextualizadas
    welcome-banner.tsx      Banner da comunidade com o Z radiante e início do canal
    radiant-z.tsx           Z em WebGL: onda de calor, aberração cromática, brilho e rastros
    brand-mark.tsx          Logo com distorção SVG animada
    splash.tsx              Abertura cinematográfica (uma vez por sessão, pulável)
    ambient-background.tsx  Shader de nebulosa, estrelas e horizonte planetário
    mascot.tsx              Mascote com animação e interação
    modal.tsx               Dialog nativo com retorno de foco
    avatar.tsx              Avatares ilustrados em SVG
  hooks/
    use-workspace.ts        Persistência, hidratação e sincronização entre abas
  lib/
    model.ts                Tipos, dados iniciais e transformações do estado
    z-art.ts                Desenho do Z e paletas das atmosferas
tests/
  model.test.ts             Reações, normalização e recuperação do estado
docs/
  screenshots/              Capturas reais do protótipo
```

```mermaid
flowchart LR
    User[Pessoa no navegador] --> UI[Interface React]
    UI --> State[Estado tipado do workspace]
    State --> Hook[useWorkspace]
    Hook --> Storage[(localStorage)]
    Storage -. Evento storage .-> Other[Outras abas da mesma origem]
    UI --> Motion[Motion e parallax]
    UI --> GL[Fundo WebGL]
    Preferences[Preferência de movimento reduzido] --> Motion
    Preferences --> GL
```

## Decisões de implementação

**Efeitos sem comprometer a conversa.** A nebulosa renderiza em resolução reduzida a cerca de 30 quadros por segundo e pausa com a aba oculta. O Z do hero só anima enquanto está visível na tela. Com "Reduzir movimento" (ou a preferência do sistema), tudo vira um quadro estático e a abertura é pulada. Sem WebGL, o Z cai para um SVG e o fundo para CSS.

**Tipografia e imagens locais.** Inter Tight (interface), Instrument Serif itálico (destaques) e JetBrains Mono (rótulos) ficam em `src/app/fonts`. Os avatares são SVGs próprios, e o mascote fica em `public`. A interface não depende de serviços de imagens ou fontes em tempo de execução.

**Acessibilidade.** Botões com nomes acessíveis, foco visível, navegação por teclado, diálogo nativo, link para pular a navegação, estados de reação com `aria-pressed` e respeito a `prefers-reduced-motion`. Isso não substitui uma auditoria completa com leitores de tela.

**Escopo explícito.** As salas de voz são uma apresentação visual de um recurso futuro. Nenhuma permissão de microfone é solicitada. O protótipo não deve receber informações sensíveis.

## Verificação

```sh
npm run typecheck
npm test
npm run build
npm run format:check
```

Cinco testes automatizados cobrem transformações de reações, preservação do estado original, normalização dos canais e rejeição de dados locais inválidos. Os fluxos de mensagens, edição, busca, criação de canais/comunidades, filtro, participação e preferências também foram exercitados no navegador.

Layouts conferidos em 1440 × 900, 830 × 680 e 390 × 844. A checagem no celular não encontrou overflow horizontal. As capturas acima registram essa primeira versão.

## Próxima etapa do produto

Para que duas pessoas conversem de verdade, será necessário implementar autenticação, permissões de membros/canais, banco de dados, mensagens via WebSocket, armazenamento de anexos e controles de abuso. Voz e vídeo exigirão uma camada própria de comunicação, como WebRTC. Esses recursos ainda não fazem parte desta entrega.
