/** iOS 16.4+: what the page's sound is for. Not in TypeScript's DOM types yet. */
type AudioSessionNavigator = Navigator & { audioSession?: { type: string } };

function setAudioSession(type: 'playback' | 'auto'): void {
  const session = (navigator as AudioSessionNavigator).audioSession;
  if (session) session.type = type;
}

/**
 * Sound without the microphone. Call it inside the tap (iOS). As "playback" the iPhone plays it even with
 * the silent switch on, but the mic cannot open then: closeOutput() before listening again.
 */
export function openOutput(): AudioContext {
  setAudioSession('playback');
  const ctx = new AudioContext({ latencyHint: 'interactive' });
  void ctx.resume();
  return ctx;
}

export function closeOutput(ctx: AudioContext): void {
  setAudioSession('auto');
  if (ctx.state !== 'closed') void ctx.close();
}
