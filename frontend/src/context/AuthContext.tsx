import { createContext, useCallback, useContext, useMemo, useState } from "react";
import { setApiToken } from "@/lib/api-client";

export type Role = "ADMIN" | "MAHASISWA" | "DOSEN";

export type AuthUser = {
  id: string;
  email: string;
  role: Role;
  mahasiswaId?: string | null;
  dosenId?: string | null;
};

type AuthState =
  | { status: "guest" }
  | { status: "authed"; token: string; user: AuthUser };

const STORAGE_KEY = "krs_auth";

function loadStored(): { token: string; user: AuthUser } | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { token: string; user: AuthUser };
    if (parsed.token && parsed.user?.email && parsed.user?.role) return parsed;
    return null;
  } catch {
    return null;
  }
}

function initialState(): AuthState {
  const s = loadStored();
  if (!s) {
    setApiToken(null);
    return { status: "guest" };
  }
  setApiToken(s.token);
  return { status: "authed", token: s.token, user: s.user };
}

type AuthCtx = {
  auth: AuthState;
  login: (token: string, user: AuthUser) => void;
  logout: () => void;
};

const Ctx = createContext<AuthCtx | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [auth, setAuth] = useState<AuthState>(initialState);

  const login = useCallback((token: string, user: AuthUser) => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ token, user }));
    setApiToken(token);
    setAuth({ status: "authed", token, user });
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem(STORAGE_KEY);
    setApiToken(null);
    setAuth({ status: "guest" });
  }, []);

  const value = useMemo(() => ({ auth, login, logout }), [auth, login, logout]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAuth() {
  const v = useContext(Ctx);
  if (!v) throw new Error("useAuth di luar AuthProvider");
  return v;
}
