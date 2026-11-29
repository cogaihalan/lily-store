/**
 * Tracks that this tab just signed up and is waiting for the user to confirm
 * their email. The confirmation link opens in another tab, so this tab uses
 * the flag to know it should watch for the new session.
 */
const STORAGE_KEY = "lily:pending-email-confirm";
const MAX_WAIT_MS = 30 * 60 * 1000;

export function markPendingEmailConfirm(): void {
  if (typeof window === "undefined") return;
  sessionStorage.setItem(STORAGE_KEY, String(Date.now()));
}

export function clearPendingEmailConfirm(): void {
  if (typeof window === "undefined") return;
  sessionStorage.removeItem(STORAGE_KEY);
}

export function isPendingEmailConfirm(): boolean {
  if (typeof window === "undefined") return false;
  const raw = sessionStorage.getItem(STORAGE_KEY);
  if (!raw) return false;
  const startedAt = Number(raw);
  if (!Number.isFinite(startedAt) || Date.now() - startedAt > MAX_WAIT_MS) {
    clearPendingEmailConfirm();
    return false;
  }
  return true;
}
