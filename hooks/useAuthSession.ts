"use client";

import { useSyncExternalStore } from "react";
import { getStoredUserSnapshot, parseStoredUser } from "@/lib/session";

function subscribe(onChange: () => void) {
  window.addEventListener("invoicewala-session", onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener("invoicewala-session", onChange);
    window.removeEventListener("storage", onChange);
  };
}

export function useAuthSession() {
  const snapshot = useSyncExternalStore(subscribe, getStoredUserSnapshot, () => undefined);
  const user = parseStoredUser(snapshot ?? null);
  return { user, isLoggedIn: Boolean(user), ready: snapshot !== undefined };
}
