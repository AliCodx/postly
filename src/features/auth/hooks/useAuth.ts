import { useEffect, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import authService from '@/features/auth/services/auth-service';
import { firebaseAuth } from '@/utils/firebase';

export function useAuth() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(Boolean(firebaseAuth));

  useEffect(() => {
    if (!firebaseAuth) return;

    let mounted = true;

    const unsubscribe = onAuthStateChanged(
      firebaseAuth,
      (nextUser) => {
        if (!nextUser) {
          if (mounted) {
            setUser(null);
            setLoading(false);
          }
          return;
        }

        authService
          .syncBackendSession(nextUser)
          .catch((err) => console.warn('auth-sync skipped:', err))
          .finally(() => {
            if (mounted) {
              setUser(nextUser);
              setLoading(false);
            }
          });
      },
      () => {
        if (mounted) {
          setUser(null);
          setLoading(false);
        }
      },
    );

    return () => {
      mounted = false;
      unsubscribe();
    };
  }, []);

  return { user, loading, isAuthenticated: !!user };
}
