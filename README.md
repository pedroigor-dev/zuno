<div align="center">
  <img src="public/zuno-mascot.png" width="120" alt="Mascote Zuno" />
  <h1>zuno. studio</h1>
  <p><strong>Pense junto. Desenhe a ideia. Construa com código.</strong></p>
  <p>Uma bancada colaborativa para pessoas que desenvolvem software.</p>
  <p>Next.js · TypeScript · CodeMirror · Socket.IO · WebGL</p>
  <p><a href="https://github.com/pedroigor-dev/zuno-backend">Backend NestJS + PostgreSQL</a></p>
</div>

![Sala do Zuno Studio](docs/screenshots/studio-room.jpg)

## Uma conversa com espaço para construir

O Studio reúne desafios guiados, um quadro de desenho, um editor de código, decisões técnicas e conversa na mesma sala. A proposta é praticar raciocínio em grupo: desenhar o fluxo antes da implementação, discutir alternativas e registrar por que uma solução foi escolhida.

Este repositório contém o **frontend**. A API está no repositório separado [zuno-backend](https://github.com/pedroigor-dev/zuno-backend). As salas do Studio usam comunicação real por WebSocket e persistência no PostgreSQL.

![Catálogo de desafios](docs/screenshots/studio-lobby.jpg)

## O que funciona

| Recurso                    | Comportamento nesta versão                                                    |
| -------------------------- | ----------------------------------------------------------------------------- |
| Salas por convite          | Criar uma bancada, copiar o link e entrar com um nome                         |
| Quadro colaborativo        | Retângulos, setas, desenho livre, notas, mover e excluir elementos            |
| Compartilhamento do quadro | Cada gesto é enviado ao soltar o ponteiro; exportação em SVG                  |
| Código                     | Editor TypeScript, JavaScript e Python; compartilhamento explícito e download |
| Conflitos                  | Código e decisões preservam o rascunho quando outra pessoa salva antes        |
| Conversa e presença        | Mensagens e participantes conectados atualizados em tempo real                |
| Desafios                   | Encurtador de URLs, two sum, rate limiter e uma bancada livre                 |
| Decisões e checklist       | Anotações compartilhadas e progresso marcado pelo próprio grupo               |
| Histórico local            | Os últimos convites ficam neste navegador para facilitar o retorno            |

**Não há execução de código nem correção automática de desafios.** O editor é uma área para escrever e revisar. O checklist não certifica que uma solução está correta.

## Rodar na sua máquina

Requisitos: **Node.js 24**, npm e Docker com Compose. Mantenha os dois projetos lado a lado:

```text
C:/source/
  zuno/             frontend
  zuno-backend/     API, testes e infraestrutura
```

Primeiro, na pasta do backend:

```sh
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

Os snapshots possuem uma revisão crescente: mensagens atrasadas não fazem a interface voltar a uma versão anterior. O cliente não enfileira alterações offline; informa a desconexão e mantém os rascunhos na sessão para revisão após reconectar.

```text
shared/studio.ts                 Contratos Zod e catálogo de desafios
src/app/studio/                 Rotas, metadados e estilos do Studio
src/components/studio/          Lobby, sala e quadro SVG
src/hooks/use-studio-room.ts    Conexão, presença, snapshots e confirmação
src/lib/studio-client.ts        HTTP e convites recentes
src/lib/board-geometry.ts       Limites geométricos das notas e dos traços
tests/                         Testes do estado local e geometria
docs/screenshots/              Capturas reais da aplicação
```

`shared/studio.ts` é a cópia versionada do contrato do backend. Para atualizar após uma mudança na API, use `npm run contract:sync`; para conferir os dois checkouts locais, `npm run contract:check`. Alterações de protocolo devem ser coordenadas entre os dois repositórios.

## Identidade visual e comunidades

O Studio preserva a identidade do Zuno: vidro escuro, brilho violeta, tipografia local, nebulosa WebGL e o mascote. A rota `/` mantém o protótipo anterior de comunidades e dá acesso ao Studio pela navegação.

**As comunidades da rota inicial continuam locais e demonstrativas.** Elas não usam a API das salas do Studio. Voz, vídeo, contas, cargos e moderação ainda não estão implementados. A documentação da primeira versão foi preservada em [Protótipo de comunidades](docs/community-prototype.md).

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

A verificação manual no navegador incluiu criação e entrada na sala, duas sessões simultâneas, quadro, compartilhamento de código, conflito entre editores e conversa. Os modelos de GitHub Actions ficam em `docs/ci.yml` nos dois repositórios. Ainda não estão ativos: a conexão GitHub atual não possui permissão `workflow`. Para ativá-los, publique os arquivos em `.github/workflows/ci.yml` usando uma conexão com essa permissão.

## Limites conhecidos

- O link concede leitura e edição; nomes são apelidos, sem identidade verificada, papéis ou revogação de convite. Não use salas para segredos ou dados sensíveis.
- Rascunhos não compartilhados ficam em memória e podem se perder ao fechar a sessão. A interface avisa antes de sair e permite baixar o código.
- O Studio foi implementado para uma instância da API. Distribuir presença e eventos entre instâncias exige um adaptador e controles adicionais.
- Há limites de 200 elementos, 500 pontos por traço, 200 mensagens recentes e conteúdo de código até 40 mil caracteres.
- Não há CRDT, cursores remotos, desfazer/refazer, avaliação automática ou sandbox de execução nesta etapa.

O próximo passo funcional é avaliar o uso das salas com pequenos grupos antes de adicionar autenticação e execução isolada de código.
