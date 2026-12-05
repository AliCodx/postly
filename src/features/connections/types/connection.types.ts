import type { ConnectionStatus, PlatformId } from '@/types/global.types';

export interface FacebookPageOption {
  id: string;
  name: string;
  pictureUrl: string | null;
}

export interface PlatformConnection {
  id: string;
  platformId: PlatformId;
  accountId: string;
  accountName: string;
  avatarUrl?: string | null;
  status: ConnectionStatus;
  isConnected: boolean;
  metadata?: {
    pages?: FacebookPageOption[];
    accountType?: string | null;
    username?: string | null;
    customUrl?: string | null;
  };
  connectedAt?: string;
}
