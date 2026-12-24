"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import type { ReactNode } from "react";

import {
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

  const viewCache = useMemo(() => new Map<string, unknown>(), [user?.id, user?.role]);

  const clearSession = useCallback(() => {
    viewCache.clear();
    setUser(null);
    clearSelectedRestaurant();
  }, [viewCache]);

  const refreshUser = useCallback(async () => {
    try {
      const me = await getMe();
      setUser(me);
    } catch (error) {
      console.error("Não foi possível atualizar a sessão:", error);
      clearSession();
      throw error;
    }
  }, [clearSession]);

  async function signIn(data: LoginData) {
    const result = await loginRequest(data);

    viewCache.clear();
    clearSelectedRestaurant();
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

    async function loadUser() {
      try {
        const me = await getMe();

        if (isMounted) {
          setUser(me);
        }
      } catch {
        if (isMounted) {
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