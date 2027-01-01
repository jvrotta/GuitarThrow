/**
 * Opens one async session at a time. Opening the mic takes a while (permission, worklet); if the user
 * leaves meanwhile, the session is closed as soon as it opens instead of staying on unseen.
 */
export class Opener<S extends { stop(): Promise<void> }> {
  private run = 0;
  private opening = false;
  current: S | null = null;

  /** Open or opening. */
  get busy(): boolean {
    return this.opening || this.current !== null;
  }

  /** Resolves to the session, or null when close() came first. Errors after close() are dropped. */
  async open(create: () => Promise<S>): Promise<S | null> {
    const run = ++this.run;
    this.opening = true;
    try {
      const s = await create(); // called synchronously: still inside the user's tap
      if (run !== this.run) {
        await s.stop();
        return null;
      }
      this.current = s;
      return s;
    } catch (e) {
      if (run !== this.run) return null;
      throw e;
    } finally {
      if (run === this.run) this.opening = false;
    }
  }

  close(): void {
    this.run++;
    this.opening = false;
    const s = this.current;
    this.current = null;
    if (s) void s.stop();
  }
}
