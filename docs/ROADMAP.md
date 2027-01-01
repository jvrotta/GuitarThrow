# Roadmap

> Fonte do "o que fazer agora". Atualizado ao fim de toda tarefa (regra em `CLAUDE.md`).

## Próximo passo

0. **Plano de melhoria em `docs/PLAN.md`**: Fases 1 (base confiável), 2 (um só sistema visual, responsivo),
   3 (ver e ouvir o ritmo) e 4 (juiz de ritmo) prontas em código. As gravações do violão (abaixo) são **opcionais**: o usuário prefere seguir sem elas por enquanto.
   Fases 5 a 9 prontas (ajustes, som de nylon, trilha, acervo, evolução e ferramentas). O plano está completo em código: **próximo = teste no iPhone**.
1. **Teste completo no iPhone (usuário, com o violão)**, nesta ordem:
   - Menus novos: abas Início / Músicas / Afinador / Ajustes; filtros e busca em Músicas; tela da música (modo,
     velocidade, Tocar); "Continuar" no Início. Ver se o vidro (blur) e o desenho do braço ficam leves no iPhone.
   - Novo em 2027-01-01: gesto de voltar do iPhone em todas as telas; prática em pé e deitado (nada cortado, recorte da
     câmera); folha "Opções"; receber uma ligação ou tirar o fone durante a prática → aviso e "Ligar microfone" →
     Play-along recomeça com contagem; sair do Afinador logo ao abrir → o indicador de microfone do iPhone apaga.
     O app instalado pode precisar ser removido e adicionado de novo para girar livremente (manifesto mudou).
   - Fase 3 (ritmo): **Ouvir** em "Batida: baixo, baixo-cima, cima-baixo-cima" — o som sai com a chave de silencioso ligada?
     Parece violão? As setas acendem junto com o som (também com fone Bluetooth)? Marcar um trecho A–B e ouvir em loop;
     trocar Ouvir → Espera → Ouvir (o microfone liga e desliga, sem travar o som). Divisão do clique em colcheia.
   - Fase 4 (juiz de ritmo): "Batida: baixo, baixo-cima…" em Espera e Play-along a 50 % e 100 % — cada batida conta uma vez?
     As ↑ são ouvidas? Bater palma ou no corpo do violão com o acorde soando: a tab **não** pode andar.
     Opcional, quando der: **gravações de 5 s** (Afinador → Diagnóstico → Gravar 5 s) para conferir o juiz com o som real:
     (1) um Em em colcheias ↓↑; (2) um E5 abafado em colcheias; (3) um Lá grave solto repetido.
   - Afinador (corda nova na 1ª): tocar na 1ª corda no desenho e subir devagar; "Muito aguda" nunca pode virar "aperte".
     Gravação guiada: Afinador → Diagnóstico → escolher 1 a 4 → Ouvir o exemplo → Gravar 5 s, seguindo as marcas.
   - Fase 5 (ajustes rápidos): errar 3 vezes no Espera → aparece "Pular"; um toque no mini-mapa não muda a música, o segundo
     muda; Afinador → "Ouvir a 6ª corda" soa no volume certo com o microfone ligado?
   - Fase 6 (som e tela): Ouvir "Balada Limpa" e "Batida" — parece violão de nylon? As notas do acorde continuam soando?
     Letras p i m a legíveis? Opções → Letras grandes ajuda?
   - Fase 7 (trilha): Início → Sua trilha. Os textos ajudam? Tocar "Mão direita", "Primeiro dedilhado" e "Amazing Grace" no Espera.
   - Fase 8 (acervo): Ouvir 2 ou 3 peças de cada estante nova (Dedilhado, Cantigas, Clássicas). Alguma nota soa errada?
     As melodias vieram de fontes livres e os arranjos foram conferidos só por teste, não de ouvido.
   - Fase 9 (evolução): no fim de uma música com erros, tocar em "Compasso N" → repete só ele, mais devagar, e sobe após duas
     voltas limpas. Início → Metrônomo (firme? alto o bastante?), Acordes (Ouvir), Evolução (minutos do dia batem?).
     Ajustes → Salvar cópia → guardar em Arquivos → Restaurar a partir dele. Abrir o app em modo avião.
   - Ajustes → **Calibrar com o violão** (corda solta a cada clique) → Salvar.
   - Espera: "Cordas soltas", "Cromático", uma nota errada, ruídos (batida no corpo, palmas, fala).
   - Acordes: "Mi menor e Lá menor" (tocar um acorde incompleto de propósito → "Faltou …"), "Sol, Dó e Ré".
   - Play-along: "Cordas soltas" a 50 % e 100 % (Perfeito/Bom, adiantado/atrasado, clique do metrônomo audível?),
     "Ritmo: Lá menor, Dó, Sol, Ré"; loop A–B; resumo e estrelas na biblioteca; "Continuar" na tela inicial.
   - Importar: colar uma tab em texto; abrir um arquivo .gp (se tiver).
   - Rock: "Power Chords: E5, A5, D5" e "Garagem" (Espera e Play-along).
   - Metal: "Peso na Sexta" e "Motor Thrash" (Mi grave solto rápido: o caso mais difícil para o juiz).
   - Tradicionais: "Jingle Bells" (muitas notas repetidas: Mi Mi Mi, Fá Fá Fá) e "Greensleeves" (3/4, Play-along).
   Se algo falhar: gravar 5 s no painel de debug do afinador e mandar o WAV (vira fixture em `tests/fixtures/`).
2. Ajustar o que o teste mostrar; depois ampliar a biblioteca de domínio público (M6).

## Marcos

### M0 — Esqueleto e deploy
- [x] Vite + TS estrito + Preact + Vitest; scripts `dev`, `build`, `test`
- [x] Manifest PWA + service worker (offline), ícones (`npm run icons`), orientação paisagem
- [x] Pastas `src/{audio,music,engine,ui,storage}` com `index.ts` comentado; utilitários de nota + testes
- [x] Workflow `.github/workflows/deploy.yml` (testa, builda com `BASE_PATH=/<repo>/`, publica no Pages)
- [x] Primeiro deploy no ar: https://jvrotta.github.io/GuitarThrow/ (repo `jvrotta/GuitarThrow`)
- [x] App instalado no iPhone (usuário)

### M1 — Afinador + painel de debug
- [x] Captura do mic (AudioWorklet em arquivo próprio, sem eco/ruído/ganho automático)
- [x] Detecção de pitch (`pitchy`) + nota (solfejo e cifra), cents, corda mais próxima; testes com sinais sintéticos das 6 cordas
- [x] Painel de debug: Hz bruto, clareza, dB, aceito, frames/s, taxa, latência, processamento aplicado
- [x] Gravar 5 s no painel e salvar WAV (Compartilhar no iOS)
- [x] Validação no iPhone: Mi grave estável (usuário, 2026-11-18)
- [x] Redesenho após o teste: cordas em destaque, auto + trava, ✓ por corda, mic no toque, retrato/paisagem, home nova
- [x] Aprovação do redesenho no iPhone (usuário, 2026-11-18)

### M2 — Tab rolando
- [x] Modelo `Song`/`SongEvent` + conversor alphaTab → Song (reusável no M6) + `Transport` (engine)
- [x] Script alphaTex → JSON + `content/catalog.json` (roda no dev/build/test; CI em Node 24)
- [x] Render da tab em canvas (cursor fixo a 1/3, sustentação, compassos, HiDPI) + arrastar para navegar
- [x] Telas Músicas (biblioteca) e Visualizar (▶/pausa, 50/75/100%, contador de compassos, aviso para girar)
- [x] 3 exercícios + Ode à Alegria (domínio público)
- [x] Teste no iPhone (substituído pelo teste do M3: a tela de visualização virou a tela de prática)

### M3 — Sessão de prática + Modo Espera (notas simples) — desenho em DESIGN §9
- [x] Modelo: `finger` por nota (alphaTex `{lf 2}` = indicador + dedução por compasso)
- [x] Áudio: detector de ataque (bloco de 11 ms + clique de alta frequência) + `NotePlayed`; notas repetidas a 0,2 s
- [x] Áudio: `WaitJudge` orientado à nota-alvo (funciona com cordas anteriores soando)
- [x] Áudio: juiz refeito após o 1º teste no iPhone (ruído virava nota, quinta/oitava aceitas): espectro do som novo,
      harmônicos destacados, afinação estável; 21 cenários com áudio realista
- [x] Engine: `PracticeSession` (Espera): contagem de 1 compasso, alvo, hit/erro, combo, precisão, estrelas, seek
- [x] Tela de prática: pílulas por dedo/resultado, bolinha, HUD, "Você tocou X", mini-mapa, resumo; verificada com som simulado
- [ ] Teste no iPhone (usuário)

### M4 — Modo Espera: acordes
- [x] Juiz de acordes: harmônicos próprios de cada nota + cobertura acima do acaso (não chroma; DESIGN §7); "Faltou …"
- [x] Nome do acorde na tab e na dica; 3 exercícios de acordes (Em/Am, G/C/D, ritmo Am–C–G–D)
- [ ] Teste no iPhone (usuário)

### M5 — Play-along
- [x] `PlayAlongSession`: janelas Perfeito/Bom, adiantado/atrasado, erro por tempo; tempo medido no ataque
- [x] Metrônomo (clique sem altura, no AudioContext do mic) + contagem de 1–2 compassos; loop A–B
- [x] Calibração de latência (tela própria) + ajuste manual em Ajustes
- [x] Teste de integração com áudio sintético (no tempo, ±120 ms, ±250 ms, nota pulada, acorde)
- [ ] Teste no iPhone (usuário)

### M6 — Conteúdo e progresso
- [x] Estante Rock (7 peças originais: Iniciante 3, Médio 2, Avançado 2) + teste que "toca" cada uma com áudio sintético
- [x] Rock +2 (Boogie de Lá, Hino de Arena) e estante Metal (6 peças originais: galope, trítono, balada limpa, thrash, solo)
- [x] Estante "Tradicionais e clássicas": 8 músicas completas de domínio público (níveis 1–4), Ode à Alegria completada
- [ ] Outras estantes (blues, cantigas brasileiras de domínio público, violão clássico)
- [x] Importadores: tab em texto (parser próprio), Guitar Pro / MusicXML (alphaTab sob demanda); apagar importada
- [x] Progresso por música (melhor por modo, estrelas na biblioteca), "Continuar", tela Ajustes
- [x] Menus refeitos (referência: apps esportivo/música): barra de abas, Início com braço desenhado, Músicas com
  busca/estilos/níveis e capas tipográficas, tela da música antes da prática (modo + velocidade + melhor resultado)

## Problemas conhecidos

- Da revisão de 2027-01-01 (`docs/PLAN.md` §2) continuam abertos, na importação, escolha de faixa, segunda voz e afinação diferente (Fase 7).
- Importação: repetições e casas 1/2 são desdobradas; saltos "D.C.", "D.S." e "Coda" ainda não. Testado com partituras
  alphaTex; falta conferir com um .gp real.
- Recordes salvos antes de 2027-01-01 podem ter sido obtidos pulando trechos; Ajustes → Apagar progresso limpa.
- Atualização do PWA: quem já tinha o app aberto pode ver a versão antiga na 1ª abertura após o deploy;
  a nova aparece ao reabrir (conferir pelo número de versão no rodapé).
- Ao voltar do segundo plano o microfone é desligado de propósito; o usuário toca "Ligar microfone" de novo.
- `npm audit` acusa ReDoS em `picomatch`/`minimatch`/`glob` via vite/vitest/vite-plugin-pwa: só ferramentas de build,
  nada vai para o app publicado. Reavaliar ao atualizar dependências.
- Juiz com **violão real** (2027-01-01; 120 trechos de 30 s do GuitarSet, 6 músicos, músicas livres, Play-along; cordas e microfone
  diferentes dos do usuário). Toques ouvidos: notas separadas (≥ 0,3 s) 90 %; acordes separados 80 %; notas a cada 0,15–0,3 s 73 %;
  acordes nesse ritmo 63 %; mais rápido que isso 43 %. Alvo um semitom errado aceito em 1 a 3 % (5 % nos mais rápidos).
  Causas que sobram: toque suave sem ataque claro e notas do acorde encobertas. Não aceitar acorde sem conferir a afinação: errados vão a 20 %.
- Juiz de ritmo (Fase 4), batidas repetidas: medido com **áudio sintético**. Limites medidos:
  batida ↑ muito fraca sobre um acorde forte pode passar sem ser ouvida (no modelo de corda mais difícil, ~90 % a 120 bpm);
  a mesma nota a cada 150 ms (semicolcheia a 100 bpm) é ouvida cerca de metade das vezes; a 190 ms, 94 % ou mais.
- Juiz: se a **primeira** batida de um acorde novo não é aceita, as repetições dele também tendem a falhar até uma entrar.
- Juiz: acordes contidos um no outro se confundem (Em7 por Em, G por G5) e alguns power chords também (A5 por E5):
  ~10 % dos pares errados numa matriz de 14 acordes. Já era assim antes da Fase 4 (92 → 98 em 988). Rever com gravações.
- Painel do navegador oculto (Claude Code) estrangula a animação: o Play-along só foi verificado por teste de integração
  e a calibração com som simulado; o tempo real precisa do teste no iPhone.
- Importar Guitar Pro/MusicXML precisa de internet na 1ª vez (alphaTab fica fora do precache).
- No iPhone, com o microfone aberto, o som do metrônomo pode sair baixo (rota de áudio do iOS): conferir no teste.
- No Git Bash do Windows, `BASE_PATH=/x/` é convertido em caminho Windows; use `MSYS_NO_PATHCONV=1` para testar localmente.

## Histórico (1 linha por tarefa, mais recente no topo)

- 2027-01-01 — Juiz medido pela primeira vez com violão real (GuitarSet, baixado só para o teste e apagado): ouve um pouco mais ataques suaves (5,5 dB / 7 dB) e aceita a nota do acorde cuja série inteira está no lugar. Acordes de 0,15–0,3 s: 60 → 63 %; separados: 78 → 80 %.
- 2027-01-01 — Afinador: corrigidos dois erros que impediam afinar a 1ª corda (a conta dava a volta e mandava apertar uma corda aguda demais; no Auto, a corda frouxa era tomada pela vizinha) e o ponteiro que atrasava em tela lenta. Diagnóstico: gravação guiada com exemplo para ouvir e marcas para acompanhar (`src/ui/tuner/takes.ts`).
- 2027-01-01 — Fase 9 do plano: compassos mais difíceis no resumo com treino progressivo (`src/engine/training.ts`), telas Metrônomo, Acordes e Evolução e cópia de segurança (`src/ui/tools/`), tempo de prática por dia (`src/storage/history.ts`). Calibrar e Importar saíram dos atalhos do Início (estão em Ajustes e Músicas).
- 2027-01-01 — Fase 8 do plano: de 36 para 85 peças (18 → 63 min; 40 min de dedilhado): cantigas, clássicas de Carcassi, Carulli e Giuliani, versões dedilhadas, originais, batidas, riffs e blues; estantes Dedilhado, Cantigas e Clássicas; teste de que tudo cabe na mão (`tests/hands.test.ts`).
- 2027-01-01 — Fase 7 do plano: trilha de 11 etapas com guias curtos e desenhos (`src/ui/trail/`), 6 peças novas (mão direita, primeiras notas, 3 dedilhados, Amazing Grace), primeiros passos no Início.
- 2027-01-01 — Fase 6 do plano: corda de nylon por soma de harmônicos, notas que continuam soando (`fingerstyle.ts`), mão direita p i m a, volume do violão, letras grandes, tab redesenhada só quando muda, capas com símbolo, "O que você treina aqui"; testes lentos divididos (46 → 24 s).
- 2027-01-01 — Fase 5 do plano: Pular no Espera, mini-mapa protegido, velocidades de 10 em 10, nota de referência no Afinador, ajuda do microfone negado, aviso de versão nova, ordem de estudo, foco/Esc/leitor de tela, zoom liberado.
- 2027-01-01 — Fase 4 do plano (sem violão): acordes e notas batidos de novo são reconhecidos pela quebra de fase dos harmônicos (`repeat.ts`, `restrike.ts`), palma/batida/clique recusados; nota comum ao acorde anterior e Mi grave do Em não contam mais como "faltou"; Play-along escolhe a batida igual mais próxima; "Batida" de 31 para ~48 de 49 (sintético); falta conferir com gravações reais.
- 2027-01-01 — Fase 3 do plano: faixa de ritmo (setas, contagem, acento, P.M.), batidas em bloco, desenho do acorde de agora e do próximo, modo Ouvir (violão sintetizado, sem microfone, com loop), divisão do clique e pulso de 6/8, exercício "Batida"; corrigido o marcador do mini-mapa que parava ao trocar de modo.
- 2027-01-01 — Fases 1 e 2 do plano: recorde só com execução completa (menor velocidade), recontagem após pausa/pulo, microfone sem vazamento e com aviso de interrupção, notas ligadas/repetições/andamento/compasso na importação; kit único de peças, três layouts (celular, tablet, computador com menu lateral), prática refeita, voltar do sistema, teclado, reduzir movimento; 140 testes; 8 telas conferidas no navegador em 5 medidas.
- 2027-01-01 — Revisão completa do sistema (telas em celular e computador, ritmo, juiz, importação, recordes) e plano de melhoria em 7 fases (`docs/PLAN.md`); nenhum código mudado.
- 2026-12-06 — Menus refeitos (feedback: "cara de IA"): barra de abas, Início com herói desenhado e estantes, Músicas com busca/filtros/níveis, tela da música (modo, velocidade, Tocar), Ajustes em vidro; verificado no navegador em retrato e paisagem.
- 2026-11-24 — Estante "Tradicionais e clássicas" (8 músicas completas de domínio público); teste de execução agora cobre toda música; corrigidos 2 bugs do teste (contagem fixa em 4 tempos, notas mudas após 60 s); 113 testes.
- 2026-11-18 — Estante Metal (6 peças originais no estilo; Metallica é protegido — importar .gp) + 2 de rock; achado: Mi grave em semicolcheia curto demais para o juiz; 104 testes.
- 2026-11-18 — Estante Rock por nível (7 peças originais) + teste de "execução" sintética de cada peça; corrigido o rastreador de acordes que zerava no Play-along ao mudar os candidatos; 95 testes.
- 2026-11-18 — M4/M5/M6 sem violão: acordes no modo Espera, Play-along (Perfeito/Bom, metrônomo, contagem, loop A–B), calibração, Ajustes, progresso + "Continuar", importação (texto, GP/MusicXML sob demanda); 87 testes; verificado no navegador com som simulado.
- 2026-11-18 — Juiz do modo Espera refeito (relato: ruído virava nota, notas confundidas): análise espectral do som novo após cada ataque, harmônicos destacados, afinação estável; áudio de teste realista (Karplus–Strong, mic de celular, palmas, batidas, fala); 61 testes; verificado no navegador.
- 2026-11-18 — M3: sessão de prática no modo Espera (juiz pela nota-alvo, ataque de 11 ms, dedos, bolinha, mini-mapa, resumo); 46 testes; verificado no navegador com som simulado. Corrigido mic no `npm run dev` (worklet em public/).
- 2026-11-18 — Lógica de tocar repensada (referência de app de ensino): sessão de prática, pílulas por dedo, bolinha, precisão + combo (DESIGN §9).
- 2026-11-18 — Afinador refeito com cabeça do violão 3+3 e medidor de ponteiro (feedback: pouco intuitivo); verificado em retrato/paisagem.
- 2026-11-18 — M2: modelo Song, pipeline alphaTex→JSON, biblioteca, tab em canvas com transporte; verificado em retrato/paisagem.
- 2026-11-18 — Afinador redesenhado (feedback: passos demais, leitura difícil, layout, visual); verificado em 390×844 e 844×390 com som simulado.
- 2026-11-18 — M1: afinador + painel de debug + gravação WAV; verificado no navegador com som simulado (A2 +7 cents, E2 afinado, ~90 frames/s).
- 2026-11-17 — Remoto `origin` configurado, push da `main`, primeiro deploy no Pages verificado (versão 1f2780a).
- 2026-11-17 — M0: esqueleto Vite+TS+Preact+PWA, ícones, utilitários de nota com testes, workflow do GitHub Pages.

- 2026-11-17 — Esboço do projeto, decisões iniciais e estrutura de navegação (CLAUDE.md, docs/, comandos).
