# Revisão para publicação — 11/12/2026

## Correções desta revisão

- Configurações mostram uma barra flutuante somente quando existem alterações. Salvar mantém o painel aberto; Redefinir restaura os valores. Fechar com alterações pendentes exige salvar ou redefinir.
- Preferências de voz participam do mesmo fluxo. O teste do microfone usa o rascunho e encerra ao trocar a entrada ou sair da aba.
- Seletores, sliders, medidor e controles de arquivo seguem as cores do Zuno. A barra tem espaço reservado na rolagem para não esconder os últimos campos.
- Trocar de aba volta ao início do conteúdo. Salvar/restaurar mantém um destino de foco acessível.
- O backend preserva o nome escolhido entre novas sessões e comunidades, com regressão automatizada.
- O template público da API inclui persistência de mídia local e configuração opcional S3.

## Verificação realizada

Ambiente descartável com duas identidades autenticadas independentes (Alice/Bob), API real, Socket.IO e navegadores Chromium separados. Nenhuma comunidade real foi apagada. O áudio é sintético; não houve captura do microfone pessoal.

| Área         | Cobertura                                                                                                                                                          |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Preferências | Seis abas em 320×640, 390×844, 768×1024 e 1280×720; rolagem, limites horizontais, teclado, nome inválido, salvar sem fechar, redefinir e fechamento com alterações |
| Aparência    | Escuro/claro/sistema combinados com as três atmosferas; sistema acompanhou o tema claro do ambiente                                                                |
| Sons/voz     | Modo silencioso, prévia sonora, volume zero/restauração, iniciar/parar teste e entrada/saída de chamada                                                            |
| Comunidades  | Oito abas de administração em desktop e celular; criação, convite e entrada da segunda conta; edição de mensagem e reação sincronizadas                            |
| Studio       | Quatro abas nas quatro larguras, tutorial de sete etapas, cartão/status, decisões e código compartilhados entre contas                                             |
| Exportação   | Prévia em tema claro e exportação PNG com confirmação de sucesso da interface; arquivo final não inspecionado nesta rodada                                         |
| WebRTC       | Dois participantes, conexão de áudio estabelecida, fala sintética indicada nos dois clientes e saída da chamada                                                    |
| Erros        | Execução indisponível informa o motivo; validação de perfil mantém rascunho e painel; sem erros de console no cliente inspecionado ao final                        |

Nenhuma largura testada apresentou transbordamento horizontal da página ou das configurações. Áreas próprias de edição podem ter rolagem interna intencional.

Automação local: 33 testes do frontend; 22 testes da API em SQLite; contrato compartilhado; build de produção; auditoria de dependências de produção sem vulnerabilidades reportadas. A suíte Docker passou com execução JavaScript/TypeScript/Python, stdin, erros, timeout, saída limitada, isolamento e limpeza. A CI repete a API em PostgreSQL e a suíte Docker.

## Publicação

1. Começar com uma instância da API, PostgreSQL persistente e backups; eventos/presença ainda não são distribuídos entre réplicas.
2. Frontend e API precisam de HTTPS e origem compatível com cookies SameSite: usar domínio comum ou proxy no mesmo domínio. Configurar OAuth/callback na URL definitiva.
3. Mídia exige volume persistente com backup ou bucket S3 privado configurado na API. Não guardar binários no PostgreSQL nem usar filesystem efêmero como armazenamento definitivo.
4. Voz entre redes depende de TURN ativo, credenciais válidas e acompanhamento de franquia. Testar em dois aparelhos/redes reais; o teste sintético local não substitui essa etapa.
5. Manter `EXECUTION_ENABLED=false` na primeira publicação. Habilitar somente após validar o worker dedicado com gVisor, TLS, firewall, cotas e isolamento no servidor final.
6. Confirmar login/logout, convite, upload, reconexão após restart e restauração de backup no endereço definitivo. Ver roteiro no repositório backend.

Limites desta rodada: viewports simulados, sem Safari/iOS físico, sem teste de carga de produção, sem auditoria externa de segurança e sem validação de todos os dispositivos de áudio. Esta revisão não significa ausência de bugs nem paridade completa com o Discord.
