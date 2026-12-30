import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { getAuthApp } from './firebase';

export interface StoredUser {
  email?: string;
  uid?: string;
  photoURL?: string | null;
  name?: string;
  emailVerified?: boolean;
  provider?: string;
}

/** Minimal shape of the Firebase user fields we persist. */
export interface FirebaseUserLike {
  uid: string;
  email: string | null;
  photoURL: string | null;
  displayName: string | null;
  emailVerified?: boolean;
  providerData?: { providerId?: string }[];
}

export function toStoredUser(user: FirebaseUserLike): StoredUser {
  return {
    uid: user.uid,
    email: user.email ?? undefined,
    photoURL: user.photoURL,
    name: user.displayName ?? undefined,
    emailVerified: user.emailVerified,
    provider: user.providerData?.[0]?.providerId,
  };
}

const SESSION_KEY = 'antherUser';

function readStoredUser(): StoredUser | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    return raw ? (JSON.parse(raw) as StoredUser) : null;
  } catch {
    return null;
  }
}

function persistUser(next: StoredUser | null) {
  try {
    if (next) localStorage.setItem(SESSION_KEY, JSON.stringify(next));
    else localStorage.removeItem(SESSION_KEY);
  } catch {
    /* storage unavailable — session still lives in memory for this visit */
  }
}

interface SessionContextValue {
  user: StoredUser | null;
  setUser: (user: StoredUser | null) => void;
  logout: () => Promise<void>;
  /** False until Firebase Auth finishes restoring any persisted session. */
  authReady: boolean;
}

const SessionContext = createContext<SessionContextValue>({
  user: null,
  setUser: () => undefined,
  logout: async () => undefined,
  authReady: true,
});

export function SessionProvider({ children }: { children: ReactNode }) {
  const [user, setUserState] = useState<StoredUser | null>(readStoredUser);
  const [authReady, setAuthReady] = useState(false);

  const setUser = useCallback((next: StoredUser | null) => {
    persistUser(next);
    setUserState(next);
  }, []);

  const logout = useCallback(async () => {
    persistUser(null);
    setUserState(null);
    try {
      const { getAuth, signOut } = await import('firebase/auth');
      await signOut(getAuth(getAuthApp()));
    } catch {
      /* local state is already cleared; sign-out is best effort when offline */
    }
  }, []);

  // Restore/refresh the Firebase session and keep our cached profile in sync.
  useEffect(() => {
    let cancelled = false;
    let unsubscribe: (() => void) | undefined;

    (async () => {
      try {
        const { getAuth, onAuthStateChanged } = await import('firebase/auth');
        const auth = getAuth(getAuthApp());
        unsubscribe = onAuthStateChanged(
          auth,
          (firebaseUser) => {
            if (cancelled) return;
            if (firebaseUser) {
              const next = toStoredUser(firebaseUser);
              persistUser(next);
              setUserState(next);
            } else {
              persistUser(null);
              setUserState(null);
            }
            setAuthReady(true);
          },
          () => {
            if (!cancelled) setAuthReady(true);
          },
        );
      } catch {
        if (!cancelled) setAuthReady(true);
      }
    })();

    return () => {
      cancelled = true;
      unsubscribe?.();
    };
  }, []);

  const value = useMemo(
    () => ({ user, setUser, logout, authReady }),
    [user, setUser, logout, authReady],
  );

  return (
    <SessionContext.Provider value={value}>{children}</SessionContext.Provider>
  );
}

export function useSession(): SessionContextValue {
  return useContext(SessionContext);
}

export function userDisplayName(user: StoredUser | null): string {
  if (!user) return '';
  return user.name || user.email || 'Authenticated Node';
}

export function userAvatarSrc(user: StoredUser): string {
  return (
    user.photoURL ||
    `https://api.dicebear.com/7.x/bottts/svg?seed=${user.uid ?? 'antheros'}`
  );
}
