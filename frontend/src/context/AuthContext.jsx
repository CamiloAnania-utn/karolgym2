import { createContext, useContext, useEffect, useState } from "react";
import api from "../api/client";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem("karolgym_token");
    if (!token) {
      setLoading(false);
      return;
    }
    api
      .get("/auth/me")
      .then((res) => setUser(res.data.user))
      .catch(() => localStorage.removeItem("karolgym_token"))
      .finally(() => setLoading(false));
  }, []);

  function applySession(token, loggedUser) {
    localStorage.setItem("karolgym_token", token);
    setUser(loggedUser);
    return loggedUser;
  }

  async function login(email, password) {
    const res = await api.post("/auth/login", { email, password });
    return applySession(res.data.token, res.data.user);
  }

  // Alta de la primera administradora (solo funciona si la base no tiene usuarios).
  async function setupAdmin(name, email, password) {
    const res = await api.post("/auth/setup-admin", { name, email, password });
    return applySession(res.data.token, res.data.user);
  }

  // El registro publico esta cerrado en el MVP; se conserva por si se reactiva el flag.
  async function register(name, email, password) {
    const res = await api.post("/auth/register", { name, email, password });
    return applySession(res.data.token, res.data.user);
  }

  function logout() {
    localStorage.removeItem("karolgym_token");
    setUser(null);
  }

  return (
    <AuthContext.Provider value={{ user, setUser, loading, login, setupAdmin, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
