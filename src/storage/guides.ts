import { get, set } from './kv';

/** Stages of the trail whose guide was read to the end. */
export const guidesRead = async (): Promise<string[]> => (await get<string[]>('guides')) ?? [];

export async function markGuideRead(key: string): Promise<void> {
  const read = await guidesRead();
  if (!read.includes(key)) await set('guides', [...read, key]);
}
