"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import type { ReactNode } from "react";
import { usePathname } from "next/navigation";
import { apiFetch, isPrivatePage, watchSessionExpiry } from "@/services/api";

import {
  clearAuth,
  getMe,
  login as loginRequest,
  logout as logoutRequest,
  type AuthUser,
} from "@/services/authService";

import { clearSelectedRestaurant } from "@/services/restaurantService";

type LoginData = {
  email: string;
  password: string;
};

type AuthContextData = {
  user: AuthUser | null;
  loading: boolean;
  isAuthenticated: boolean;
  signIn: (data: LoginData) => Promise<AuthUser>;
  signOut: () => Promise<void>;
  refreshUser: () => Promise<void>;
  viewCache: Map<string, unknown>;
};

const AuthContext = createContext<AuthContextData | null>(null);

type AuthProviderProps = {
  children: ReactNode;
};

export function AuthProvider({ children }: AuthProviderProps) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);
  const pathname = usePathname();
  const revision = useRef(0);

  const viewCache = useMemo(() => new Map<string, unknown>(), [user?.id, user?.role]);

  const clearSession = useCallback(() => {
    revision.current++;
    viewCache.clear();
    setUser(null);
    setLoading(false);
    try {
      clearAuth();
    } catch {
      // Armazenamento bloqueado não pode impedir a saída do painel.
    }
  }, [viewCache]);

  const monitorActive = Boolean(user) && isPrivatePage(pathname);
  const masterId = user?.role === "MASTER" ? user.id : null;

  // Registrar antes dos efeitos das telas e manter o mesmo monitor ao trocar de página.
  useLayoutEffect(() => {
    if (!monitorActive) return;
    return watchSessionExpiry(clearSession, masterId ? () => {
      ++revision.current;
      viewCache.clear();
      setUser((current) => current?.id === masterId ? { ...current, email_verified: false } : current);
    } : undefined);
  }, [monitorActive, clearSession, masterId, viewCache, user?.email_verified]);

  useEffect(() => {
    if (!monitorActive) return;

    const controller = new AbortController();
    let checking = false;

    async function checkSession() {
      if (document.visibilityState !== "visible" || checking || controller.signal.aborted) return;
      checking = true;
      try {
        const started = revision.current;
        const result = await apiFetch("/me", { cache: "no-store", signal: controller.signal });
        if (masterId && result.ok) {
          const current: AuthUser = await result.json();
          if (controller.signal.aborted || revision.current !== started || current.id !== masterId) return;
          if (current.role !== "MASTER" || current.email_verified !== true) viewCache.clear();
          setUser((previous) => previous?.id === masterId && (
            previous.email_verified !== current.email_verified ||
            previous.email !== current.email || previous.role !== current.role
          ) ? current : previous);
        }
      } catch {
        // Uma falha de rede não confirma expiração.
      } finally {
        checking = false;
      }
    }

    const timer = window.setInterval(checkSession, 60_000);
    document.addEventListener("visibilitychange", checkSession);
    return () => {
      controller.abort();
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", checkSession);
    };
  }, [monitorActive, clearSession, masterId, viewCache]);

  const refreshUser = useCallback(async () => {
    const started = ++revision.current;
    const me = await getMe();
    if (started === revision.current) setUser(me);
  }, []);

  async function signIn(data: LoginData) {
    const result = await loginRequest(data);

    revision.current++;
    viewCache.clear();
    clearSelectedRestaurant();
    setLoading(false);
    setUser(result.user);

    return result.user;
  }

  async function signOut() {
    try {
      await logoutRequest();
    } finally {
      clearSession();
    }
  }

  useEffect(() => {
    let isMounted = true;
    const started = revision.current;

    async function loadUser() {
      try {
        const me = await getMe();

        if (isMounted && started === revision.current) {
          setUser(me);
        }
      } catch {
        if (isMounted && started === revision.current) {
          setUser(null);
          clearSelectedRestaurant();
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    }

    void loadUser();

    return () => {
      isMounted = false;
    };
  }, []);

  const value = useMemo(
    () => ({
      user,
      loading,
      isAuthenticated: Boolean(user),
      signIn,
      signOut,
      refreshUser,
      viewCache,
    }),
    [user, loading, refreshUser, viewCache],
  );

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth deve ser usado dentro de AuthProvider");
  }

  return context;
}