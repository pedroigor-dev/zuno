# Comunidades compartilhadas no Zuno

## Referências e decisões

Pesquisa realizada em 11/12/2026. O objetivo é tornar os fluxos familiares, preservando o visual e o Studio do Zuno; não prometer equivalência a todos os recursos do Discord.

| Referência                                                                                                   | Comportamento observado                                                      | Implementação no Zuno                                                                                                                                                                                                                                                   |
| ------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [Permissões do Discord](https://support.discord.com/hc/en-us/articles/206029707-Setting-Up-Permissions-FAQ)  | Cargos concedem permissões; categorias e canais podem ter regras próprias.   | Cargos com cor e permissões aditivas no servidor. Dono cria e atribui cargos. Todas as ações são verificadas na API, inclusive chamadas diretas. Canais de texto privados permitem selecionar cargos autorizados, com exceção explícita para dono e gerentes de canais. |
| [Emojis do Discord](https://support.discord.com/hc/en-us/articles/360041139231-How-to-Add-Emojis-on-Discord) | Seletor por categoria e coleção de emojis do servidor, sujeita a permissões. | Seletor Unicode, tons de pele, busca por nome em inglês, categorias traduzidas e pacote de até 50 imagens/GIFs por comunidade. Shortcodes `:nome:` são renderizados como componentes, sem HTML arbitrário.                                                              |
| [Banners do Discord](https://support.discord.com/hc/en-us/articles/360028716472-Server-Banners)              | Identidade visual na lista de canais; banners podem ser animados.            | Ícone e capa próprios, compartilhados entre membros. GIF vira WebP animado e poster estático. Animação por interação; movimento reduzido e modo mínimo mantêm o poster.                                                                                                 |
| [Spacebar](https://github.com/spacebarchat)                                                                  | Plataforma aberta de chat/voz compatível com Discord, sob AGPL.              | Referência de produto. Não incorporamos seu código nem dependemos de sua API.                                                                                                                                                                                           |
| [Stoat](https://github.com/stoatchat)                                                                        | Outra plataforma aberta voltada a comunidades.                               | Alternativa pesquisada; trocar a plataforma inteira eliminaria partes já próprias do Studio.                                                                                                                                                                            |
| [emoji-picker-react](https://github.com/ealush/emoji-picker-react)                                           | Biblioteca de seleção de emojis com licença MIT.                             | Dependência carregada dinamicamente ao abrir o seletor; emojis nativos evitam baixar um catálogo de imagens de terceiros.                                                                                                                                               |

## Fluxos disponíveis

- Instalação nova começa sem comunidades ou pessoas fictícias. O usuário escolhe nome e descrição ou entra com convite.
- Comunidades locais antigas são retiradas da interface **depois** de copiar o JSON original para `zuno.workspace.archive.before-shared.v1`. O botão inicial baixa essa cópia. Preferências e foto da conta permanecem. Não importamos mensagens locais como se tivessem sido enviadas por contas autenticadas.
- Menu no nome da comunidade → **Configurações da comunidade**: visão geral, cargos, membros, canais, emojis, convites e armazenamento.
- Membros veem o mesmo histórico e recebem eventos de atualização. Há paginação, envio idempotente, resposta, reação, edição própria e exclusão própria ou por moderador.
- O dono concede permissões independentes para editar comunidade/mídia, gerenciar canais, convidar, moderar mensagens e adicionar emojis. Cargos não podem elevar o próprio acesso. Não existe uma opção de administrador universal delegável.
- Participantes podem enviar uma imagem/GIF por mensagem, inclusive sem texto. O botão GIF abre o seletor de arquivo; **não é uma busca Tenor/Giphy**.
- Ícones, capas, nomes, cargos e emojis são recebidos pelos outros membros sem recarregar. GIFs podem ser animados por hover/toque.
- Convites expiram em 7 dias ou 100 entradas; quem tem permissão pode revogar todos. Revogação bloqueia novas entradas, não expulsa quem já entrou nem revoga convites independentes do Studio.

## Dados, limites e operação

O banco guarda metadados e IDs. Arquivos ficam em volume local persistente ou bucket S3 compatível, separado do caminho de avatares públicos. A leitura de mídia da comunidade exige sessão e participação, com `private,no-store`; não se deve colocar essa rota em cache público. Um CDN privado com URLs assinadas exige uma etapa adicional.

Uploads: 5 MB, PNG/JPEG/WebP/GIF, até 4096 px por dimensão, 60 quadros e 16 milhões de pixels somados. Sharp reencoda e remove metadados. Dois processamentos simultâneos por processo, timeout e rate limit por conta. SVG, caminhos de arquivo arbitrários e URLs externas não são aceitos. Limites por comunidade: 100 MB/500 arquivos, 50 emojis, 20 cargos, 50 canais, 100 membros. Anexos não vinculados e capas anteriores podem ser removidos em Armazenamento. Não há coleta automática de órfãos nesta versão.

Esses limites são de beta, não um teste de capacidade em grande escala. Escalar exige armazenamento S3 privado, fila de processamento, cotas globais, rotina de expurgo, observabilidade, índice de busca e fan-out distribuído. As transações atuais serializam operações para priorizar consistência; não foram dimensionadas para milhares de usuários simultâneos.

## Limites funcionais explícitos

Ainda não existem hierarquia de cargos delegável, permissões negativas granulares por canal, categorias editáveis, auditoria administrativa completa, threads/fórum, mensagens diretas, eventos, stickers, busca externa de GIFs, vídeo e compartilhamento de tela. O Studio mantém suas duas salas de voz, compartilhadas com todos os membros; privacidade por cargo se aplica aos canais de texto.

## Canais privados e moderação

- Em **Canais**, marque **Canal privado por cargo** e selecione os cargos autorizados. O dono e cargos com `manageChannels` sempre podem acessar. Sem cargos selecionados, somente eles têm acesso. Apagar um cargo não torna o canal público.
- A API filtra canais, histórico, escrita, edição, exclusão, reações e anexos. Uma URL de imagem já conhecida não contorna as regras. Anexos ainda não enviados só podem ser lidos pelo autor do upload. Dados recebidos antes da revogação não podem ser retirados de cópias já feitas pelo destinatário.
- Em **Membros**, os controles **Expulsar** e **Banir** pedem confirmação e motivo opcional. Cargos têm permissões independentes `kickMembers` e `banMembers`. Ninguém pode moderar a própria conta ou o dono; somente o dono pode moderar outro moderador. Mensagens antigas são preservadas.
- Expulsão encerra a participação; a pessoa pode voltar com convite, sem cargos anteriores. Banimento também bloqueia qualquer convite até a remoção em **Banimentos**. Remover o banimento não adiciona o usuário automaticamente.
- Salas do Studio ligadas a uma comunidade exigem associação ativa além do token: HTTP, conexão WebSocket, operações, execução e sinalização de voz. A moderação desconecta sockets existentes e limpa a presença de voz. Um convite direto do Studio não permite contornar a participação na comunidade. Salas independentes continuam usando seus convites.
- Eventos de revogação imediata são locais à instância da API. Este preview roda uma instância; distribuir a API exige propagação de revogações entre instâncias e adaptação do transporte de voz. O heartbeat também revalida a associação.
- Os dispositivos de entrada/saída, volumes e teste do microfone ficam em **Configurações → Voz**, com aplicação imediata. O Studio mantém somente os controles da chamada.

## Verificação

- API com duas contas + terceiro não membro: criação, convite, sincronização, paginação, cargos, revogação, tentativa de escalada, edição indevida, moderação e persistência.
- Mídia: upload real de PNG/GIF, poster, limites de quadros, arquivo inválido, acesso não autenticado, tentativa pela rota pública, anexo de outro autor, emoji duplicado e exclusão de arquivo em uso.
- Navegadores isolados: dono e convidado, cargo, envio de texto/imagem, emoji Unicode/customizado e capa recebida sem reload.
- Migração: backup antes da limpeza, execução única e falha de armazenamento sem sobrescrever o original.
- Build de produção, TypeScript, testes locais e CI com PostgreSQL/SQLite.
