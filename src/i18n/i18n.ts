import type { Locale, TranslationDictionary, TranslationParams } from './types';
import { vi as baseVi } from './locales/vi';
import { en as baseEn } from './locales/en';
import { uiExtraVi } from './locales/uiExtraVi';
import { uiExtraEn } from './locales/uiExtraEn';
import { localizeText } from './catalogLocalizer';

export const LOCALE_STORAGE_KEY = 'stickman_battle_locale_v1';

export const FULL_VI_DICT: TranslationDictionary = {
  ...baseVi,
  ...uiExtraVi,
};

export const FULL_EN_DICT: TranslationDictionary = {
  ...baseEn,
  ...uiExtraEn,
};

export const LOCALE_DICTS: Record<Locale, TranslationDictionary> = {
  vi: FULL_VI_DICT,
  en: FULL_EN_DICT,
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
  const template = LOCALE_DICTS[locale]?.[key] ?? FULL_VI_DICT[key] ?? key;
  if (!params) return template;
  return template.replace(/\{(\w+)\}/g, (_, name: string) => {
    const v = params[name];
    return v === undefined || v === null ? `{${name}}` : String(v);
  });
}

/**
 * Translates any catalog, combat callout, or dynamic Vietnamese string into the active locale.
 * Returns input untouched in O(1) when active locale is 'vi'.
 */
export function tx(text: string, localeOverride?: Locale): string {
  const locale = localeOverride ?? currentLocale;
  return localizeText(text, locale);
}

/**
 * Inline bilingual selector for components needing bespoke Vietnamese & English variants.
 */
export function tr(viText: string, enText: string, localeOverride?: Locale): string {
  return (localeOverride ?? currentLocale) === 'en' ? enText : viText;
}
