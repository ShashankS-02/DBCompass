/**
 * Anonymous browser workspace. DBCompass has no accounts: each browser gets a random id that the
 * API uses to group your history. Results themselves are shareable by link.
 */
const STORAGE_KEY = "dbcompass.workspace";

let memoryFallback: string | null = null;

function randomId(): string {
  const cryptoApi: Crypto | undefined = globalThis.crypto;
  if (cryptoApi && typeof cryptoApi.randomUUID === "function") {
    return cryptoApi.randomUUID();
  }
  const bytes = new Uint8Array(16);
  if (cryptoApi) {
    cryptoApi.getRandomValues(bytes);
  } else {
    for (let index = 0; index < bytes.length; index += 1) {
      bytes[index] = Math.floor(Math.random() * 256);
    }
  }
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
}

/** The id for this browser, created on first use. Falls back to an in-memory id when storage is blocked. */
export function workspaceId(): string {
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (stored) {
      return stored;
    }
    const created = randomId();
    window.localStorage.setItem(STORAGE_KEY, created);
    return created;
  } catch {
    memoryFallback ??= randomId();
    return memoryFallback;
  }
}

/** Forget this browser's workspace: history starts empty (shared links keep working). */
export function resetWorkspace(): void {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    memoryFallback = null;
  }
}
