import type { Locale, TranslationDictionary, TranslationParams } from './types';
import { vi as baseVi } from './locales/vi';
import { en as baseEn } from './locales/en';
import { uiExtraVi } from './locales/uiExtraVi';
import { uiExtraEn } from './locales/uiExtraEn';
import { localizeText } from './catalogLocalizer';

const offline = !import.meta.env?.PROD && typeof window === 'undefined';

export const FULL_VI_DICT: TranslationDictionary = {
  ...baseVi,
  ...uiExtraVi,
};

export const FULL_EN_DICT: TranslationDictionary = offline ? {
  ...baseEn,
  ...uiExtraEn,
} : {};

export const LOCALE_DICTS: Record<Locale, TranslationDictionary> = {
  vi: FULL_VI_DICT,
  en: FULL_EN_DICT,
};

// The browser always uses the original Vietnamese strings. Keep the old catalog
// API available to offline scripts that audit historical translations.
let currentLocale: Locale = 'vi';

export function getLocale(): Locale {
  return currentLocale;
}

export function setLocale(next: Locale): void {
  if (offline) currentLocale = next;
}

export function t(key: string, params?: TranslationParams, localeOverride?: Locale): string {
  const template = (offline ? LOCALE_DICTS[localeOverride ?? currentLocale]?.[key] : undefined) ?? FULL_VI_DICT[key] ?? key;
  if (!params) return template;
  return template.replace(/\{(\w+)\}/g, (_, name: string) => {
    const v = params[name];
    return v === undefined || v === null ? `{${name}}` : String(v);
  });
}

export function tx(text: string, localeOverride?: Locale): string {
  return offline ? localizeText(text, localeOverride ?? currentLocale) : text;
}

export function tr(viText: string, enText: string, localeOverride?: Locale): string {
  return offline && (localeOverride ?? currentLocale) === 'en' ? enText : viText;
}
