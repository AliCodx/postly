import * as Linking from 'expo-linking';
import * as WebBrowser from 'expo-web-browser';
import authService from '@/features/auth/services/auth-service';
import { invokeFunction } from '@/services/functions';
import type { PlatformConnection } from '@/features/connections/types/connection.types';
import type { ConnectionStatus, PlatformId } from '@/types/global.types';
import { firebaseAuth } from '@/utils/firebase';
import { supabase } from '@/utils/supabase';

type ConnectionRow = {
  id: string;
  platform: PlatformId;
  account_id: string;
  account_name: string;
  avatar_url: string | null;
  status: ConnectionStatus;
  metadata: PlatformConnection['metadata'] | null;
  connected_at: string;
};

function toPlatformConnection(row: ConnectionRow): PlatformConnection {
  return {
    id: row.id,
    platformId: row.platform,
    accountId: row.account_id,
    accountName: row.account_name,
    avatarUrl: row.avatar_url,
    status: row.status,
    isConnected: row.status === 'active',
    metadata: row.metadata ?? undefined,
    connectedAt: row.connected_at,
  };
}

type ConnectionListener = (connections: PlatformConnection[]) => void;

class ConnectionService {
  private listeners: Set<ConnectionListener> = new Set();

  subscribe(listener: ConnectionListener): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  private notify(connections: PlatformConnection[]) {
    this.listeners.forEach((listener) => {
      try {
        listener(connections);
      } catch (e) {
        console.error('Error notifying connection listener:', e);
      }
    });
  }

  async getConnections(): Promise<PlatformConnection[]> {
    if (!firebaseAuth?.currentUser) return [];

    const fetchRows = () =>
      supabase
        .from('connections')
        .select(
          'id, platform, account_id, account_name, avatar_url, status, metadata, connected_at',
        )
        .order('connected_at', { ascending: true });

    let { data, error } = await fetchRows();
    if (error && /permission denied/i.test(error.message)) {
      try {
        await authService.syncBackendSession();
      } catch {
        // Keep original permission error if auth-sync also fails.
      }
      ({ data, error } = await fetchRows());
    }

    if (error) throw new Error(error.message);
    return (data as ConnectionRow[] | null ?? []).map(toPlatformConnection);
  }

  async connect(platformId: PlatformId): Promise<PlatformConnection | null> {
    const appRedirect = Linking.createURL('oauth-complete');
    const { authUrl } = await invokeFunction<{ authUrl: string }>('oauth-start', {
      platform: platformId,
      appRedirect,
    });

    const result = await WebBrowser.openAuthSessionAsync(authUrl, appRedirect);
    if (result.type !== 'success') return null;

    const parsed = Linking.parse(result.url);
    const status = parsed.queryParams?.status;
    const message = parsed.queryParams?.message;

    if (status === 'cancelled') return null;
    if (status !== 'success') {
      throw new Error(
        typeof message === 'string' && message
          ? message
          : 'Could not connect account.',
      );
    }

    const updated = await this.getConnections();
    this.notify(updated);
    return updated.find((c) => c.platformId === platformId) ?? null;
  }

  async disconnect(connectionId: string): Promise<void> {
    await invokeFunction('connection-disconnect', { connectionId });
    const updated = await this.getConnections();
    this.notify(updated);
  }

  async selectFacebookPage(pageId: string): Promise<void> {
    await invokeFunction('connection-select-page', { pageId });
    const updated = await this.getConnections();
    this.notify(updated);
  }
}

const connectionService = new ConnectionService();
export default connectionService;
