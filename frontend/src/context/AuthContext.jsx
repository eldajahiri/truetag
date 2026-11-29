import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { api } from "../api";
import { UNAUTHORIZED_EVENT } from "../api/client";
import { useToast } from "./ToastContext";

const AuthContext = createContext(null);
const TOKEN_KEY = "truetag_token";

const readToken = () => localStorage.getItem(TOKEN_KEY) || sessionStorage.getItem(TOKEN_KEY);
const clearToken = () => {
  localStorage.removeItem(TOKEN_KEY);
  sessionStorage.removeItem(TOKEN_KEY);
};

export function AuthProvider({ children }) {
  const toast = useToast();
  const [token, setToken] = useState(readToken);
  const [user, setUser] = useState(null);
  const [initializing, setInitializing] = useState(() => !!readToken());

  useEffect(() => {
    const saved = readToken();
    if (!saved) return;
    let active = true;
    api
      .me(saved)
      .then((u) => active && setUser(u))
      .catch((err) => {
        if (!active) return;
        if (err.status === 401) {
          clearToken();
          setToken(null);
        }
        setUser(null);
      })
      .finally(() => active && setInitializing(false));
    return () => {
      active = false;
    };
  }, []);

  const logout = useCallback(() => {
    clearToken();
    setToken(null);
    setUser(null);
  }, []);

  useEffect(() => {
    const onUnauthorized = () => {
      logout();
      toast.warning("Sesioni skadoi", "Ju lutem kyçuni përsëri.");
    };
    window.addEventListener(UNAUTHORIZED_EVENT, onUnauthorized);
    return () => window.removeEventListener(UNAUTHORIZED_EVENT, onUnauthorized);
  }, [logout, toast]);

  const login = useCallback(async (email, password, remember = true) => {
    const { token: newToken, user: newUser } = await api.login(email, password);
    clearToken();
    (remember ? localStorage : sessionStorage).setItem(TOKEN_KEY, newToken);
    setToken(newToken);
    setUser(newUser);
    return newUser;
  }, []);

  // Regjistrimi: krijon llogarinë dhe e kyç përdoruesin menjëherë
  const register = useCallback(async (data) => {
    const { token: newToken, user: newUser } = await api.register(data);
    clearToken();
    localStorage.setItem(TOKEN_KEY, newToken);
    setToken(newToken);
    setUser(newUser);
    return newUser;
  }, []);

  const value = useMemo(
    () => ({ user, token, initializing, isAuthenticated: !!user, login, register, logout }),
    [user, token, initializing, login, register, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth duhet përdorur brenda <AuthProvider>");
  return ctx;
}