import type { CalculationRecord } from "./epley";

export const HISTORY_STORAGE_KEY = "ironcalc:history:v1";
export const MAX_HISTORY_RECORDS = 15;

const EMPTY_RECORDS: CalculationRecord[] = [];
const listeners = new Set<() => void>();

let cachedRaw: string | null | undefined = undefined;
let cachedRecords: CalculationRecord[] = EMPTY_RECORDS;

function isValidRecord(value: unknown): value is CalculationRecord {
  if (!value || typeof value !== "object") {
    return false;
  }
  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate.id === "string" &&
    candidate.id.length > 0 &&
    typeof candidate.exercise === "string" &&
    candidate.exercise.length > 0 &&
    typeof candidate.weightKg === "number" &&
    Number.isFinite(candidate.weightKg) &&
    candidate.weightKg > 0 &&
    typeof candidate.reps === "number" &&
    Number.isInteger(candidate.reps) &&
    candidate.reps > 0 &&
    typeof candidate.estimated1RM === "number" &&
    Number.isFinite(candidate.estimated1RM) &&
    candidate.estimated1RM > 0 &&
    typeof candidate.createdAt === "string"
  );
}

function notifyListeners(): void {
  listeners.forEach((listener) => listener());
}

export function getServerHistorySnapshot(): CalculationRecord[] {
  return EMPTY_RECORDS;
}

export function loadHistory(): CalculationRecord[] {
  if (typeof window === "undefined") {
    return EMPTY_RECORDS;
  }

  try {
    const raw = window.localStorage.getItem(HISTORY_STORAGE_KEY);
    if (raw === cachedRaw) {
      return cachedRecords;
    }

    cachedRaw = raw;
    if (!raw) {
      cachedRecords = EMPTY_RECORDS;
      return cachedRecords;
    }

    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      cachedRecords = EMPTY_RECORDS;
      return cachedRecords;
    }

    const valid = parsed.filter(isValidRecord).slice(0, MAX_HISTORY_RECORDS);
    cachedRecords = valid.length > 0 ? valid : EMPTY_RECORDS;
    return cachedRecords;
  } catch {
    cachedRaw = null;
    cachedRecords = EMPTY_RECORDS;
    return cachedRecords;
  }
}

export function subscribeHistory(listener: () => void): () => void {
  listeners.add(listener);

  const handleStorageEvent = (event: StorageEvent) => {
    if (event.key === null || event.key === HISTORY_STORAGE_KEY) {
      cachedRaw = undefined;
      listener();
    }
  };

  if (typeof window !== "undefined") {
    window.addEventListener("storage", handleStorageEvent);
  }

  return () => {
    listeners.delete(listener);
    if (typeof window !== "undefined") {
      window.removeEventListener("storage", handleStorageEvent);
    }
  };
}

export function saveHistory(records: CalculationRecord[]): void {
  const trimmed = records.slice(0, MAX_HISTORY_RECORDS);
  const serialized = JSON.stringify(trimmed);
  cachedRaw = serialized;
  cachedRecords = trimmed.length > 0 ? trimmed : EMPTY_RECORDS;

  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(HISTORY_STORAGE_KEY, serialized);
    } catch {
      // Ignora falhas de cota ou modo privado sem quebrar a experiência.
    }
  }

  notifyListeners();
}

export function prependHistoryRecord(
  existing: CalculationRecord[],
  record: CalculationRecord,
): CalculationRecord[] {
  return [record, ...existing].slice(0, MAX_HISTORY_RECORDS);
}

export function removeHistoryRecordById(
  existing: CalculationRecord[],
  id: string,
): CalculationRecord[] {
  return existing.filter((item) => item.id !== id);
}

export function clearHistoryStorage(): void {
  cachedRaw = null;
  cachedRecords = EMPTY_RECORDS;

  if (typeof window !== "undefined") {
    try {
      window.localStorage.removeItem(HISTORY_STORAGE_KEY);
    } catch {
      // Fallback silencioso se o storage estiver indisponível.
    }
  }

  notifyListeners();
}
