"use client";

import { useSyncExternalStore } from "react";

const listeners = new Set<() => void>();
const parsedCache = new Map<string, { raw: string | null; value: unknown }>();

function emit() {
  listeners.forEach((l) => l());
}

function subscribe(callback: () => void) {
  listeners.add(callback);
  window.addEventListener("storage", callback);
  return () => {
    listeners.delete(callback);
    window.removeEventListener("storage", callback);
  };
}

function getSnapshot<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    const entry = parsedCache.get(key);
    if (entry && entry.raw === raw) return entry.value as T;
    const value = raw ? (JSON.parse(raw) as T) : fallback;
    parsedCache.set(key, { raw, value });
    return value;
  } catch {
    return fallback;
  }
}

/**
 * React-safe localStorage read (no hydration mismatch, lint-clean).
 * Re-renders subscribers whenever the value is written via writeStorage()
 * or changed in another tab (storage event).
 */
export function useStorageValue<T>(key: string, fallback: T): T {
  const value = useSyncExternalStore(
    subscribe,
    () => getSnapshot(key, fallback),
    () => fallback,
  );
  return value;
}

export function writeStorage<T>(key: string, value: T): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* storage unavailable */
  }
  parsedCache.delete(key);
  emit();
}

export function removeStorage(key: string): void {
  try {
    window.localStorage.removeItem(key);
  } catch {
    /* ignore */
  }
  parsedCache.delete(key);
  emit();
}
