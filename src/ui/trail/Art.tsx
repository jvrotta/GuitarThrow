import type { ArtName } from './stages';

const Note = ({ x, y, t, c = 'var(--finger-0)' }: { x: number; y: number; t: string; c?: string }) => (
  <g>
    <circle cx={x} cy={y} r="10" fill={c} />
    <text x={x} y={y + 0.5} class="a-on">{t}</text>
  </g>
);
/** `n` tab lines from y=20, 16 apart. */
const Lines = ({ n = 6, x = 40 }: { n?: number; x?: number }) => (
  <>{Array.from({ length: n }, (_, i) => <path key={i} d={`M${x} ${20 + i * 16}H300`} class="a-line" stroke-width={0.8 + i * 0.35} />)}</>
);
const y = (string: number) => 20 + (string - 1) * 16;
const Text = ({ x, y: at, children, end }: { x: number; y: number; children: string; end?: boolean }) => <text x={x} y={at} class={`a-text ${end ? 'end' : ''}`}>{children}</text>;

const Chord = ({ x, name, dots, open }: { x: number; name: string; dots: [number, number, number][]; open: string }) => (
  <g transform={`translate(${x} 0)`}>
    <text x="40" y="12" class="a-strong mid">{name}</text>
    {[...open].map((o, i) => <text key={i} x={i * 16} y="26" class="a-small mid">{o === 'o' ? '○' : o === 'x' ? '×' : ''}</text>)}
    <path d="M0 34h80" class="a-nut" />
    {[1, 2, 3].map((f) => <path key={f} d={`M0 ${34 + f * 23}h80`} class="a-line" />)}
    {[0, 1, 2, 3, 4, 5].map((s) => <path key={s} d={`M${s * 16} 34v69`} class="a-line" />)}
    {dots.map(([s, f, d]) => <Note key={s} x={(6 - s) * 16} y={34 + f * 23 - 11.5} t={String(d)} c={`var(--finger-${d})`} />)}
  </g>
);

const ART: Record<ArtName, preact.JSX.Element> = {
  hold: (
    <>
      <path d="M44 106h132" class="a-line" stroke-width="4" />
      <Text x={186} y={110}>coxa</Text>
      <g transform="rotate(-13 110 66)">
        <path d="M128 60h116v12H128z" fill="#3a2416" />
        <path d="M244 56h26v20h-26z" fill="#5a3a22" />
        <path d="M76 32c16 0 22 7 32 7s14-4 24-4c14 0 24 14 24 31s-10 31-24 31c-10 0-14-4-24-4s-16 7-32 7c-20 0-32-15-32-34s12-34 32-34z" fill="#a66a3a" stroke="#d9a066" stroke-width="2" />
        <circle cx="122" cy="66" r="11" fill="#1b1310" />
        <path d="M72 54v24" stroke="#3a2416" stroke-width="5" />
        <path d="M72 62h172M72 66h172M72 70h172" stroke="#e4e4e7" stroke-opacity="0.6" stroke-width="0.8" />
      </g>
      <path d="M288 74V44m-8 9 8-9 8 9" class="a-accent" />
      <Text x={304} y={92} end>braço mais alto</Text>
    </>
  ),
  tune: (
    <>
      <path d="M80 88a80 80 0 0 1 160 0" class="a-line" stroke-width="2" />
      <path d="M150 6h20v18h-20z" fill="#3dd68c33" stroke="var(--ok)" />
      <path d="M160 88V20" class="a-ok" />
      <circle cx="160" cy="88" r="5" fill="var(--ok)" />
      <Text x={20} y={110}>grave: aperte</Text>
      <Text x={300} y={110} end>aguda: afrouxe</Text>
    </>
  ),
  tab: (
    <>
      <Lines x={64} />
      <Text x={6} y={24}>1ª fina</Text>
      <Text x={6} y={104}>6ª grossa</Text>
      <path d="M116 10v100" class="a-accent" />
      <Note x={116} y={y(6)} t="0" />
      <Note x={176} y={y(5)} t="3" c="var(--finger-3)" />
      <Note x={236} y={y(2)} t="1" c="var(--finger-1)" />
      <path d="M288 62h-28m8-7-8 7 8 7" class="a-accent" />
    </>
  ),
  right: (
    <>
      <Lines x={40} />
      <Text x={10} y={24}>1ª</Text>
      <Text x={10} y={104}>6ª</Text>
      <path d="M92 60h10v48H92" class="a-accent" />
      <text x="76" y="88" class="a-big">p</text>
      <text x="150" y="56" class="a-big">i</text>
      <text x="200" y="40" class="a-big">m</text>
      <text x="250" y="24" class="a-big">a</text>
    </>
  ),
  left: (
    <>
      <path d="M30 22v84" class="a-nut" />
      {[1, 2, 3, 4].map((f) => <path key={f} d={`M${30 + f * 64} 22v84`} class="a-line" stroke-width="2" />)}
      {[0, 1, 2, 3, 4, 5].map((i) => <path key={i} d={`M30 ${24 + i * 16}h262`} class="a-line" />)}
      {[1, 2, 3].map((f) => <Note key={f} x={30 + f * 64 - 14} y={40} t={String(f)} c={`var(--finger-${f})`} />)}
      {[1, 2, 3].map((f) => <text key={f} x={30 + f * 64 - 32} y="14" class="a-small mid">{`casa ${f}`}</text>)}
    </>
  ),
  count: (
    <>
      {[0, 1, 2, 3].map((i) => (
        <g key={i}>
          <Note x={56 + i * 60} y={40} t={['0', '0', '3', '3'][i]!} c={i < 2 ? 'var(--finger-0)' : 'var(--finger-3)'} />
          <text x={56 + i * 60} y="88" class="a-big">{String(i + 1)}</text>
          <text x={86 + i * 60} y="88" class="a-small mid">e</text>
        </g>
      ))}
      <path d="M30 40h260" class="a-line" />
    </>
  ),
  chord: (
    <>
      <Chord x={40} name="Em" open="o  ooo" dots={[[5, 2, 2], [4, 2, 3]]} />
      <Text x={150} y={30}>○ corda solta</Text>
      <Text x={150} y={52}>× não toca</Text>
      <Text x={150} y={74}>2 dedo médio</Text>
      <Text x={150} y={96}>3 dedo anelar</Text>
    </>
  ),
  picking: (
    <>
      <Lines />
      {([[6, 'p'], [3, 'i'], [2, 'm'], [1, 'a'], [2, 'm'], [3, 'i']] as const).map(([s, t], i) => <Note key={i} x={70 + i * 40} y={y(s)} t={t} c="var(--accent)" />)}
    </>
  ),
  swap: (
    <>
      <Chord x={30} name="Am" open="xo   o" dots={[[4, 2, 2], [3, 2, 3], [2, 1, 1]]} />
      <path d="M136 66h40m-10-8 10 8-10 8" class="a-accent" />
      <Chord x={202} name="C" open="x  o o" dots={[[5, 3, 3], [4, 2, 2], [2, 1, 1]]} />
    </>
  ),
  voices: (
    <>
      <Lines />
      <Text x={6} y={40}>canto</Text>
      <Text x={6} y={88}>baixo</Text>
      <Note x={80} y={y(2)} t="1" c="var(--accent)" />
      <Note x={80} y={y(5)} t="3" c="var(--finger-3)" />
      <Note x={140} y={y(4)} t="2" />
      <Note x={200} y={y(1)} t="0" c="var(--accent)" />
      <Note x={236} y={y(2)} t="1" c="var(--accent)" />
    </>
  ),
  riff: (
    <>
      <Lines />
      {[0, 1].map((k) => (
        <g key={k}>
          {([[0, 0], [26, 0], [52, 3], [78, 2]] as const).map(([dx, f]) => <Note key={dx} x={64 + k * 128 + dx} y={y(f === 2 ? 5 : 6)} t={String(f)} c={`var(--finger-${f})`} />)}
        </g>
      ))}
      <path d="M176 10v98" class="a-accent" stroke-dasharray="4 5" />
    </>
  ),
  strum: (
    <>
      {[1, 1, 0, 1].map((up, i) => (
        <g key={i} transform={`translate(${56 + i * 62} 0)`}>
          <path d="M0 24v46m-9-11 9 11 9-11" class="a-accent" stroke-width="5" />
          <path d="M30 70V24m-9 11 9-11 9 11" class={up ? 'a-white' : 'a-line'} stroke-width="5" />
          <text x="0" y="98" class="a-big">{String(i + 1)}</text>
          <text x="30" y="98" class="a-small mid">e</text>
        </g>
      ))}
    </>
  ),
};

/** Drawing of a guide card: 320×116, in the colors of the tab. */
export const Art = ({ name }: { name: ArtName }) => (
  <svg class="art" viewBox="0 0 320 116" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">{ART[name]}</svg>
);
