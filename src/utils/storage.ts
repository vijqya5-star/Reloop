const memoryStore = new Map<string, string>();

let storageAvailable: boolean | null = null;

function canUseLocalStorage(): boolean {
  if (storageAvailable !== null) return storageAvailable;
  try {
    const key = '__reloop_test__';
    window.localStorage.setItem(key, '1');
    window.localStorage.removeItem(key);
    storageAvailable = true;
  } catch {
    storageAvailable = false;
  }
  return storageAvailable;
}

export function safeGetItem(key: string): string | null {
  try {
    if (canUseLocalStorage()) {
      return window.localStorage.getItem(key);
    }
  } catch {
    // Fallback cleanly to memory store
  }
  return memoryStore.get(key) ?? null;
}

export function safeSetItem(key: string, value: string): void {
  memoryStore.set(key, value);
  try {
    if (canUseLocalStorage()) {
      window.localStorage.setItem(key, value);
    }
  } catch {
    // In-memory state remains active in demo mode
  }
}

export function safeRemoveItem(key: string): void {
  memoryStore.delete(key);
  try {
    if (canUseLocalStorage()) {
      window.localStorage.removeItem(key);
    }
  } catch {
    // Ignore storage block errors
  }
}

export function readJson<T>(key: string, fallback: T): T {
  const raw = safeGetItem(key);
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function writeJson<T>(key: string, value: T): void {
  safeSetItem(key, JSON.stringify(value));
}

export function isUsingMemoryFallback(): boolean {
  return !canUseLocalStorage();
}
