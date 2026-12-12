# Revisão de presença, mascote e onboarding — 11/12/2026

## Duas contas simultâneas

Teste no navegador integrado do Codex e no Edge, com sessões autenticadas diferentes (Alice e Bob), API Nest, Socket.IO e WebRTC reais. A captura usou um tom sintetizado, sem acessar o microfone do usuário. Banco SQLite, arquivos de avatar e contas ficaram em diagnóstico isolado, em loopback. Nenhum perfil real foi alterado.

- PNG de uma conta e GIF da outra carregaram na lista do canal, painel de voz, cabeçalho do Studio e “Na bancada agora”. Repetimos com os formatos invertidos.
- GIF remoto alternou da imagem estática de 256 px para WebP animado de 128 px ao passar o mouse. O arquivo de entrada tinha dois quadros. A animação sob demanda poupa recursos; movimento reduzido mantém a imagem estática.
- Ambos mostraram `2/6 na voz · 1 conexões de áudio`, com contorno verde `rgb(66, 217, 135)` quando havia sinal.
- Silenciar uma conta removeu seu indicador também na outra sessão. Desligar o tom removeu os indicadores restantes. Sair da voz removeu o participante da lista sem remover sua presença no Studio.
- **Bug corrigido:** mudar o nick recriava o socket e encerrava a chamada. Agora `room.rename` autentica, valida e limita a atualização, publica o nome e preserva socket e sessão de áudio. Reteste dos dois nicks manteve `2/6` e uma conexão de áudio nos dois lados.

Isso valida sincronização e renderização entre contas; não substitui teste acústico com microfones físicos em redes diferentes. O diagnóstico não usa TURN nem consome a franquia Metered.

## Interface

- Removido o botão flutuante `?`. **Alt+Z** chama o mascote em qualquer rota; ele não aparece sozinho por temporizadores. Atalho documentado nas configurações.
- Tutorial com [Driver.js](https://driverjs.com/docs/configuration): Quadro, Código, Decisões, Tarefas, painel lateral, voz e convite. Primeira entrada de cada conta neste navegador; permite avançar, voltar, fechar e rever pelo mascote ou por Configurações → Atalhos.
- Testados início automático nas duas contas, sete etapas, retorno, fechamento, restauração da aba, chamada durante o guia e reabertura. Corrigida a disputa entre fechamento do modal e abertura do guia.
- Em 390 × 844, tutorial e painel lateral couberam na tela sem overflow horizontal. A etapa do painel o abre automaticamente.
- Na prévia de produção, corrigido o início do tutorial atrás das boas-vindas: links diretos abrem o Studio sem introdução, e a bancada só conecta após a entrada. Ajustado também o contraste dos botões do guia quando recebem foco pelo teclado.
- Instalação limpa sem comunidades, mensagens ou participantes inventados. Criação do primeiro canal passou. Migração preserva mensagens do usuário e associações com salas de Studio, removendo seeds conhecidos.
- Notas e organização da comunidade continuam locais. Compartilhamento real de presença, voz, quadro e conversa ocorre no Studio.

## Reproduzir

1. Backend: `npm run build` e `node scripts/profile-browser-qa.cjs`. Entry point separado, somente `127.0.0.2:3092`, banco temporário, duas identidades descartáveis e execução desativada. Nunca é carregado pelo servidor publicado.
2. Frontend: definir `ZUNO_BROWSER_QA=true` e `NEXT_PUBLIC_STUDIO_API_URL=http://127.0.0.2:3092`; iniciar `next dev --hostname 127.0.0.2 --port 3091`.
3. Em navegadores com cookies independentes, abrir `http://127.0.0.2:3092/qa/login/alice` e `http://127.0.0.2:3092/qa/login/bob`.
4. O diagnóstico renderiza componentes reais de Studio, perfil e lista lateral. Entrar na voz, alternar tom, enviar PNG/GIF, alterar nick, silenciar e sair. Encerrar ambos os servidores ao concluir.

`/dev/profile-check` retorna 404 em produção e exige opt-in em desenvolvimento. Não execute o servidor de diagnóstico em interfaces públicas.

## Verificações automatizadas

- Frontend: 27 testes, typecheck, contrato compartilhado e build de produção.
- Backend: 19 testes, incluindo avatar bidirecional, GIF, nick sem reiniciar sessão, nomes inválidos, avatar forjado e isolamento entre salas.
