import { useState, useEffect, useCallback } from 'react';
import type { PlatformConnection } from '@/features/connections/types/connection.types';
import type { PlatformId } from '@/types/global.types';
import connectionService from '@/features/connections/services/connection-service';
import { getFriendlyErrorMessage } from '@/utils/error-messages';

export function useConnections() {
  const [connections, setConnections] = useState<PlatformConnection[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [connectingPlatform, setConnectingPlatform] =
    useState<PlatformId | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [errorPlatform, setErrorPlatform] = useState<PlatformId | null>(null);

  const clearError = useCallback(() => {
    setError(null);
    setErrorPlatform(null);
  }, []);

  useEffect(() => {
    let mounted = true;

    connectionService
      .getConnections()
      .then((data) => {
        if (mounted) {
          setConnections(data);
          setLoading(false);
        }
      })
      .catch((e) => {
        console.log('Failed to fetch connections:', e);
        if (mounted) {
          setErrorPlatform(null);
          setError(
            getFriendlyErrorMessage(
              e,
              'Could not load your channels. Pull down to try again.',
            ),
          );
          setLoading(false);
        }
      });

    const unsubscribe = connectionService.subscribe((updated) => {
      if (mounted) {
        setConnections(updated);
      }
    });

    return () => {
      mounted = false;
      unsubscribe();
    };
  }, []);

  const refresh = useCallback(async () => {
    setRefreshing(true);
    setError(null);
    setErrorPlatform(null);
    try {
      const data = await connectionService.getConnections();
      setConnections(data);
    } catch (e) {
      const msg = getFriendlyErrorMessage(
        e,
        'Could not load your channels. Pull down to try again.',
      );
      console.log('Failed to refresh connections:', e);
      setErrorPlatform(null);
      setError(msg);
    } finally {
      setRefreshing(false);
    }
  }, []);

  const connect = useCallback(async (platformId: PlatformId) => {
    setError(null);
    setErrorPlatform(null);
    setConnectingPlatform(platformId);
    try {
      return await connectionService.connect(platformId);
    } catch (e) {
      const msg = getFriendlyErrorMessage(
        e,
        'Could not connect this channel. Try again.',
      );
      console.log('Failed to connect:', e);
      setErrorPlatform(platformId);
      setError(msg);
      throw e;
    } finally {
      setConnectingPlatform(null);
    }
  }, []);

  const disconnect = useCallback(
    async (connectionId: string) => {
      setError(null);
      setErrorPlatform(null);
      try {
        await connectionService.disconnect(connectionId);
      } catch (e) {
        const msg = getFriendlyErrorMessage(
          e,
          'Could not disconnect this channel. Try again.',
        );
        console.log('Failed to disconnect:', e);
        setErrorPlatform(
          connections.find((c) => c.id === connectionId)?.platformId ?? null,
        );
        setError(msg);
        throw e;
      }
    },
    [connections],
  );

  const selectFacebookPage = useCallback(async (pageId: string) => {
    setError(null);
    setErrorPlatform(null);
    try {
      await connectionService.selectFacebookPage(pageId);
    } catch (e) {
      const msg = getFriendlyErrorMessage(
        e,
        'Could not switch Facebook Page. Try again.',
      );
      console.log('Failed to switch Facebook Page:', e);
      setErrorPlatform('facebook');
      setError(msg);
      throw e;
    }
  }, []);

  const isConnected = useCallback(
    (platformId: PlatformId) =>
      connections.some((c) => c.platformId === platformId && c.status === 'active'),
    [connections],
  );

  const getConnection = useCallback(
    (platformId: PlatformId) =>
      connections.find((c) => c.platformId === platformId),
    [connections],
  );

  return {
    connections,
    loading,
    refreshing,
    connectingPlatform,
    error,
    errorPlatform,
    clearError,
    connect,
    disconnect,
    selectFacebookPage,
    isConnected,
    getConnection,
    refresh,
  };
}
