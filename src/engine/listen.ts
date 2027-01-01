import { Session } from './session';

/** Beats the last notes ring before the playback ends. */
const TAIL = 1;

/** Ouvir: the app plays the song. The clock runs at tempo × speed, with no count-in, and nothing is judged. */
export class ListenSession extends Session {
  readonly mode = 'listen' as const;

  constructor(song: ConstructorParameters<typeof Session>[0]) {
    super(song, 0);
  }

  get finished(): boolean {
    return !this.loop && this.position >= this.song.length + TAIL;
  }

  tick(dt: number): void {
    this.position = this.advance(dt);
    this.wrapLoop();
  }
}
