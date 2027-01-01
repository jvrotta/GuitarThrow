import type { SongProgress } from '../../storage';
import { bestStars } from '../menu/shelves';

export type ArtName = 'hold' | 'tune' | 'tab' | 'right' | 'left' | 'count' | 'chord' | 'picking' | 'swap' | 'voices' | 'riff' | 'strum';

export interface GuideCard {
  title: string;
  text: string;
  art: ArtName;
}

export interface Stage {
  /** Kept in the progress of the device: never change it. */
  key: string;
  title: string;
  /** What the player can do at the end. */
  goal: string;
  cards: GuideCard[];
  /** Catalog ids, in order. Empty = a stage of reading only. */
  songs: string[];
}

/** The path from holding the guitar to the first complete pieces. A suggestion: nothing is locked. */
export const STAGES: Stage[] = [
  {
    key: 'start',
    title: 'Segurar e afinar',
    goal: 'O violão firme no colo e as seis cordas afinadas.',
    cards: [
      { title: 'Como segurar', art: 'hold', text: 'Sente na ponta da cadeira, com as costas retas. Apoie a curva do violão na coxa e deixe o braço dele um pouco mais alto que o corpo. O antebraço direito descansa em cima da caixa. A mão esquerda não segura o peso: se você a soltar, o violão fica no lugar.' },
      { title: 'Como afinar', art: 'tune', text: 'Abra o Afinador e toque uma corda solta por vez. Gire a tarraxa devagar até a agulha parar no centro verde. Cordas de nylon cedem com o tempo, então confira a afinação toda vez que for tocar. Na dúvida, toque em "Ouvir" para saber como a corda deve soar.' },
    ],
    songs: [],
  },
  {
    key: 'tab',
    title: 'Ler a tab',
    goal: 'Saber qual corda e qual casa tocar só de olhar a tela.',
    cards: [
      { title: 'Seis linhas, seis cordas', art: 'tab', text: 'A linha de baixo é a corda mais grossa, a 6ª. A de cima é a mais fina, a 1ª. O número diz a casa que você aperta, e 0 é corda solta. As notas andam para a esquerda: toque quando elas chegarem à linha laranja.' },
    ],
    songs: ['cordas-soltas'],
  },
  {
    key: 'right-hand',
    title: 'A mão direita',
    goal: 'Um dedo para cada corda, sem olhar.',
    cards: [
      { title: 'p, i, m, a', art: 'right', text: 'O polegar (p) cuida das três cordas graves. O indicador (i) fica na 3ª corda, o médio (m) na 2ª e o anelar (a) na 1ª. O polegar desce; os outros dedos puxam para dentro da mão. Toque sobre a boca do violão, com o pulso solto.' },
      { title: 'Um som por vez', art: 'picking', text: 'Comece devagar: o som limpo vem antes da velocidade. Deixe cada corda soar enquanto toca a próxima. Se a mão ficar dura, pare, sacuda os dedos e volte mais lento. As letras embaixo da tab dizem o dedo de cada nota.' },
    ],
    songs: ['mao-direita-pima'],
  },
  {
    key: 'first-notes',
    title: 'Primeiras notas',
    goal: 'Apertar as casas 1, 2 e 3 com som limpo.',
    cards: [
      { title: 'Um dedo por casa', art: 'left', text: 'Aperte com a ponta do dedo, bem perto do ferrinho, sem encostar nele. O polegar fica atrás do braço, no meio. Casa 1 é do indicador, casa 2 do médio e casa 3 do anelar. Se a nota zumbir, chegue mais perto do ferrinho em vez de apertar mais.' },
    ],
    songs: ['primeiras-notas', 'cromatico-1234'],
  },
  {
    key: 'melody',
    title: 'Primeira melodia',
    goal: 'Tocar uma música conhecida do começo ao fim.',
    cards: [
      { title: 'Conte em voz alta', art: 'count', text: 'Os números embaixo da tab são a contagem: 1, 2, 3, 4. O "e" fica no meio de dois tempos. Toque primeiro em Ouvir e conte junto. Depois passe para o Espera, que só anda quando você acerta, e deixe o Play-along para o fim.' },
    ],
    songs: ['brilha-brilha-estrelinha', 'marcha-soldado', 'cai-cai-balao', 'ode-a-alegria', 'when-the-saints', 'parabens-pra-voce', 'jingle-bells'],
  },
  {
    key: 'chords',
    title: 'Montar acordes',
    goal: 'Mi menor e Lá menor sem nenhuma corda muda.',
    cards: [
      { title: 'Como ler o desenho', art: 'chord', text: 'As linhas em pé são as cordas, com a 6ª à esquerda. Cada bolinha é um dedo na casa certa. Um círculo em cima é corda solta, e um × é corda que não toca. Monte o acorde, toque uma corda por vez e acerte o dedo que estiver abafando a vizinha.' },
    ],
    songs: ['acordes-em-am'],
  },
  {
    key: 'picking',
    title: 'Primeiro dedilhado',
    goal: 'Um acorde inteiro soando, corda por corda.',
    cards: [
      { title: 'Monte e não solte', art: 'picking', text: 'Monte o Mi menor e deixe a mão esquerda parada. A direita toca baixo, 3ª, 2ª e 1ª, e volta. As notas devem se misturar como num piano com pedal. Pense no grupo inteiro como um só movimento, não em oito notas.' },
    ],
    songs: ['dedilhado-mi-menor'],
  },
  {
    key: 'swaps',
    title: 'Trocar sem parar',
    goal: 'Mudar de acorde no meio do dedilhado, no tempo.',
    cards: [
      { title: 'O baixo dá tempo', art: 'swap', text: 'Quando o acorde novo começa numa corda solta, o polegar toca enquanto os outros dedos se movem. Mexa primeiro os dedos que mudam e deixe parados os que servem para os dois acordes. Use Repetir A–B nos dois compassos da troca, a 50%. Só suba a velocidade quando a troca sair três vezes seguidas.' },
    ],
    songs: ['trocas-dedilhadas-em-am', 'trocas-dedilhadas-am-c'],
  },
  {
    key: 'first-song',
    title: 'Primeira música dedilhada',
    goal: 'Melodia, acorde e baixo ao mesmo tempo, num violão só.',
    cards: [
      { title: 'Três vozes em uma mão', art: 'voices', text: 'A melodia fica nas cordas agudas e o polegar faz o baixo no tempo 1. As notas do meio são o acompanhamento: toque essas mais fracas. Ouça a música inteira antes de tentar. Estude de quatro em quatro compassos e depois junte.' },
    ],
    songs: ['amazing-grace'],
  },
  {
    key: 'more-picking',
    title: 'Mais músicas dedilhadas',
    goal: 'Quatro peças inteiras no repertório.',
    cards: [
      { title: 'Como estudar uma peça', art: 'voices', text: 'Toque Ouvir e acompanhe com os olhos. Depois marque quatro compassos com Repetir A–B e toque no Espera a 60%. Junte os trechos só quando cada um sair sem parar. Cinco minutos por dia rendem mais do que uma hora no domingo.' },
    ],
    songs: ['ciranda-cirandinha', 'brilha-dedilhada', 'chuva-fina', 'carulli-valsa-1'],
  },
  {
    key: 'riff',
    title: 'Primeiro riff',
    goal: 'Repetir uma frase de rock sempre no tempo.',
    cards: [
      { title: 'Curto e igual', art: 'riff', text: 'Um riff é uma frase curta que se repete. O segredo é sair igual todas as vezes, com o mesmo peso e no mesmo tempo. No nylon, toque com o polegar ou com a unha do indicador. Onde a tab diz P.M., encoste o lado da mão direita nas cordas para abafar.' },
    ],
    songs: ['riff-na-janela', 'rock-primeiro-riff', 'rock-power-chords-mi-la-re', 'blues-doze-compassos'],
  },
  {
    key: 'strum',
    title: 'A batida',
    goal: 'Acompanhar uma canção sem parar a mão.',
    cards: [
      { title: 'A mão não para', art: 'strum', text: 'A mão desce nos tempos e sobe entre eles, como um pêndulo, mesmo quando não toca nas cordas. Para baixo, passe por todas as cordas do acorde. Para cima, pegue só as mais finas. Mexa o pulso, não o braço todo.' },
    ],
    songs: ['batida-seminimas', 'acordes-sol-do-re', 'batida-baixo-cima', 'batida-popular', 'acordes-ritmo-am-c-g-d'],
  },
];

export interface StageState {
  stage: Stage;
  /** Pieces with at least one star. */
  done: number;
  complete: boolean;
}

/** Where the player is: a stage is complete when every piece has a star (or, with no pieces, when it was read). */
export function trailState(progress: Record<string, SongProgress>, read: readonly string[]): { stages: StageState[]; current: number } {
  const stages = STAGES.map((stage) => {
    const done = stage.songs.filter((id) => (bestStars(progress[id]) ?? 0) > 0).length;
    return { stage, done, complete: stage.songs.length ? done === stage.songs.length : read.includes(stage.key) };
  });
  // Someone who skipped ahead goes on from the furthest stage started, not from the beginning.
  const furthest = stages.reduce((a, s, i) => (s.done > 0 ? i : a), 0);
  const next = stages.findIndex((s, i) => i >= furthest && !s.complete);
  return { stages, current: next < 0 ? stages.length - 1 : next };
}
