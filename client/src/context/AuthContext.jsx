import { createContext, useContext, useEffect, useMemo, useState } from "react";
import api from "../api.js";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem("nexus-token"));
  const [user, setUser] = useState(() => {
    try { return JSON.parse(localStorage.getItem("nexus-user") || "null"); } catch { return null; }
  });

  useEffect(() => {
    const clearSession = () => {
      localStorage.removeItem("nexus-token");
      localStorage.removeItem("nexus-user");
      setToken(null);
      setUser(null);
    };
    window.addEventListener("nexus:unauthorized", clearSession);
    return () => window.removeEventListener("nexus:unauthorized", clearSession);
  }, []);

  const signIn = async (path, values) => {
    const { data } = await api.post(`/auth/${path}`, values);
    setToken(data.data.token);
    setUser(data.data.user);
    localStorage.setItem("nexus-token", data.data.token);
    localStorage.setItem("nexus-user", JSON.stringify(data.data.user));
  };

  const updateUser = async (values) => {
    const { data } = await api.patch("/users/me", values);
    setUser(data.data);
    localStorage.setItem("nexus-user", JSON.stringify(data.data));
    return data.data;
  };

  const signOut = () => {
    localStorage.removeItem("nexus-token");
    localStorage.removeItem("nexus-user");
    setToken(null);
    setUser(null);
  };

  const value = useMemo(() => ({ token, user, signIn, updateUser, signOut }), [token, user]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}
