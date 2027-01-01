# Conteúdo — músicas e exercícios

## Regras de direitos autorais

- Entram no repositório apenas: exercícios originais, músicas de **domínio público**
  (folclore, cantigas tradicionais, obras de compositores falecidos há mais de 70 anos)
  e arranjos originais delas.
- Música protegida nunca é transcrita para cá. O usuário a importa a partir dos próprios
  arquivos (Guitar Pro / MusicXML / tab em texto, M6), e ela fica só no aparelho.
- Todo arquivo declara a origem no cabeçalho `// @source`.

## Fluxo

`content/songs/<id>.tex` (alphaTex, escrito à mão) → `npm run content` (também roda no `dev`, `build` e `test`)
→ `content/build/<id>.json` (modelo `Song`) + `content/catalog.json` (índice). Os gerados são versionados.
Para saber o que já existe, leia o **catálogo**, não os `.tex`. O id é o nome do arquivo.
Toda música entra também em `content/order.json`, na posição em que deve ser estudada (o build falha se faltar).

## Formato do arquivo (alphaTab 1.9)

```
// @kind exercise            ← exercise | chords | song (obrigatório)
// @genre rock               ← opcional: estante de estilo na biblioteca, dividida por nível
// @level 1                  ← 1 a 5 (obrigatório)
// @source Exercício original ← origem/direitos (obrigatório)
// @skill strings             ← símbolo da capa: strings, melody, fingerpicking, chords, strum, riff, scale ou solo (obrigatório)
// @trains Achar cada corda.  ← "O que você treina aqui", uma frase (obrigatório)
// @fingerpicked yes         ← opcional: dedilhado; as notas soam até o acorde mudar e p i m a são preenchidos
// Qualquer outro comentário // é ignorado.
\title "Cordas soltas"
\tempo 70
\ts 4 4
:4 0.6 0.5 0.4 0.3 | 0.2 0.1 0.1 0.2 | 0.6.1
```

- Nota: `traste.corda` — corda **1 = Mi agudo**, 6 = Mi grave (igual à tab). Ex.: `3.5` = Dó3.
- Duração: `.4` semínima, `.8` colcheia, `.2` mínima, `.1` semibreve; `:4` define o padrão para as próximas.
  A duração de uma nota também vale para as seguintes até mudar.
- Pontuada: `0.1.4{d}`. Pausa: `r.4`. Acorde: `(0.1 1.2 0.3).4`. Barra de compasso: `|`.
- Dedo (opcional): `3.5{lf 2}` — no alphaTex `lf 1` é o polegar, então **`lf 2` = indicador**, 3 = médio, 4 = anelar, 5 = mínimo.
  Sem anotação o build deduz (corda solta = 0; por compasso, a posição que cabe os trastes em 4 casas).
- Sintaxe 1.9: **não** usar o separador `.` antigo depois dos metadados, nem `\staff {tabs}`.
- Erros do script apontam `arquivo: linha:coluna` (linhas contadas sem os comentários).

- Mão direita (só nas dedilhadas): preenchida sozinha (p nas cordas 6, 5 e 4; i na 3; m na 2; a na 1). Para mudar: `0.1{rf 2}`
  (`rf 1` = polegar, 2 = indicador, 3 = médio, 4 = anelar).

- Nome de acorde (opcional): efeito de batida **depois da duração**: `(0.6 2.5).4{ch "E5"}`, `0.5.8{ch "Am"}`.

- **Ritmo** (opcional; aparece na faixa embaixo da tab e no Ouvir). Depois da duração: `{sd}` batida para baixo, `{su}` para cima
  (`{bd}`/`{bu}` também servem). Junto com a cifra: `(0.6 2.5).8{sd ch "E5"}`. Sem anotação o app deduz: no tempo ↓, entre os
  tempos ↑ — só anote quando for diferente ou para deixar a batida explícita.
  Na nota: `0.6{ac}` acento, `0.6{pm}` abafado (palm mute), `x.5` corda morta (aparece e soa, mas não é julgada).

## O que o juiz consegue avaliar (escrever para ele)

- Cada nota precisa de **ataque próprio** (palhetada): sem hammer-on, pull-off, slide nem bend.
- O **mesmo acorde batido várias vezes** e a mesma nota repetida funcionam em colcheias até ~120 bpm e em semicolcheias
  até ~80 bpm (≥ ~190 ms entre ataques). Mais rápido que isso, o juiz perde boa parte (ver ROADMAP).
- Notas graves (cordas Mi e Lá) **diferentes** em sequência precisam de **≥ ~270 ms** (colcheia até ~110 bpm).
- Toda música (`@kind song`) passa por `tests/playable-songs.test.ts`: uma execução sintética no tempo precisa ter
  ≥ 95 % das notas reconhecidas no Play-along. Uma estante nova entra na lista de faixas de nível do mesmo teste.

## Biblioteca atual

Ver `content/catalog.json`. Níveis: 1 = primeiras aulas (cordas soltas, 4 dedos), 2 = primeira posição com melodia
ou power chords móveis, 3 = riffs com troca de posição / pentatônica, 4–5 = pestana, arpejos, solo pelo braço.
Na biblioteca, uma estante de estilo (`@genre`) agrupa: Iniciante = 1–2, Médio = 3, Avançado = 4–5.
**Rock** e **Metal**: só composições originais no estilo (riffs, power chords, galope, trítono, pentatônica, menor
harmônica); músicas de bandas (Metallica etc.) são protegidas — o usuário importa o próprio arquivo .gp.
**Tradicionais e clássicas** (`@genre tradicional`): melodias de domínio público **completas** (toda a canção,
estrofe e refrão; as repetições do original não são escritas), com a cifra acima da tab, em primeira posição sempre
que possível (oitava abaixo do canto, se preciso). Parabéns: só a melodia (a letra em português ainda é protegida).

## Origem das peças (conferida em 2027-01-01)

- Só obra original ou em domínio público. Cada arquivo diz a origem em `@source`, que aparece no app.
- Carcassi (método op. 59): notas da edição **CC0** do Mutopia Project. Carulli (op. 241 nº 1 e 4) e Giuliani (op. 50 nº 1):
  edições **CC BY 4.0** do Mutopia Project. O crédito em `@source` é obrigatório: não remover.
- Cantigas, Scarborough Fair, Amazing Grace, House of the Rising Sun: melodias tradicionais; os arranjos são deste projeto.
- Estantes por `@genre`: `brasil`, `classico`, `tradicional`, `rock`, `metal`; a estante Dedilhado junta tudo que tem `@skill fingerpicking`.
