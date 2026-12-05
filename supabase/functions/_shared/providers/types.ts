import type { PlatformId, PostType } from '../types.ts';

export interface TokenSet {
  accessToken: string;
  refreshToken?: string | null;
  /** Absolute expiry; null/undefined = does not expire. */
  expiresAt?: Date | null;
  refreshExpiresAt?: Date | null;
  scopes?: string[];
}

export interface ConnectedAccount {
  accountId: string;
  accountName: string;
  avatarUrl?: string | null;
  /** Client-readable metadata. NEVER put tokens here. */
  metadata?: Record<string, unknown>;
}

export interface ConnectResult {
  tokens: TokenSet;
  account: ConnectedAccount;
}

export interface MediaInfo {
  /** Short-lived signed URL the provider (or we) can download from. */
  signedUrl: string;
  mime: string;
  size: number;
}

export interface PublishContext {
  type: PostType;
  caption: string;
  media: MediaInfo;
  accessToken: string;
  accountId: string;
  accountName: string;
  metadata: Record<string, unknown>;
  /** State persisted from a previous publish/checkStatus call. */
  providerState: Record<string, unknown>;
}

export type PublishResult =
  | { status: 'published'; externalId: string; externalUrl?: string | null }
  | { status: 'processing'; providerState: Record<string, unknown> }
  | { status: 'failed'; error: string; retryable?: boolean };

export interface Provider {
  id: PlatformId;
  /** Refresh when the access token expires within this many seconds. */
  refreshWindowSeconds: number;
  usesPkce: boolean;
  buildAuthUrl(p: { state: string; redirectUri: string; codeChallenge?: string }): string;
  connect(p: { code: string; redirectUri: string; codeVerifier?: string }): Promise<ConnectResult>;
  refresh?(tokens: TokenSet): Promise<TokenSet>;
  publish(ctx: PublishContext): Promise<PublishResult>;
  checkStatus?(ctx: PublishContext): Promise<PublishResult>;
  revoke?(tokens: TokenSet): Promise<void>;
}

/** Error from a platform API, with a message safe to show the user. */
export class ProviderError extends Error {
  constructor(message: string, public retryable = false, public authExpired = false) {
    super(message);
  }
}
