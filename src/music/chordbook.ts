/** An open-position chord: index 0 = string 6 (low E) … 5 = string 1. null = not played. */
export interface BookChord {
  name: string;
  /** In words. */
  title: string;
  frets: (number | null)[];
  fingers: number[];
}

const c = (name: string, title: string, frets: string, fingers: string): BookChord => ({
  name,
  title,
  frets: [...frets].map((x) => (x === 'x' ? null : Number(x))),
  fingers: [...fingers].map(Number),
});

/** The chords of the built-in pieces, easiest first, with the fingers used there. */
export const CHORD_BOOK: BookChord[] = [
  c('Em', 'Mi menor', '022000', '023000'),
  c('Am', 'Lá menor', 'x02210', '002310'),
  c('E', 'Mi maior', '022100', '023100'),
  c('C', 'Dó maior', 'x32010', '032010'),
  c('A', 'Lá maior', 'x02220', '001230'),
  c('A7', 'Lá com sétima', 'x02020', '002030'),
  c('E7', 'Mi com sétima', '020100', '020100'),
  c('D', 'Ré maior', 'xx0232', '000132'),
  c('Dm', 'Ré menor', 'xx0231', '000231'),
  c('D7', 'Ré com sétima', 'xx0212', '000213'),
  c('G', 'Sol maior', '320003', '210003'),
  c('G7', 'Sol com sétima', '320001', '320001'),
  c('C7', 'Dó com sétima', 'x32310', '032410'),
  c('B7', 'Si com sétima', 'x21202', '021304'),
  c('F7M', 'Fá com sétima maior', 'xx3210', '003210'),
  c('F', 'Fá maior (fácil, 4 cordas)', 'xx3211', '003211'),
];
