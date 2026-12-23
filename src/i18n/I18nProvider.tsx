import { useCallback, useSyncExternalStore, type ReactNode } from 'react';
import { getLocale, setLocale as setGlobalLocale, subscribeLocale, t as translate } from './i18n';
import type { Locale, TranslationParams } from './types';

export function I18nProvider({ children }: { children: ReactNode }) {
  useSyncExternalStore<Locale>(subscribeLocale, getLocale, (): Locale => 'vi');
  return <>{children}</>;
}

export function useI18n() {
  const locale = useSyncExternalStore<Locale>(subscribeLocale, getLocale, (): Locale => 'vi');

  const setLocale = useCallback((next: Locale) => {
    setGlobalLocale(next);
  }, []);

  const toggleLocale = useCallback(() => {
    setGlobalLocale(getLocale() === 'vi' ? 'en' : 'vi');
  }, []);

  const t = useCallback(
    (key: string, params?: TranslationParams) => translate(key, params, locale),
    [locale]
  );

  return { locale, setLocale, toggleLocale, t };
}
