import type { PlatformId } from '../types.ts';
import { facebook } from './facebook.ts';
import { instagram } from './instagram.ts';
import { tiktok } from './tiktok.ts';
import type { Provider } from './types.ts';
import { youtube } from './youtube.ts';

const providers: Record<PlatformId, Provider> = { instagram, facebook, youtube, tiktok };

export function getProvider(platform: PlatformId): Provider {
  return providers[platform];
}

export * from './types.ts';
