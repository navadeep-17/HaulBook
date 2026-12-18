import React, { createContext, useContext, useEffect, useRef, useState } from "react";
import { api, setCsrf } from "../services/api";

const Auth = createContext(null);
export const useAuth = () => useContext(Auth);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [state, setState] = useState("loading");
  const [notice, setNotice] = useState("");
  const revision = useRef(0);
  function accept(session) {
    revision.current++;
    setCsrf(session?.csrfToken);
    setUser(session?.user ?? null);
    setState("ready");
  }
  async function restore(background = false) {
    const current = ++revision.current;
    if (background !== true) setState("loading");
    try {
      const session = await api("/auth/me", undefined, { publicRoute: true });
      if (current === revision.current) accept(session);
    } catch (error) {
      if (current !== revision.current) return;
      if (error.status !== 401) {
        if (background !== true) setState("error");
        return;
      }
      if (user || error.code === "SESSION_EXPIRED") setNotice("Your session expired. Sign in again.");
      accept(null);
    }
  }
  useEffect(() => {
    restore();
    function expire() {
      accept(null);
      setNotice("Your session expired. Sign in again.");
      location.hash = "/login";
    }
    window.addEventListener("session-expired", expire);
    return () => window.removeEventListener("session-expired", expire);
  }, []);
  useEffect(() => {
    if (!user || state !== "ready") return;
    const refresh = () => {
      if (document.visibilityState === "visible") restore(true);
    };
    document.addEventListener("visibilitychange", refresh);
    return () => document.removeEventListener("visibilitychange", refresh);
  }, [user, state]);

  async function login(values) {
    accept(await api("/auth/login", values, { publicRoute: true }));
    setNotice("");
  }
  async function logout() {
    await api("/auth/logout", {});
    accept(null);
    setNotice("You’ve signed out.");
    location.hash = "/login";
  }
  return <Auth.Provider value={{ user, state, login, logout, restore, notice, setNotice }}>
    <React.Fragment key={user?.id ?? "public"}>{children}</React.Fragment>
  </Auth.Provider>;
}
