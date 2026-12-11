# Desempenho visual

Medição local em 11/12/2026, navegador Chromium integrado, Studio com quadro carregado, viewport 1920×1080, amostras de 15 segundos no build de desenvolvimento. Não é um benchmark universal ou medição de Web Vitals.

| Métrica                                 |           Antes | Após otimização |
| --------------------------------------- | --------------: | --------------: |
| Cadência média de requestAnimationFrame |        41,8 FPS |        50,2 FPS |
| Intervalo de quadro p95                 |         36,3 ms |         24,3 ms |
| Intervalos acima de 25 ms               | 114/627 (18,2%) |   25/754 (3,3%) |
| Long tasks acima de 50 ms               |               0 |               0 |

As amostras sugerem custo de composição/renderização: o fundo WebGL e o banner continuavam redesenhando enquanto o usuário trabalhava no Studio. A ausência de long tasks não prova, isoladamente, um gargalo de GPU. Hardware, carga concorrente e taxa do monitor influenciam os números; não há garantia de 60 FPS.

Mudanças: fundo estático no Studio por padrão; shaders com orçamento de pixels; efeitos decorativos com cadência limitada; pausa em abas ocultas e banners fora da tela; textura de granulação estática e do tamanho da tela; menor blur no modo equilibrado. Editor, quadro e voz continuam interativos.

Em **Configurações → Acessibilidade → Efeitos visuais**, escolha Equilibrado, Animado ou Econômico. O modo econômico remove o fundo WebGL e reduz transparências. Preferências antigas migram para Equilibrado sem perder mensagens. Redução de movimento do sistema continua respeitada.

Para repetir: abra `/?perf=1`, entre no Studio, aguarde o quadro carregar e clique em **Medir FPS por 15 segundos**. Mantenha a aba visível. O diagnóstico não grava conteúdo, não transmite telemetria e cancela ao ocultar a aba. Compare a mesma sala, viewport, zoom, modo visual e estado de interação. A leitura mede cadência do navegador, não o FPS interno do canvas do Excalidraw. Para uma análise completa, complemente com perfil de CPU/GPU e testes de desenho, código e chamada em dispositivos reais.

Uma amostra adicional no modo Econômico, mais tarde na mesma sessão, registrou **39,7 FPS**, p95 de **30,4 ms**, 165/596 intervalos acima de 25 ms e nenhuma long task. Isso mostra variação relevante entre execuções e não comprova ganho consistente de FPS. A redução do trabalho gráfico foi implementada, mas o desempenho deve ser reavaliado no dispositivo do usuário, idealmente com três amostras por modo e sem builds concorrentes. O spotlight decorativo também é desativado no Studio para não forçar layout/estilo durante cada movimento de desenho; fora dele, as atualizações são agrupadas por quadro.

Três amostras posteriores em Equilibrado registraram **34,1 / 34,7 / 28,6 FPS**, com p95 **42,3 / 42,4 / 54,5 ms** e nenhuma long task. Foram registradas para não selecionar apenas a melhor amostra. Persistem quedas nesta sessão; as mudanças reduzem trabalho desnecessário, mas não estabelecem que o gargalo esteja resolvido. É necessário um perfil do renderizador/GPU em condições controladas para atribuir a causa restante.

## Segunda investigação — build de produção

Em 11/12/2026, no preview HTTPS em Docker, o gargalo foi separado em dois caminhos:

1. **Edição do quadro:** cada `onChange` copiava a cena inteira com JSON, validava com Zod e gravava em `localStorage`, inclusive durante cada movimento do mouse. Agora o callback retém somente a cena mais recente. Normalização, validação e backup ocorrem ao encerrar o gesto (150 ms), pausar a edição (700 ms), ocultar a aba ou sair do quadro. Os limites de conteúdo continuam iguais. O checkpoint funciona offline; uma falha de envio antigo não substitui alterações mais novas.
2. **Composição visual:** as auras CSS do banner e a turbulência SVG da marca continuavam animando apesar do modo equilibrado. O banner agora respeita sua pausa, e a turbulência só anima no modo Animado, respeitando redução de movimento. No Studio equilibrado foi retirado o `backdrop-filter` da janela inteira; cores, transparência, bordas e tipografia permanecem.

### Isolamento no navegador

Produção, Studio incorporado, quadro vazio, viewport 1920×1080, DPR ≈1, modo Equilibrado, amostras de 15 s. Sem builds concorrentes durante as medições. O painel `?perf=1` permite isolar SVG, animações CSS, filtros ou ocultar a interface como controle. O isolamento é temporário e não altera preferências.

| Condição                       | FPS médio |     p95 | Intervalos >25 ms | Long tasks >50 ms |
| ------------------------------ | --------: | ------: | ----------------: | ----------------: |
| Antes do segundo ajuste visual |      37,9 | 30,4 ms |           186/569 |                 0 |
| Controle: interface oculta     |     162,2 |  6,2 ms |            1/2434 |                 0 |
| Sem filtros/blur CSS           |      54,0 | 24,3 ms |             7/810 |                 0 |
| Apenas animações CSS pausadas  |      39,1 | 30,4 ms |           127/587 |                 0 |
| Apenas SVG isolado             |      39,1 | 30,3 ms |           141/587 |                 0 |
| Após ajuste visual, amostra 1  |      77,8 | 24,3 ms |            9/1168 |                 0 |
| Após ajuste visual, amostra 2  |      77,8 | 24,3 ms |            6/1167 |                 0 |
| Após ajuste visual, amostra 3  |      79,2 | 24,3 ms |            3/1189 |                 0 |

No início desta rodada houve também leituras de 163,0 FPS no visual normal e 165,0 FPS isolando SVG. Elas não foram reproduzidas após recarregar/entrar no Studio e não servem para atribuir causalidade ao ajuste. A tabela registra a sequência posterior em que a queda reapareceu. O ganho observado decorre do conjunto de ajustes; este teste não atribui o ganho individual a cada efeito nem substitui um perfil completo de GPU.

### Custo da preparação da cena

Reproduzir com `npx tsx scripts/benchmark-drawing.ts`. São 240 callbacks sintéticos, uma cena de 400 formas e uma imagem com 300 KB de conteúdo base64. Compara o mesmo normalizador/validador executado a cada callback versus uma preparação da última cena ao final do gesto. Não mede renderização, armazenamento real, rede ou FPS; a assinatura de elementos continua sendo calculada no componente.

| Execução | Preparação a cada alteração | Preparação agrupada |
| -------- | --------------------------: | ------------------: |
| 1        |                  1437,48 ms |             5,37 ms |
| 2        |                  1295,85 ms |             5,13 ms |
| 3        |                  1319,93 ms |            10,72 ms |

### Validação e limites restantes

- 21 testes passaram, incluindo agrupamento da última versão, backup offline, falha de envio com edição concorrente, rascunho inválido, imagens, texto, setas e formas apagadas.
- Build de produção, TypeScript e formatação passaram.
- No navegador, uma sala de QA recebeu 400 retângulos via clipboard. O servidor confirmou sincronização; as formas reapareceram após navegação/reentrada. Um traço novo feito na primeira aba apareceu na segunda, sem recarregar. Nenhum erro de console foi registrado nessa aba.
- Ao selecionar e arrastar o conjunto de 400 formas três vezes, em Studio independente 1280×720 / DPR 1,25, a amostra registrou **60,3 FPS**, p95 **30,4 ms**, **98/906** intervalos acima de 25 ms e **3 long tasks**, somando **232 ms**. Essa amostra inclui interação e não é comparável diretamente ao quadro vazio de 1920×1080. Ainda há picos em cenas pesadas; não se afirma fluidez constante ou eliminação de todos os travamentos.
- Os testes de fila cobrem perda/reenvio logicamente. Nesta rodada não foi simulado corte real de rede nem executada chamada com pessoas em redes distintas.
