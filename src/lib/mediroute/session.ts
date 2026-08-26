import { useEffect, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import type { Role } from "./types";

export interface Session {
  role: Role;
  id: string | null;
  name: string;
  email?: string;
  at: number;
}

const KEY = "mediroute.session";

export function getSession(): Session | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as Session) : null;
  } catch {
    return null;
  }
}

export function setSession(session: Session) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(KEY, JSON.stringify(session));
}

export function clearSession() {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(KEY);
}

/** Client-side gate: sends visitors without a session back to /login. */
export function useRequireSession(role: Role): Session | null {
  const navigate = useNavigate();
  const [session, setLocal] = useState<Session | null>(null);

  useEffect(() => {
    const current = getSession();
    if (!current || current.role !== role) {
      navigate({ to: "/login" });
      return;
    }
    setLocal(current);
  }, [navigate, role]);

  return session;
}

export function signOut(navigateHome: () => void) {
  clearSession();
  navigateHome();
}
