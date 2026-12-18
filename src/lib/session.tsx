import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

export interface StoredUser {
  email?: string;
  uid?: string;
  photoURL?: string | null;
  name?: string;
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

interface SessionContextValue {
  user: StoredUser | null;
  setUser: (user: StoredUser | null) => void;
  logout: () => void;
}

const SessionContext = createContext<SessionContextValue>({
  user: null,
  setUser: () => undefined,
  logout: () => undefined,
});

export function SessionProvider({ children }: { children: ReactNode }) {
  const [user, setUserState] = useState<StoredUser | null>(readStoredUser);

  const setUser = useCallback((next: StoredUser | null) => {
    if (next) {
      localStorage.setItem(SESSION_KEY, JSON.stringify(next));
    } else {
      localStorage.removeItem(SESSION_KEY);
    }
    setUserState(next);
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem(SESSION_KEY);
    setUserState(null);
  }, []);

  const value = useMemo(
    () => ({ user, setUser, logout }),
    [user, setUser, logout],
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
