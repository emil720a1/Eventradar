import {
  createContext,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { login, registerAccount } from "../api/authApi";
import { setAccessToken } from "../../../shared/api/httpClient";
import type { Account, AuthResponse } from "../../../shared/types/event";

interface AuthContextValue {
  account: Account | null;
  signIn: (email: string, password: string) => Promise<Account>;
  signUp: (name: string, email: string, password: string) => Promise<Account>;
  signOut: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [account, setAccount] = useState<Account | null>(null);

  function acceptSession(session: AuthResponse) {
    setAccessToken(session.accessToken);
    setAccount(session.user);
    return session.user;
  }

  const value = useMemo<AuthContextValue>(
    () => ({
      account,
      async signIn(email, password) {
        return acceptSession(await login({ email, password }));
      },
      async signUp(name, email, password) {
        return acceptSession(await registerAccount({ name, email, password }));
      },
      signOut() {
        setAccessToken(undefined);
        setAccount(null);
      },
    }),
    [account],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used inside AuthProvider");
  return context;
}
