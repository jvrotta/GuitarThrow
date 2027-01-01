# GuitarThrow — ponto de entrada

**Leia só este arquivo primeiro.** Não varra o repositório nem releia conversas antigas.
Use o mapa abaixo para abrir apenas o que a tarefa exige.

PWA para iPhone que mostra a tab rolando, escuta o violão pelo microfone e guia a prática
em dois modos: **Espera** (só avança ao acertar) e **Play-along** (no andamento).

## Estado atual

Marco atual: **Fases 1 a 9 do `docs/PLAN.md` prontas em código (plano completo); aguardando o teste completo no iPhone**. Gravações do violão: adiadas pelo usuário, não bloqueiam nada. No ar: https://jvrotta.github.io/GuitarThrow/

## Mapa — "preciso de X → abro Y"

| Preciso de… | Abra |
|---|---|
| O que fazer agora, pendências, bugs conhecidos, histórico curto | `docs/ROADMAP.md` |
| Plano de melhoria em fases, achados da revisão com provas | `docs/PLAN.md` |
| Arquitetura, riscos técnicos, decisões e o porquê delas | `docs/DESIGN.md` |
| Formato das músicas e regras de conteúdo | `docs/CONTENT.md` |
| Lista de músicas existentes (sem abrir cada uma) | `content/catalog.json` (gerado) |
| Ordem de estudo (ordem da lista em Músicas) | `content/order.json` |
| Fonte de uma música / JSON gerado | `content/songs/<id>.tex` / `content/build/<id>.json` |
| Microfone, pitch, ataque, juiz (notas e acordes, espectral) | `src/audio/index.ts` (juiz: `judge.ts`, `options.ts`, `harmonic.ts`, `chord.ts`; batida repetida: `restrike.ts`, `repeat.ts`; worklet: `public/capture.worklet.js`) |
| Modelo da música, nota↔MIDI↔corda/traste, importadores (texto, GP/MusicXML) | `src/music/index.ts` (`texttab.ts`, `import.ts`, `alphatab.ts`, `repeats.ts`, `tempo.ts`) |
| Ritmo: sentido da batida, contagem, pulso do compasso, desenhos de acorde | `src/music/rhythm.ts`; na tela: `src/ui/tab/lane.ts`, `src/ui/practice/ChordPanel.tsx` |
| Trilha: etapas e textos dos guias, desenhos, telas | `src/ui/trail/` (`stages.ts` = conteúdo; `Art.tsx`; `Trail.tsx`, `StagePage.tsx`) |
| Metrônomo, Acordes, Evolução, cópia de segurança (telas) | `src/ui/tools/`; acordes: `src/music/chordbook.ts` |
| Compassos difíceis e treino progressivo | `src/engine/training.ts`, `src/ui/practice/useTraining.ts` |
| Mão direita (p i m a) e quanto cada nota soa | `src/music/fingerstyle.ts` |
| Ouvir (o app toca): sessão, som de violão, agendamento, saída sem microfone | `src/engine/listen.ts`, `src/audio/guitar.ts` + `pluck.ts` + `output.ts`, `src/ui/practice/playback.ts`, `src/ui/useSound.ts` |
| Relógio, sessão de prática (Espera/Play-along), pontuação, loop | `src/engine/index.ts` (`session.ts`, `practice.ts`, `playalong.ts`) |
| Telas e componentes | `src/ui/index.ts` |
| **Peças de interface** (tela, cabeçalho, botões, opções, cartões, folha, aviso, ícones): toda tela usa só estas | `src/ui/kit/index.ts` (estilos `kit.css`; medidas e cores em `src/ui/styles.css`) |
| Navegação: barra/trilho/menu lateral; pilha de telas e botão voltar | `src/ui/menu/Nav.tsx` + `nav.css`; `src/ui/useNav.ts`, `src/ui/App.tsx` |
| Início, Músicas e tela da música: capas, herói desenhado, estantes/níveis | `src/ui/Home.tsx`, `Library.tsx`, `SongPage.tsx`; `src/ui/menu/` (`Cover.tsx`, `Symbol.tsx` = símbolo do que a peça treina, `HeroArt.tsx`, `shelves.ts`; estilos `covers.css`, `screens.css`) |
| Telas Ajustes, Calibrar, Importar | `src/ui/SettingsPage.tsx`, `src/ui/Calibrate.tsx`, `src/ui/Import.tsx` (estilos: `src/ui/forms.css`) |
| Desenho da tab (canvas, geometria, cores, bolinha) | `src/ui/tab/geometry.ts`, `score.ts`, `draw.ts`, `lane.ts`, `overlay.ts`, `TabCanvas.tsx` |
| Tela de prática (topo, controles + Opções, mini-mapa, resumo; microfone→juiz, relógio+metrônomo, teclado) | `src/ui/practice/` (`Practice.tsx`, `Hud.tsx`, `Controls.tsx`, `useJudge.ts`, `useFeedback.ts`, `useClock.ts`, `useTransport.ts`, `useKeys.ts`) |
| Persistência (IndexedDB: ajustes, progresso, importadas, dias, cópia em arquivo) | `src/storage/index.ts` (`history.ts`, `backup.ts`) |
| Entrada do app e ordem dos estilos | `src/main.tsx` |
| Afinador: cabeça do violão (SVG) e medidor | `src/ui/tuner/Headstock.tsx`, `src/ui/tuner/Gauge.tsx`; gravação guiada: `takes.ts`, `GuidedTakes.tsx` |
| Scripts: conteúdo (alphaTex → JSON + catálogo), ícones | `scripts/build-content.mjs`, `scripts/gen-icons.mjs` |
| Testes (Vitest), gerador de áudio realista e áudios de teste (WAV) | `tests/`, `tests/synth.ts`, `tests/fixtures/` |
| Testes de batida repetida e ruídos (dois modelos de corda) | `tests/restrikes.ts`, `tests/repeat*.test.ts` (um arquivo por modelo e andamento: rodam em paralelo) |
| "Tocar" uma música com áudio sintético e julgar (checa se as peças são reconhecíveis) | `tests/perform.ts`, `tests/playable.ts`, `tests/playable-songs*.test.ts` |
| Config: Vite + PWA (manifest), TypeScript | `vite.config.ts`, `tsconfig.json` |
| Deploy (GitHub Pages via Actions) | `.github/workflows/deploy.yml` |
| Ícones gerados | `public/icons/` (via `npm run icons`) |
| Servidores para o painel de preview | `.claude/launch.json` (`dev`, `preview`) |

O comentário de cada `index.ts` diz o que existe e em que marco entra o resto.

## Como ler o código sem gastar tokens

- Cada pasta de `src/` expõe sua API pública **só** pelo `index.ts`, que começa com um comentário
  de 3–5 linhas dizendo o que o módulo faz. Para usar um módulo, leia o `index.ts`, não os internos.
- Não importe arquivos internos de outra pasta; só o `index.ts` dela.
- Arquivos com até ~200 linhas; passou disso, dividir.

## Convenções

- Código, nomes e commits em inglês; interface do app e documentação em pt-BR.
- TypeScript estrito. Sem dependência nova sem registrar o motivo em `docs/DESIGN.md`.
- Música protegida por direitos autorais nunca é transcrita para o repositório (ver `docs/CONTENT.md`).

## Comandos

Slash (em `.claude/commands/`):
- `/proximo` — executa o próximo item do ROADMAP.
- `/fechar` — atualiza ROADMAP/mapa, roda checagens e propõe o commit.
- `/musica <nome>` — cria uma música/exercício no formato oficial.
- `/bug <descrição>` — registra ou investiga um problema.

Terminal: `npm run dev` · `npm run build` · `npm test` · `npm run content` (regenera músicas; dev/build/test já rodam)

## Regra de manutenção (obrigatória ao fim de toda tarefa)

1. `docs/ROADMAP.md`: marcar o que foi feito, escrever o próximo passo, adicionar 1 linha ao histórico.
2. Criou, moveu ou removeu pasta/arquivo-chave → atualizar o **Mapa** acima.
3. Mudou uma decisão → registrar em `docs/DESIGN.md` §7.
4. Atualizar a linha "Marco atual" deste arquivo.
