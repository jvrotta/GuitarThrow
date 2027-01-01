# Plano de melhoria do GuitarThrow (revisão de 2027-01-01)

> Resultado da revisão completa do sistema. Estado: **Fases 1 a 9 implementadas** (falta conferir no iPhone, com o violão).
> Os achados da seção 2 são os da revisão, antes das correções.
> Cada fase é um marco: termina testada, publicável e útil sozinha. O `ROADMAP.md` aponta a fase atual.

## 1. Resumo

Três problemas explicam quase tudo o que incomoda hoje:

1. **Cada tela foi feita com suas próprias medidas.** No computador, Músicas e a tela da música são uma coluna de
   celular, enquanto Ajustes, Importar e Início esticam até a borda. No celular, a prática em retrato corta botões.
2. **O app ensina quais notas tocar, mas não o ritmo.** Não mostra o sentido da batida, não toca a música para o aluno
   ouvir, e o juiz não reconhece o mesmo acorde batido várias vezes. Por isso quase não há batida no conteúdo.
3. **Há erros escondidos que tiram a confiança no resultado**, como um recorde de 100 % tocando só a última nota.

Ordem proposta: corrigir a base (1), padronizar as telas (2), ritmo na tela (3), juiz de ritmo (4), conteúdo (5),
evolução do aluno (6), importação e sincronização (7).

## 2. O que a revisão encontrou

Como foi verificado: **T** = medido em teste, **N** = visto no navegador, **C** = lido no código.
Os testes de áudio usam som sintético; o comportamento no iPhone com violão real ainda precisa de confirmação.

### Interface

| Achado | Prova |
|---|---|
| Computador (1280×800): Músicas e tela da música em coluna de 560 px; Início, Ajustes, Importar e Afinador na largura toda (botão "Calibrar" com mais de 1200 px) | N |
| Prática em retrato (375×812): a precisão some do topo, a velocidade "100%" sai cortada e o mini-mapa fica com uns 80 px | N |
| Calibrar: botão de voltar e título ficam grudados no meio, fora do padrão das outras telas | N |
| Prática em paisagem: a dica "Acorde Am" cobre o nome do acorde e o número do compasso | N |
| 4 estilos de pílula, 2 de botão, 2 de botão de ícone, 6 raios de canto, 4 margens laterais, 3 tamanhos de título; `.stars` definido duas vezes com estilos diferentes | C |
| Botões menores que os 44 px recomendados para o dedo (40, 34 e 28 px) | C |
| Texto secundário com contraste 4,1 sobre o fundo e 3,6 sobre os cartões (o mínimo recomendado é 4,5), em letras de 10 a 12 px | T |
| Manifesto do app pede **paisagem** e usa a cor antiga `#111318`; os menus são feitos para retrato | C |
| Sem botão voltar do sistema, sem atalhos de teclado, sem foco visível, sem respeito a "reduzir movimento" | C |

### Ritmo

| Achado | Prova |
|---|---|
| Acorde repetido em **colcheias a 90 bpm: 2 a 6 de 32 batidas reconhecidas**. A 60 bpm, 15 a 30 de 32. Em semínimas, 9 a 16 de 16, conforme o acorde e o andamento | T |
| O detector de ataque ouve **as 32 batidas** a 60, 90 e 120 bpm, com erro de até 11 ms. A informação existe; o juiz de notas é que a descarta | T |
| Só 1 das 29 peças repete acordes como acompanhamento, e apenas em semínimas. Nenhuma tem batida com contratempo | T |
| O modelo da música não guarda sentido da batida, acento, abafado nem nota morta. O formato das músicas (alphaTex) já aceita os sentidos: `{sd}`/`{su}` e `{bd}`/`{bu}` | T |
| Na tela, quatro batidas seguidas do mesmo acorde parecem uma barra contínua: não dá para ler o ritmo | N |
| Não existe como **ouvir** a música antes de tocar | C |
| O metrônomo só clica em semínimas: sem subdivisão ("1 e 2 e") e com pulso errado em 6/8 | C |

### Confiabilidade

| Achado | Prova |
|---|---|
| **Recorde falso:** no modo Espera, pular para a última nota e acertá-la conta 100 % e 3 estrelas (1 nota julgada de 16) | T |
| O recorde guarda a velocidade do **fim**: tocar a 50 % e mudar para 100 % no último compasso conta como 100 % | C |
| **Microfone fica ligado** se o usuário sai do Afinador antes de ele terminar de abrir | N |
| Se o módulo de captura falha ao carregar, o microfone também não é desligado | C |
| **Notas ligadas** perdem a duração: uma nota de 8 tempos virou uma de 2 | T |
| Importação ignora repetições, mudanças de andamento e de compasso (repetição tocada uma vez; 3/4 a 60 bpm tratado como 4/4 a 100) | T |
| Importação usa sempre a primeira faixa de 6 cordas e só a primeira voz | C |
| A prática escreve "Mi Lá Ré Sol Si Mi" mesmo em música com outra afinação, e não avisa para reafinar | C |

### O que está bom (não mexer)

- Peso inicial: 38 KB compactados, e 226 KB para funcionar offline.
- Áudio: 0,31 ms por quadro neste computador, com 10,7 ms disponíveis. Não há motivo para reescrever o processamento;
  falta medir no iPhone.
- Arquitetura em módulos, conteúdo gerado e testado, 113 testes em cerca de 25 s.
- Linguagem visual aprovada (preto, vidro, laranja, capas tipográficas). O problema é a aplicação, não a direção.

## 3. Fases

### Fase 1 — Base confiável (feita em 2027-01-01)

- [x] Microfone: cancelar a abertura quando o usuário sai antes; desligar tudo se a abertura falhar; tratar interrupção
      (ligação, fone desconectado) com aviso e um toque para retomar.
- [x] Recordes: salvar só execução completa, do início ao fim; usar a **menor** velocidade usada. Trecho em loop ou
      parcial mostra o resultado, mas não vira recorde.
- [x] Depois de pausar ou pular no Play-along, recontar antes de voltar.
- [x] Notas ligadas com a duração somada. Importação com repetições desdobradas, andamento e compasso variáveis.
- [x] "Continuar" abre na velocidade usada da última vez (hoje volta sempre a 100 %).
- [x] Manifesto sem orientação fixa e com as cores atuais.

**Pronto quando:** existe um teste automático para cada erro acima, e os 113 testes atuais continuam passando.

### Fase 2 — Um só sistema visual, feito primeiro para o celular (feita em 2027-01-01)

**Regras únicas** (em `styles.css`, usadas por todas as telas):

| Item | Padrão |
|---|---|
| Margem lateral | 20 px no celular, 32 px no computador |
| Espaços | 4, 8, 12, 16, 24, 32 |
| Cantos | 12 (itens), 20 (cartões), pílula |
| Texto | 34 título da tela, 22 seção, 17 destaque, 15 corpo, 12 apoio (nada menor que 12) |
| Toque | mínimo de 44×44 px |
| Contraste | mínimo de 4,5 para todo texto |
| Cor | laranja só na ação principal e no item selecionado; verde e vermelho só para resultado |

**Peças únicas** (em `src/ui/kit/`): tela, cabeçalho, botão, botão de ícone, seletor de opções, cartão, linha de ajuste,
folha deslizante, aviso sobre a tela, estrelas. As versões antigas (`.chip`, `.mode-chip`, `.btn`, `.icon-btn`…) são apagadas.

**Três tamanhos, a mesma estrutura:**

| | Celular (até 699 px) | Tablet (700–1023 px) | Computador (1024 px ou mais) |
|---|---|---|---|
| Navegação | barra embaixo; celular deitado: trilho fino ao lado | barra embaixo | **menu fixo à esquerda** |
| Conteúdo | largura toda, com margem | coluna central | área central de até 1120 px, alinhada sempre no mesmo lugar |
| Listas | 1 coluna | 2 colunas | 2 ou 3 colunas |

**Tela por tela:**

| Tela | Celular | Computador |
|---|---|---|
| Início | como hoje, com medidas padronizadas | herói mais baixo ao lado dos atalhos; estantes em grade |
| Músicas | busca, filtros e lista | filtros e níveis numa linha; lista em 2 colunas |
| Tela da música | capa em cima, escolhas embaixo, "Tocar" sempre visível | capa à esquerda, escolhas à direita |
| Afinador | como hoje | mesmo desenho, centrado, com cabeçalho igual ao das outras |
| Ajustes, Importar, Calibrar | mesmo cabeçalho e mesmos cartões | coluna de 640 px, nunca a largura toda |
| Prática em retrato | topo com voltar, modo e precisão; velocidade, loop e cores dos dedos numa folha "Opções"; mini-mapa na largura toda | — |
| Prática em paisagem | dica fora da área dos acordes | altura máxima da tab, para as cordas não ficarem distantes |

- [x] Botão voltar do sistema e do navegador funcionando em todas as telas.
- [x] Computador: espaço pausa, setas pulam compasso, L marca o loop, M liga o metrônomo; foco visível.
- [x] "Reduzir movimento" desliga brilhos e animações.
- [x] Medir no iPhone o vidro e o desenho do braço; simplificar se a rolagem travar.

**Pronto quando:** as 8 telas foram conferidas em 375×812, 812×375, 768×1024 e 1280×800, sem nada cortado, sem rolagem
lateral e com a margem e o cabeçalho iguais.

### Fase 3 — Ver e ouvir o ritmo

- [x] **Modelo:** cada batida ganha sentido (baixo ou cima), acento, abafado (palm mute) e nota morta. Sem anotação, o app
      deduz: tempo = baixo, contratempo = cima. A importação aproveita o que o arquivo trouxer.
- [x] **Faixa de ritmo embaixo da tab:** setas ↓ ↑ no tempo exato, a contagem "1 e 2 e 3 e 4 e" e o acento maior. Fica
      separada das cordas de propósito: na tab o Mi grave está embaixo, então uma seta sobre as cordas confundiria o
      movimento real da mão.
- [x] **Batidas separadas:** acordes em sequência viram blocos com espaço entre si, com o nome do acorde grande. O desenho
      do acorde (dedos no braço) aparece na primeira vez e na troca.
- [x] **Botão Ouvir:** o app toca a música com som de violão sintetizado, na velocidade escolhida, com a tab rolando e as
      setas acesas. O microfone fica desligado. Serve também para um trecho em loop.
- [x] **Metrônomo com subdivisão** (tempo, colcheia, tercina) e pulso correto em 6/8.

**Pronto quando:** dá para aprender uma batida nova só olhando e ouvindo, sem conhecer a música antes.

### Fase 4 — Juiz de ritmo

O teste de viabilidade indica o caminho: a cada ataque, medir quanto os **harmônicos do acorde esperado subiram**.

| Colcheias | Batida no violão | Palma, batida na madeira e clique do metrônomo |
|---|---|---|
| 70 bpm | sobe 1,9 dB ou mais | cai 1,2 dB ou mais |
| 90 bpm | sobe 1,4 dB ou mais | cai 1,2 dB ou mais |
| 120 bpm | de −0,9 dB para cima (margem quase nula) | cai 1,2 dB ou mais |

Ao implementar, com batidas realistas (força variável, ↑ mais fraca e só nas 4 cordas agudas), a subida em dB **não separou**
batida de ruído: uma batida fraca chega a baixar o nível. O que separa é a **fase**: a corda que só continua soando segue
uma fase previsível, e a corda tocada de novo recomeça em outra. Ver DESIGN §7.

- [x] O acorde é conferido por completo na **troca**; as repetições são julgadas pelo ataque mais a quebra de fase dos harmônicos.
- [x] Notas graves repetidas usam a mesma regra (resolve o "chug" na corda solta, até semicolcheias a 80 bpm).
- [x] Meta: 95 % ou mais das batidas em colcheias até 90 bpm, e nenhuma palma, batida no corpo ou clique aceito nos testes
      (sintéticos, dois modelos de corda). Acima disso, só com gravações reais.
- [x] **O sentido da batida é mostrado, não julgado.** No teste, o som da batida para baixo e para cima se sobrepõe; dar
      nota para isso seria chute. O app diz isso com clareza.
- [ ] Opcional, adiado pelo usuário em 2027-01-01 (não bloqueia a fase): gravações de 5 s no iPhone (acorde em colcheias, power chord abafado, Lá grave repetido).

**Risco:** o violão real pode se comportar diferente do sintético. Plano B: nas repetições julgar só o tempo do ataque,
com o metrônomo em fones ou só visual.

> **Fases 5 a 9: plano completo aprovado pelo usuário em 2027-01-01** (substitui as antigas 5 a 7). Centro: dedilhado no
> violão de nylon, com melodias, músicas completas e riffs para variar. Nada fica trancado; a ordem é só sugerida.

### Fase 5 — Ajustes rápidos (feita em 2027-01-01)

- [x] Espera travado (3 erros ou 8 s na mesma nota): aviso "confira a afinação" e botão **Pular** (conta como erro).
- [x] Mini-mapa protegido: um toque só marca o compasso; pula no segundo toque ou arrastando.
- [x] Microfone negado: a mensagem diz o caminho nos Ajustes do iPhone.
- [x] Velocidades de 50 a 100 % de 10 em 10.
- [x] Afinador: ouvir a nota certa da corda (o microfone não é lido enquanto ela soa).
- [x] Pedido de armazenamento permanente quando há o que perder; aviso "Nova versão · toque para atualizar".
- [x] Músicas na ordem de estudo (`content/order.json`), não alfabética.
- [x] Foco e Esc nas folhas e avisos, tab descrita em palavras, zoom liberado.
- [ ] Ajuste de atraso do fone Bluetooth: só se o usuário usar um.

### Fase 6 — Som de nylon e tela de prática (feita em 2027-01-01)

- [x] Som novo de corda de nylon; notas do acorde continuam soando; volume do violão separado do clique; pequena variação
      a cada toque; batida para cima só nas cordas agudas.
- [x] Dedos da mão direita (p, i, m, a) na tab.
- [x] Linha do "agora" mais à esquerda em pé; faixa de ritmo maior nas peças de batida; opção "letras grandes".
- [x] Capas com o símbolo do que a peça treina; capa baixa e "o que você treina aqui" na tela da música.
- [x] Cor do dedo 3 longe do laranja; menos brilho; tab só redesenhada quando algo muda.

### Fase 7 — Trilha até a primeira música dedilhada

- [x] Etapas 0 a 8 com guias curtos (3 a 5 frases e um desenho) e peças novas; primeiro uso em 3 passos.

### Fase 8 — Acervo completo

- [x] Etapas 9 (riff) e 10 (batida); de 14 para mais de 40 minutos, metade dedilhado; clássicas fáceis, cantigas, acordes
      que faltam, blues; acompanhamento das tradicionais. Só originais ou domínio público, com a origem conferida.

### Fase 9 — Evolução e ferramentas

- [x] Resumo com os compassos mais difíceis e botão de repetir; treino progressivo; histórico e minutos; tela de acordes;
      metrônomo avulso; cópia de segurança em arquivo.

Para depois: outras afinações, escolha de faixa na importação. Descartado: sincronização automática (o arquivo resolve).

## 4. Regras para todas as fases

- Uma fase por vez; cada uma com commit próprio e documentação atualizada.
- Todo erro corrigido ganha um teste que falhava antes.
- Nenhuma dependência nova prevista: som sintetizado, setas e menu lateral são feitos aqui.
- Arquivos de até ~200 linhas.
- O que depende do iPhone ou do violão real entra no roteiro de teste do `ROADMAP.md`, sem ser dado como pronto.

## 5. Decisões que dependem do usuário

| Decisão | Recomendação |
|---|---|
| Começar pelas Fases 1 e 2 juntas? | Sim: as duas mexem nas mesmas telas, e o resto se apoia nelas |
| Sincronização: GitHub privado ou Dropbox? | GitHub privado; só é necessária na Fase 7 |
| Gravações do violão no iPhone | Adiadas pelo usuário; a Fase 4 fica fechada sem elas |
