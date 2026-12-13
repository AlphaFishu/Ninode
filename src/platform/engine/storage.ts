import { INSTALL_ID, STORAGE_VERSION } from "./config";

export interface StorageFailure {
  scope: string;
  message: string;
  exportJson?: string;
}

export type StorageMigration = (previous: unknown) => unknown;

export interface StorageEnvelope<T> {
  schemaVersion: number;
  value: T;
}

function getStorage(): Storage | null {
  try {
    if (typeof window === "undefined" || !window.localStorage) return null;
    return window.localStorage;
  } catch {
    return null;
  }
}

export function storageKey(scope: string, installId = INSTALL_ID): string {
  return `ninode-studio:v${STORAGE_VERSION}:${installId}:${scope}`;
}

export function readStored<T>(
  scope: string,
  options: {
    installId?: string;
    schemaVersion?: number;
    migrations?: Record<number, StorageMigration>;
    onFailure?: (failure: StorageFailure) => void;
  } = {},
): T | null {
  const storage = getStorage();
  if (!storage) return null;
  const key = storageKey(scope, options.installId);
  const targetVersion = options.schemaVersion ?? STORAGE_VERSION;
  try {
    const raw = storage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StorageEnvelope<T>> & Record<string, unknown>;
    if (
      parsed &&
      typeof parsed === "object" &&
      typeof parsed.schemaVersion === "number" &&
      "value" in parsed
    ) {
      if (parsed.schemaVersion === targetVersion) return parsed.value as T;
      if (parsed.schemaVersion < targetVersion && options.migrations) {
        // Keep the previous blob as a backup before migrating forward.
        try {
          storage.setItem(`${key}:backup:v${parsed.schemaVersion}`, raw);
        } catch {
          // Best-effort backup; proceed with migration notice if write fails below.
        }
        let current: unknown = parsed.value;
        for (let v = parsed.schemaVersion; v < targetVersion; v++) {
          const migrate = options.migrations[v];
          if (!migrate) return null;
          current = migrate(current);
        }
        writeStored(scope, current as T, options);
        return current as T;
      }
      return null;
    }
    return parsed as unknown as T;
  } catch (error) {
    options.onFailure?.({
      scope,
      message: error instanceof Error ? error.message : "Could not read browser storage.",
    });
    return null;
  }
}

export function writeStored<T>(
  scope: string,
  value: T,
  options: {
    installId?: string;
    schemaVersion?: number;
    onFailure?: (failure: StorageFailure) => void;
  } = {},
): boolean {
  const storage = getStorage();
  if (!storage) return false;
  const key = storageKey(scope, options.installId);
  const envelope: StorageEnvelope<T> = {
    schemaVersion: options.schemaVersion ?? STORAGE_VERSION,
    value,
  };
  let serialized = "";
  try {
    serialized = JSON.stringify(envelope);
    storage.setItem(key, serialized);
    return true;
  } catch (error) {
    options.onFailure?.({
      scope,
      message: error instanceof Error ? error.message : "Could not save to browser storage.",
      exportJson: serialized || safeJson(value),
    });
    return false;
  }
}

export function removeStored(scope: string, installId = INSTALL_ID): void {
  const storage = getStorage();
  if (!storage) return;
  try {
    storage.removeItem(storageKey(scope, installId));
  } catch {
    // Ignore storage removal errors on restricted origins.
  }
}

function safeJson(value: unknown): string {
  try {
    return JSON.stringify(value, null, 2);
  } catch {
    return "";
  }
}
