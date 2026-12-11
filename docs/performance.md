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
