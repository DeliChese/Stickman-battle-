import type { Locale, TranslationDictionary, TranslationParams } from './types';
import { vi } from './locales/vi';
import { en } from './locales/en';

export const LOCALE_STORAGE_KEY = 'stickman_battle_locale_v1';

export const LOCALE_DICTS: Record<Locale, TranslationDictionary> = {
  vi,
  en,
};

function readInitialLocale(): Locale {
  if (typeof window === 'undefined') return 'vi';
  try {
    const raw = window.localStorage.getItem(LOCALE_STORAGE_KEY);
    return raw === 'en' ? 'en' : 'vi';
  } catch {
    return 'vi';
  }
}

let currentLocale: Locale = readInitialLocale();
const listeners = new Set<() => void>();

export function normalizeLocale(value: unknown): Locale {
  return value === 'en' ? 'en' : 'vi';
}

export function getLocale(): Locale {
  return currentLocale;
}

export function setLocale(next: Locale): void {
  const safe = normalizeLocale(next);
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(LOCALE_STORAGE_KEY, safe);
    } catch {
      // Ignore storage errors
    }
  }
  if (currentLocale === safe) return;
  currentLocale = safe;
  for (const listener of listeners) {
    listener();
  }
}

export function subscribeLocale(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function t(key: string, params?: TranslationParams, localeOverride?: Locale): string {
  const locale = localeOverride ?? currentLocale;
  const template = LOCALE_DICTS[locale]?.[key] ?? vi[key] ?? key;
  if (!params) return template;
  return template.replace(/\{(\w+)\}/g, (_, name: string) => {
    const v = params[name];
    return v === undefined || v === null ? `{${name}}` : String(v);
  });
}
