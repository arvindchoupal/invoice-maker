import { getToken } from "@/lib/api";

export type StoredUser = {
  name: string;
  email?: string;
  role: string;
};

export function getStoredUser(): StoredUser | null {
  return parseStoredUser(getStoredUserSnapshot());
}

export function getStoredUserSnapshot() {
  return getToken() ? localStorage.getItem("invoice_user") : null;
}

export function parseStoredUser(raw: string | null) {
  if (!raw) return null;
  try {
    const user = JSON.parse(raw) as StoredUser;
    return user?.name ? user : null;
  } catch {
    return null;
  }
}

export function isLoggedIn() {
  return Boolean(getStoredUser());
}
