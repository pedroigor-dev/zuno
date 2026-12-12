# Comunidades, áudio e aparência — 11/12/2026

## Entrega

- Comunidades privadas por convite, canais e histórico persistidos no backend. Entrada idempotente; convites válidos por sete dias e até 100 usos.
- Mensagens de texto, respostas, reações e edição/exclusão da própria mensagem. Histórico de 50 em 50; autorização em cada operação.
- Uma bancada do Studio por comunidade, compartilhada entre contas. Participantes com nome e avatar; sem inventar presença online.
- Configurações → Voz: entrada, saída quando suportada pelo navegador, ganho do microfone, volume da chamada e teste local de até 30 segundos.
- Microfone e fone da barra lateral controlam a chamada. Desativar o áudio também silencia o envio.
- Prévia imediata dos temas e atmosferas; fechar sem salvar restaura a configuração anterior. Sistema acompanha o esquema do sistema operacional, podendo coincidir visualmente com Claro ou Escuro.
- Título do canal com a mesma fonte do restante da saudação; estrelas e nebulosa dentro das letras e brilho neon estático, sem loop de animação.

## Verificações

Dois navegadores, duas identidades descartáveis e API isolada: criação, convite, entrada, canal novo aparecendo na segunda conta, mensagens nos dois sentidos e histórico após recarregar. O teste encontrou contagem duplicada de participantes quando a conexão do Studio compartilhava transporte com a das comunidades; separar o ciclo de vida corrigiu a contagem para duas pessoas.

No navegador foram exercitadas as nove combinações de Escuro/Claro/Sistema com Violeta/Azul/Pôr do sol. Os atributos do tema, a cor de destaque e o fundo acompanharam as escolhas. Cancelamento restaurou Escuro/Violeta; Claro/Azul persistiu após recarregar. A mudança do evento do sistema nos dois sentidos e a remoção dos listeners são cobertas por teste automatizado, sem alterar o tema global do computador.

O diagnóstico WebRTC em um navegador passou com dois clientes reais: 1530/1646 bytes recebidos, rotas host/host, fala local/remota, mute, deafen, saída, reentrada e desconexão. A primeira chamada entre navegadores também conectou, mas repetições sem TURN permaneceram em negociação; isso não valida transporte entre redes distintas. Os testes usaram áudio sintético, sem captar o microfone do usuário. Troca entre headsets físicos depende de validação com os dispositivos e permissões do navegador.

Testes automatizados: 31 no frontend e 20 no backend. Cobrem ganho zero e liberação dos streams, saída não suportada, ações da barra lateral, sessão, origem, acesso entre comunidades, autor das mensagens, eventos restritos aos membros, duplicação, paginação e persistência após reiniciar a API.

Após atualizar o preview HTTPS, o diagnóstico público também passou: 1999/1823 bytes recebidos e rotas **relay/relay** via TURN, com fala local/remota, mute, deafen, saída, reentrada e desconexão. São dois clientes de diagnóstico no mesmo navegador; isso verifica o relay real, mas não substitui uma conversa com headsets e redes físicas diferentes. O título publicado foi inspecionado: saudação e nome do canal usam Inter Tight, sem animação contínua no neon.

## Limites e operação

Comunidades antigas do armazenamento local não são migradas automaticamente para um espaço compartilhado. Novas comunidades usam a API. Anexos ainda não são enviados nos canais compartilhados. Não há execução pública de código habilitada neste preview.

As tabelas têm índices e limites por conta/comunidade. A sincronização atual usa uma instância de API e notificação em memória; várias réplicas exigem um adapter/pubsub compartilhado e revisão da serialização de transações antes de alegar escala horizontal.

O diagnóstico de comunidades está restrito a desenvolvimento com `ZUNO_BROWSER_QA=true`; as identidades de teste são criadas pelo script de QA isolado, nunca pelo servidor público.

Referências: [seleção de saída na Web](https://developer.mozilla.org/en-US/docs/Web/API/HTMLMediaElement/setSinkId), [teste de microfone no Discord](https://support.discord.com/hc/en-us/articles/360020641332-Mic-Testing).
