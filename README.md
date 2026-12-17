<div align="center">
  <img src="public/zuno-mascot.png" width="120" alt="Mascote Zuno" />
  <h1>zuno. studio</h1>
  <p><strong>Pense junto. Desenhe a ideia. Construa com código.</strong></p>
  <p>Uma bancada colaborativa para pessoas que desenvolvem software.</p>
  <p>Next.js · TypeScript · Excalidraw · CodeMirror · Socket.IO · Docker · WebGL</p>
  <p><a href="https://github.com/pedroigor-dev/zuno-backend">Backend NestJS + PostgreSQL</a></p>
</div>

![Sala do Zuno Studio](docs/screenshots/studio-room.jpg)

## Uma conversa com espaço para construir

O Studio reúne desafios guiados, um quadro de desenho, um editor de código, decisões técnicas e conversa na mesma sala. A proposta é praticar raciocínio em grupo: desenhar o fluxo antes da implementação, discutir alternativas e registrar por que uma solução foi escolhida.

Este repositório contém o **frontend**. A API está no repositório separado [zuno-backend](https://github.com/pedroigor-dev/zuno-backend). As salas do Studio usam comunicação real por WebSocket e persistência no PostgreSQL.

![Catálogo de desafios](docs/screenshots/studio-lobby.jpg)

## Como experimentar

Em **Entrar como visitante**, o Zuno abre a interface principal na Zuno Central. A sessão dura 24 horas e o nome é sempre Visitante. Os canais de texto, o quadro, o código, as decisões, as tarefas e as salas de voz da Central são compartilhados. Evite publicar informações pessoais ou segredos nesse espaço.

Uma conta é necessária para personalizar o perfil, enviar arquivos, executar código, criar comunidades ou acessar áreas privadas. Depois de entrar na conta no mesmo navegador, você tem 30 minutos para vincular as mensagens e reações da sessão de visitante. O vínculo é opcional e torna seu nome visível nessas mensagens.

## O que funciona

O Studio apresenta um tutorial na primeira entrada. Para rever, use **Configurações → Atalhos** ou chame o mascote com **Alt+Z**. Foto/GIF e nick aparecem para os participantes reais da sala, inclusive na voz; o contorno verde indica atividade de áudio. Não há perfis nem comunidades de demonstração no início.

Veja a [verificação com duas contas](docs/profile-presence-review-2026-12-11.md), incluindo os limites do teste e como reproduzi-lo.

| Recurso                    | Comportamento nesta versão                                                                                               |
| -------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| Salas por convite          | Conta autenticada, criação de bancada e convite para edição compartilhada                                                |
| Quadro colaborativo        | Excalidraw: formas, setas curvas e ortogonais, pontos, texto, imagens, grupos, camadas, zoom, atalhos e desfazer/refazer |
| Compartilhamento do quadro | Sincronização por elemento após o gesto; importação de cenas e exportação PNG/SVG/Excalidraw                             |
| Código                     | Editor TypeScript, JavaScript e Python; compartilhamento explícito e download                                            |
| Execução                   | Container descartável, stdin, stdout/stderr, código de saída e duração                                                   |
| Imagem de código           | Temas, fundos, largura, margem, fonte, título, linhas; PNG 2×, SVG e copiar imagem                                       |
| Conflitos                  | Código e decisões preservam o rascunho quando outra pessoa salva antes                                                   |
| Conversa e presença        | Mensagens e participantes conectados atualizados em tempo real                                                           |
| Desafios                   | Encurtador de URLs, two sum, rate limiter e uma bancada livre                                                            |
| Decisões e checklist       | Anotações e Kanban com cartões, descrição, arrastar e status sincronizados                                               |
| Histórico local            | Os últimos convites ficam neste navegador para facilitar o retorno                                                       |

**Há execução de código, mas não correção automática de desafios.** O programa roda com limite de tempo e recursos, sem rede ou pacotes externos. O checklist não certifica que uma solução está correta. A saída é privada ao participante que executou; o código é compartilhado somente pelo botão correspondente.

## Rodar na sua máquina

Requisitos: **Node.js 24**, npm e Docker com Compose. Mantenha os dois projetos lado a lado:

```text
C:/source/
  zuno/             frontend
  zuno-backend/     API, testes e infraestrutura
```

Primeiro, na pasta do backend:

Copie `.env.example` para `.env`, configure um `RUNNER_SECRET` aleatório de pelo menos 32 caracteres e siga a [preparação do executor](https://github.com/pedroigor-dev/zuno-backend/blob/main/runner/README.md). O segredo nunca deve entrar no frontend.

```sh
docker pull node:24-alpine
docker pull python:3.13-alpine
docker compose up -d --build
```

Depois, nesta pasta:

```sh
npm ci
npm run dev
```

Abra [localhost:3001/studio](http://localhost:3001/studio). A API fica em `http://localhost:3002` e seu health check em `/health`. O banco usa um volume Docker persistente e a porta local `5433`.

O frontend usa a API local por padrão. Para outro endereço, crie `.env.local` a partir de `.env.example` e configure `NEXT_PUBLIC_STUDIO_API_URL` **antes do build**. Configure também `WEB_ORIGINS` na API. Fora de localhost, use HTTPS/WSS e endereços acessíveis aos participantes; um convite com localhost só funciona na própria máquina.

```sh
npm run build
npm start
```

Encerre o servidor de desenvolvimento antes de iniciar a versão de produção na mesma porta. Instruções para executar a API diretamente com Node e para o fallback SQLite estão no README do backend.

## Arquitetura

```mermaid
flowchart LR
    A[Participante A · Next.js] -->|HTTP · criar sala| API[NestJS API]
    A <-->|Socket.IO| GW[RoomGateway]
    B[Participante B · Next.js] <-->|Socket.IO| GW
    GW --> Service[RoomService · validação e versões]
    API --> Service
    Service --> Store[RoomStore · compare-and-swap]
    Store --> PG[(PostgreSQL · Docker)]
```

O frontend mantém rascunhos de código e decisões durante a sessão. Ao compartilhar, envia a versão de origem. A API rejeita alterações obsoletas e devolve o estado atual para comparação. Cada elemento do quadro tem sua própria versão, permitindo adicionar elementos distintos simultaneamente.

Os snapshots possuem uma revisão crescente: mensagens atrasadas não fazem a interface voltar a uma versão anterior. O quadro guarda uma cópia local pendente e tenta sincronizá-la ao reconectar. Código e decisões continuam com compartilhamento explícito e detecção de conflito.

```text
shared/studio.ts                 Contratos Zod e catálogo de desafios
src/app/studio/                 Rotas, metadados e estilos do Studio
src/components/studio/          Lobby, sala, quadro Excalidraw e ferramentas de código
src/hooks/use-studio-room.ts    Conexão, presença, snapshots e confirmação
src/lib/studio-client.ts        HTTP e convites recentes
src/lib/board-geometry.ts       Limites geométricos das notas e dos traços
tests/                         Testes do estado local e geometria
docs/screenshots/              Capturas reais da aplicação
```

`shared/studio.ts` é a cópia versionada do contrato do backend. Para atualizar após uma mudança na API, use `npm run contract:sync`; para conferir os dois checkouts locais, `npm run contract:check`. Alterações de protocolo devem ser coordenadas entre os dois repositórios.

## Identidade visual e comunidades

O Studio preserva a identidade do Zuno: vidro escuro, brilho violeta, tipografia local, nebulosa WebGL e o mascote. A rota `/` reúne comunidades compartilhadas e acesso direto ao Studio.

**Comunidades são compartilhadas por conta e convite.** Canais, participantes e mensagens persistem na API; alterações são notificadas por Socket.IO. Há cargos, canais privados por cargo, expulsão, banimento, convites revogáveis, ícone/capa, imagens e emojis personalizados. Cada pessoa pode editar ou excluir suas próprias mensagens, respeitando as permissões. O histórico carrega 50 mensagens por página. Dados legados do navegador não são publicados automaticamente. A documentação histórica foi preservada em [Protótipo de comunidades](docs/community-prototype.md).

<details>
  <summary>Studio no celular</summary>
  <br />
  <img src="docs/screenshots/studio-mobile.jpg" width="320" alt="Zuno Studio no celular" />
</details>

## Verificação

```sh
npm test
npm run build
npm run typecheck
```

Os testes cobrem transformações do estado local e regressões na geometria do quadro. A API possui testes de integração separados com clientes Socket.IO reais, executados em SQLite e PostgreSQL: convites inválidos, concorrência, repetição de operações, isolamento de salas, limites de conteúdo e persistência após reinício.

A verificação manual no navegador incluiu criação e entrada na sala, duas sessões simultâneas, quadro, compartilhamento de código, conflito entre editores e conversa. A CI está configurada em `.github/workflows/ci.yml` e executa testes, build de produção e checagem de tipos a cada push ou pull request. Acompanhe as execuções em [GitHub Actions](https://github.com/pedroigor-dev/zuno/actions).

## Limites conhecidos

- Bancadas avulsas usam convite de edição compartilhada, sem expiração/rotação. Comunidades têm cargos e convites com validade de sete dias, até 100 usos e revogação. Não use bancadas avulsas para segredos.
- Rascunhos não compartilhados ficam em memória e podem se perder ao fechar a sessão. A interface avisa antes de sair e permite baixar o código.
- O Studio foi implementado para uma instância da API. Distribuir presença e eventos entre instâncias exige um adaptador e controles adicionais.
- Há limites de 500 elementos (incluindo exclusões), 3.000 pontos por traço, 2 MB por quadro, 200 mensagens recentes e código até 40 mil caracteres. Imagens devem ser PNG/JPEG/WebP de até aproximadamente 750 KB cada.
- O quadro resolve conflitos pela versão e nonce de cada elemento. Edições simultâneas na mesma forma têm um vencedor determinístico; não há CRDT de texto nem cursores remotos.
- Execução local controlada: até 7 segundos, 192 MB, 0,5 CPU e 64 KiB de saída. TypeScript usa remoção nativa de tipos do Node, sem typecheck. Docker não é isolamento absoluto para uma plataforma pública: o executor deve ficar em máquina dedicada com proteções adicionais antes desse uso.
- A imagem do código limita a exportação a 200 linhas e 20 mil caracteres. O download do arquivo de código não tem esse limite de linhas.

Antes de abrir o executor ao público, configure o GitHub OAuth e a infraestrutura dedicada descrita no roteiro do backend. Autenticação e cotas persistentes já estão implementadas. A colaboração pode ser publicada com o executor desativado. Veja a [revisão final e pendências de publicação](docs/release-review.md).

## Referências e escolhas

O quadro usa o [SDK aberto do Excalidraw](https://docs.excalidraw.com/docs/@excalidraw/excalidraw/integration), em vez de reproduzir seu motor de geometria. A organização espacial de notas e conexões segue a ideia de [Canvas do Obsidian](https://help.obsidian.md/plugins/canvas), sem implementar vault, backlinks ou plugins do Obsidian. A exportação de código foi inspirada no [Carbon](https://carbon.now.sh/), com renderização local própria usando html-to-image. Os controles do executor seguem a documentação de [Docker run](https://docs.docker.com/engine/containers/run/).

## Studio dentro da comunidade

O botão **Zuno Studio** abre quadro, código, decisões e tarefas na própria interface. Cada comunidade compartilhada tem uma bancada persistente comum a todos os participantes. Use **Convidar para comunidade** para compartilhar canais e histórico; **Convidar** dentro do Studio compartilha apenas a bancada. `/studio` permanece como catálogo opcional. Os espaços antigos locais mantêm sua associação anterior.

O Kanban tem **A fazer**, **Em andamento** e **Concluído**, criação/edição de cartões, descrição, arrastar entre colunas e seletor acessível por teclado/toque. Mudanças têm confirmação e controle de versão; cartões antigos do checklist são preservados. Abra a aba **Tarefas** para a visão ampliada.

## Conta e execução

No Docker local, use **Entrar no ambiente local**. Para o serviço público, o backend usa **GitHub OAuth com PKCE** e cookie HttpOnly/Secure; nenhuma senha ou token GitHub é guardado no frontend. Sessão e convite são exigidos no HTTP e no WebSocket.

O console mostra a cota: **10 execuções por minuto, 50 por dia por conta** (renovação UTC, horário exibido no seu fuso). Há uma execução simultânea por usuário/sala e duas globais. Os limites persistem no banco após reinícios.

A configuração de domínio, GitHub OAuth, TLS, banco e worker gVisor está no [roteiro de publicação do backend](https://github.com/pedroigor-dev/zuno-backend/blob/main/deploy/README.md). O login real com GitHub exige cadastrar o OAuth App; o modo local serve para desenvolvimento.

## Conversar por voz

Na comunidade, clique em **Sala de estar** ou **Foco & companhia**. No Studio, escolha o canal e clique em **Entrar na voz**, autorizando o microfone. Envie o convite da bancada para os demais participantes e usem o mesmo canal. A chamada continua ao alternar entre desenho, código, tarefas e decisões.

- Até **6 participantes por canal**, com áudio WebRTC, indicador de fala, silenciar microfone, silenciar escuta e microfone, volume e saída.
- Sair do Studio, perder a conexão ou encerrar a sessão desliga a captura. Reconectar a página não abre o microfone automaticamente.
- O Zuno não grava áudio. Efeitos sonoros e “Não perturbar” são independentes do volume da chamada.
- Sessões duram até uma hora; depois, entre novamente. A implementação usa malha entre participantes e uma instância da API.

**Para publicar:** HTTPS e TURN autenticado são obrigatórios. O modo público recusa chamadas sem configuração e usa relay para evitar expor endereços diretos entre participantes. Veja [configuração da voz](https://github.com/pedroigor-dev/zuno-backend/blob/main/docs/voice.md). Nenhum servidor TURN foi provisionado por este código.

Em desenvolvimento, `/dev/voice-check` testa dois clientes WebRTC reais com áudio sintético (sem microfone): transporte bidirecional, mute, deafen, saída, reentrada e desconexão. A rota responde 404 em produção. Os testes unitários cobrem permissão negada e cancelamento/desmontagem enquanto o acesso ao microfone está pendente. O teste local não substitui validar dispositivos e redes diferentes com TURN antes do lançamento.
