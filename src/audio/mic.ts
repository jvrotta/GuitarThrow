// The worklet lives in public/ so it is served untouched (in dev, Vite would inject HMR code into it).
const workletUrl = `${import.meta.env.BASE_URL}capture.worklet.js`;

/** What the browser actually applied — iOS may ignore some constraints. */
export interface MicInfo {
  sampleRate: number;
  baseLatency: number;
  echoCancellation?: boolean;
  noiseSuppression?: boolean;
  autoGainControl?: boolean;
  deviceLabel: string;
}

export interface MicSession {
  readonly ctx: AudioContext;
  readonly info: MicInfo;
  stop(): Promise<void>;
}

export type MicErrorKind = 'insecure' | 'unsupported' | 'denied' | 'no-device' | 'unknown';

export class MicError extends Error {
  constructor(
    readonly kind: MicErrorKind,
    message: string,
  ) {
    super(message);
  }
}

/** How to give the permission back: the browser does not ask twice. iPads say they are Macs, but have touch. */
export function deniedHelp(userAgent: string, touchPoints: number): string {
  const ios = /iPhone|iPad|iPod/.test(userAgent) || (/Macintosh/.test(userAgent) && touchPoints > 1);
  return ios
    ? 'O microfone está bloqueado. No iPhone, abra Ajustes › Apps › Safari › Microfone (em versões antigas, Ajustes › Safari › Microfone), escolha Permitir e abra o app de novo.'
    : 'O microfone está bloqueado. Toque no ícone ao lado do endereço do site, permita o microfone e tente de novo.';
}

/**
 * Opens the microphone with all voice processing disabled and streams raw chunks.
 * Must be called from a user gesture (iOS only starts audio after a tap).
 * `onLost`: the system took the mic away (phone call, headset unplugged); called at most once.
 */
export async function openMic(onChunk: (chunk: Float32Array) => void, chunkSize = 512, onLost: () => void = () => {}): Promise<MicSession> {
  if (!window.isSecureContext) throw new MicError('insecure', 'O microfone exige HTTPS.');
  if (!navigator.mediaDevices?.getUserMedia || typeof AudioWorkletNode === 'undefined') {
    throw new MicError('unsupported', 'Este navegador não permite capturar áudio.');
  }

  // Created synchronously inside the gesture, before any await.
  const ctx = new AudioContext({ latencyHint: 'interactive' });
  void ctx.resume(); // also inside the gesture: iOS may create it suspended

  let stream: MediaStream;
  try {
    stream = await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false, channelCount: 1 },
    });
  } catch (e) {
    await ctx.close();
    const name = (e as DOMException).name;
    if (name === 'NotAllowedError') throw new MicError('denied', deniedHelp(navigator.userAgent, navigator.maxTouchPoints));
    if (name === 'NotFoundError') throw new MicError('no-device', 'Nenhum microfone encontrado.');
    throw new MicError('unknown', String(e));
  }

  const off = async () => {
    stream.getTracks().forEach((t) => t.stop());
    await ctx.close();
  };
  try {
    return await capture(ctx, stream, onChunk, chunkSize, off, onLost);
  } catch (e) {
    await off(); // never leave the mic on behind an error
    throw new MicError('unknown', `Não consegui iniciar a captura do som (${e instanceof Error ? e.message : String(e)}).`);
  }
}

async function capture(ctx: AudioContext, stream: MediaStream, onChunk: (chunk: Float32Array) => void, chunkSize: number, off: () => Promise<void>, onLost: () => void): Promise<MicSession> {
  await ctx.audioWorklet.addModule(workletUrl);
  await ctx.resume();

  const source = ctx.createMediaStreamSource(stream);
  const node = new AudioWorkletNode(ctx, 'capture', { processorOptions: { chunkSize } });
  const mute = ctx.createGain();
  mute.gain.value = 0;
  node.port.onmessage = (ev: MessageEvent<Float32Array>) => onChunk(ev.data);
  // Keep the graph pulled: some browsers only run worklets connected to the destination.
  source.connect(node).connect(mute).connect(ctx.destination);

  const track = stream.getAudioTracks()[0];
  const s = track?.getSettings() ?? {};
  const info: MicInfo = {
    sampleRate: ctx.sampleRate,
    baseLatency: ctx.baseLatency ?? 0,
    echoCancellation: bool(s.echoCancellation),
    noiseSuppression: bool(s.noiseSuppression),
    autoGainControl: bool(s.autoGainControl),
    deviceLabel: track?.label ?? '',
  };

  let live = true;
  const lost = () => {
    if (!live) return;
    live = false;
    onLost();
  };
  track?.addEventListener('ended', lost);
  // iOS reports a phone call as 'interrupted' (not in the DOM types).
  ctx.addEventListener('statechange', () => (ctx.state as string) !== 'running' && lost());

  return {
    ctx,
    info,
    async stop() {
      live = false;
      node.port.onmessage = null;
      source.disconnect();
      await off();
    },
  };
}

const bool = (v: unknown): boolean | undefined => (typeof v === 'boolean' ? v : undefined);
