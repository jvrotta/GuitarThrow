import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MicError, Opener } from '../src/audio';
import { openMic } from '../src/audio/mic';

const later = () => {
  let resolve!: (v: { stop: () => Promise<void> }) => void;
  let reject!: (e: unknown) => void;
  const promise = new Promise<{ stop: () => Promise<void> }>((a, b) => ((resolve = a), (reject = b)));
  return { promise, resolve, reject };
};

describe('Opener', () => {
  it('closes a session that only opens after the user left', async () => {
    const o = new Opener();
    const l = later();
    const s = { stop: vi.fn(async () => {}) };
    const opened = o.open(() => l.promise);
    o.close();
    l.resolve(s);
    expect(await opened).toBeNull();
    expect(s.stop).toHaveBeenCalledOnce();
    expect(o.busy).toBe(false);
  });

  it('leaving and coming back while it opens keeps only the newest', async () => {
    const o = new Opener();
    const [a, b] = [later(), later()];
    const [sa, sb] = [{ stop: vi.fn(async () => {}) }, { stop: vi.fn(async () => {}) }];
    const first = o.open(() => a.promise);
    o.close();
    const second = o.open(() => b.promise);
    b.resolve(sb);
    a.resolve(sa);
    expect(await first).toBeNull();
    expect(await second).toBe(sb);
    expect(sa.stop).toHaveBeenCalledOnce();
    expect(sb.stop).not.toHaveBeenCalled();
    o.close();
    expect(sb.stop).toHaveBeenCalledOnce();
  });

  it('a failure is reported only if the user is still waiting', async () => {
    const o = new Opener();
    const l = later();
    const gone = o.open(() => l.promise);
    o.close();
    l.reject(new Error('x'));
    expect(await gone).toBeNull();
    await expect(o.open(() => Promise.reject(new Error('y')))).rejects.toThrow('y');
    expect(o.busy).toBe(false);
  });
});

describe('openMic', () => {
  const track = Object.assign(new EventTarget(), { stop: vi.fn(), getSettings: () => ({}), label: 'mic' });
  const node = { connect: (n: unknown) => n, disconnect: () => {}, gain: { value: 1 }, port: { onmessage: null } };
  let ctx: EventTarget & { state: string; close: ReturnType<typeof vi.fn> };
  let addModule: () => Promise<void>;

  beforeEach(() => {
    track.stop.mockClear();
    addModule = async () => {};
    class FakeContext extends EventTarget {
      state = 'running';
      sampleRate = 48000;
      destination = {};
      audioWorklet = { addModule: () => addModule() };
      close = vi.fn(async () => void (this.state = 'closed'));
      resume = async () => {};
      createMediaStreamSource = () => node;
      createGain = () => node;
      constructor() {
        super();
        ctx = this as never;
      }
    }
    vi.stubGlobal('window', { isSecureContext: true });
    vi.stubGlobal('navigator', { mediaDevices: { getUserMedia: async () => ({ getTracks: () => [track], getAudioTracks: () => [track] }) } });
    vi.stubGlobal('AudioContext', FakeContext);
    vi.stubGlobal('AudioWorkletNode', function () { return node; });
  });
  afterEach(() => vi.unstubAllGlobals());

  it('turns the mic off when the capture module does not load', async () => {
    addModule = () => Promise.reject(new Error('404'));
    await expect(openMic(() => {})).rejects.toBeInstanceOf(MicError);
    expect(track.stop).toHaveBeenCalledOnce();
    expect(ctx.close).toHaveBeenCalledOnce();
  });

  it('tells when the system takes the mic away, once, and not after stop()', async () => {
    const lost = vi.fn();
    const m = await openMic(() => {}, 512, lost);
    ctx.state = 'interrupted'; // iOS: a phone call
    ctx.dispatchEvent(new Event('statechange'));
    track.dispatchEvent(new Event('ended'));
    expect(lost).toHaveBeenCalledOnce();
    await m.stop();
    const quiet = vi.fn();
    const m2 = await openMic(() => {}, 512, quiet);
    await m2.stop();
    track.dispatchEvent(new Event('ended'));
    expect(quiet).not.toHaveBeenCalled();
  });
});
