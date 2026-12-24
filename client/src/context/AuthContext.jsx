import { createContext, useContext, useEffect, useState, useCallback } from "react";
import { api, errMsg } from "../lib/api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem("fl-token"));
  const [user, setUser] = useState(null);
  const [workspaces, setWorkspaces] = useState([]);
  const [ready, setReady] = useState(false);

  const refreshMe = useCallback(async () => {
    try {
      const { data } = await api.get("/auth/me");
      setUser(data.user);
      setWorkspaces(data.workspaces);
    } catch {
      setToken(null);
      localStorage.removeItem("fl-token");
      setUser(null);
      setWorkspaces([]);
    } finally {
      setReady(true);
    }
  }, []);

  useEffect(() => {
    if (token) refreshMe();
    else setReady(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function signup(name, email, password) {
    try {
      const { data } = await api.post("/auth/signup", { name, email, password });
      localStorage.setItem("fl-token", data.token);
      setToken(data.token);
      setUser(data.user);
      await refreshMe();
      return { ok: true };
    } catch (e) {
      return { ok: false, error: errMsg(e, "Couldn't create your account.") };
    }
  }

  async function login(email, password) {
    try {
      const { data } = await api.post("/auth/login", { email, password });
      localStorage.setItem("fl-token", data.token);
      setToken(data.token);
      setUser(data.user);
      await refreshMe();
      return { ok: true };
    } catch (e) {
      return { ok: false, error: errMsg(e, "Couldn't sign you in.") };
    }
  }

  function logout() {
    localStorage.removeItem("fl-token");
    setToken(null);
    setUser(null);
    setWorkspaces([]);
  }

  return (
    <AuthContext.Provider value={{ token, user, workspaces, ready, signup, login, logout, refreshMe }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
