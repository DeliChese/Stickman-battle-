import { getLocale, t, tr, tx } from './i18n';

// Compatibility for existing views. The game has one language and no DOM rewriting.
export function useI18n() {
  return { locale: getLocale(), t, tr, tx };
}
