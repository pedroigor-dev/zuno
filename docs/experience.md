# Aparência, sons e navegação

O Zuno mantém sua tipografia, atmosfera e identidade. A organização das configurações usa padrões familiares de aplicativos de comunidades:

- **Meu perfil:** nome e status locais.
- **Aparência:** claro, escuro ou sistema; atmosfera independente; densidade e tamanho das mensagens.
- **Sons e foco:** volume, categorias e Não perturbar. O botão de fone no perfil também alterna Não perturbar.
- **Acessibilidade:** redução de movimento, combinada com a preferência do sistema.
- **Atalhos:** Ctrl/⌘ + K para busca; Ctrl/⌘ + vírgula para configurações. Atalhos do editor e do quadro são preservados.

As preferências são locais ao navegador, sincronizadas entre abas. Cadastros antigos recebem os novos valores padrão sem perder mensagens. Não são configurações de conta no servidor.

## Sons

Tons originais sintetizados com Web Audio, sem downloads ou assets do Discord. O áudio só é desbloqueado após interação, usa um único contexto e limita rajadas. Todos os resultados também têm indicação visual. Não há som automático ao carregar ou reconectar.

Eventos: criação confirmada de comunidade, canal ou sala; mensagem enviada; convite copiado; código/decisões compartilhados; resultado de execução; falha de operação no Studio. Alterações automáticas no desenho não emitem som. Sons de mensagens recebidas, voz e notificações do sistema não fazem parte desta implementação.

O modo silencioso interrompe os tons ativos. Prévia respeita os controles do formulário. Bloqueios de áudio do navegador não impedem nenhuma operação.

## Referências de interação

Consultadas em 11/12/2026:

- [Discord — aparência, temas e densidade](https://support.discord.com/hc/en-us/articles/207260127-How-to-Change-Discord-Color-Themes-and-Customize-Appearance-Settings)
- [Discord — acessibilidade](https://support.discord.com/hc/en-us/articles/1500010454681-Accessibility-Settings-Tab)
- [Discord — notificações e sons](https://discord.com/blog/how-to-manage-your-discord-desktop-notifications)
- [Discord — Quick Switcher](https://support.discord.com/hc/en-us/articles/115000070311-Quick-Switcher)

## Verificação

`npm test` cobre migração de preferências, limites e categorias de som, silêncio, reuso do contexto e descarte dos nós de áudio. `npm run typecheck` e `npm run build` verificam a integração.

Verificação manual: abrir configurações, testar uma prévia, silenciar, mudar o tema e recarregar; visitar código/quadro/tarefas; repetir em viewport móvel. A prévia confirma o agendamento pelo navegador; a percepção do volume depende do dispositivo.
