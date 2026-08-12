import type { QuickFormData } from "./types";
import { removeStorage, useStorageValue, writeStorage } from "./hooks";

export const STORAGE_KEYS = {
  apiKey: "ups.gemini.apiKey",
  model: "ups.gemini.model",
  drafts: "ups.drafts",
  prompts: "ups.savedPrompts",
  chatHistory: "ups.chat.history",
  canvas: "ups.canvas",
};

export const DEFAULT_MODEL = "gemini-1.5-flash";
export const FREE_MODELS = [
  "gemini-1.5-flash",
  "gemini-2.0-flash",
  "gemini-1.5-flash-8b",
  "gemini-1.5-pro",
];

export function loadJSON<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export function saveJSON<T>(key: string, value: T): void {
  if (typeof window === "undefined") return;
  writeStorage(key, value);
}

export function getAPIKey(): string {
  return loadJSON<string>(STORAGE_KEYS.apiKey, "");
}

export function setAPIKey(key: string): void {
  saveJSON(STORAGE_KEYS.apiKey, key);
}

export function getModel(): string {
  return loadJSON<string>(STORAGE_KEYS.model, DEFAULT_MODEL);
}

export function setModel(model: string): void {
  saveJSON(STORAGE_KEYS.model, model);
}

export function getSavedDrafts(): QuickFormData[] {
  return loadJSON<QuickFormData[]>(STORAGE_KEYS.drafts, []);
}

export function saveSavedDrafts(drafts: QuickFormData[]): void {
  saveJSON(STORAGE_KEYS.drafts, drafts);
}

export interface SavedPrompt {
  id: string;
  title: string;
  content: string;
  createdAt: string;
  mode: "quick" | "chat" | "canvas";
  tags?: string[];
}

export function getSavedPrompts(): SavedPrompt[] {
  return loadJSON<SavedPrompt[]>(STORAGE_KEYS.prompts, []);
}

export function saveSavedPrompts(prompts: SavedPrompt[]): void {
  saveJSON(STORAGE_KEYS.prompts, prompts);
}

/** Reactive hooks (rerender when storage changes). */
export function useSavedPrompts(): SavedPrompt[] {
  return useStorageValue<SavedPrompt[]>(STORAGE_KEYS.prompts, []);
}

export function useAPIKey(): string {
  return useStorageValue<string>(STORAGE_KEYS.apiKey, "");
}

export function useModel(): string {
  return useStorageValue<string>(STORAGE_KEYS.model, DEFAULT_MODEL);
}

export function useSavedDrafts(): QuickFormData[] {
  return useStorageValue<QuickFormData[]>(STORAGE_KEYS.drafts, []);
}

/** Wipe every UPS key from localStorage (Settings → Reset). */
export function resetAllData(): void {
  Object.values(STORAGE_KEYS).forEach((k) => removeStorage(k));
}
