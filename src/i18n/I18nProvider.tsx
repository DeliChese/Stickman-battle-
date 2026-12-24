import { useCallback, useEffect, useSyncExternalStore, type ReactNode } from 'react';
import {
  getLocale,
  setLocale as setGlobalLocale,
  subscribeLocale,
  t as translate,
  tx as translateText,
  tr as selectBilingual,
} from './i18n';
import { hasVietnameseDiacritics, localizeText } from './catalogLocalizer';
import type { Locale, TranslationParams } from './types';

const SKIP_TAGS = new Set(['SCRIPT', 'STYLE', 'TEXTAREA', 'INPUT', 'CODE', 'PRE']);
const ATTRS_TO_LOCALIZE = ['title', 'aria-label', 'placeholder'] as const;

const originalTextNodes = new WeakMap<Text, string>();
const originalAttrValues = new WeakMap<Element, Map<string, string>>();

function shouldSkipElement(el: Element | null): boolean {
  let cur: Element | null = el;
  while (cur) {
    if (SKIP_TAGS.has(cur.tagName) || cur.getAttribute('data-i18n-ignore') === 'true') {
      return true;
    }
    cur = cur.parentElement;
  }
  return false;
}

function applyLocaleToTextNode(node: Text, locale: Locale): void {
  if (shouldSkipElement(node.parentElement)) return;
  const current = node.nodeValue ?? '';
  if (locale === 'en') {
    if (hasVietnameseDiacritics(current)) {
      originalTextNodes.set(node, current);
      const translated = localizeText(current, 'en');
      if (translated !== current) {
        node.nodeValue = translated;
      }
    }
  } else {
    const orig = originalTextNodes.get(node);
    if (orig !== undefined && current !== orig) {
      node.nodeValue = orig;
    }
  }
}

function applyLocaleToElementAttrs(el: Element, locale: Locale): void {
  if (shouldSkipElement(el)) return;
  for (const attr of ATTRS_TO_LOCALIZE) {
    const val = el.getAttribute(attr);
    if (val === null) continue;
    if (locale === 'en') {
      if (hasVietnameseDiacritics(val)) {
        let map = originalAttrValues.get(el);
        if (!map) {
          map = new Map<string, string>();
          originalAttrValues.set(el, map);
        }
        map.set(attr, val);
        const translated = localizeText(val, 'en');
        if (translated !== val) {
          el.setAttribute(attr, translated);
        }
      }
    } else {
      const orig = originalAttrValues.get(el)?.get(attr);
      if (orig !== undefined && val !== orig) {
        el.setAttribute(attr, orig);
      }
    }
  }
}

function walkAndLocalizeTree(root: Node, locale: Locale): void {
  if (root.nodeType === Node.TEXT_NODE) {
    applyLocaleToTextNode(root as Text, locale);
    return;
  }
  if (root.nodeType !== Node.ELEMENT_NODE && root.nodeType !== Node.DOCUMENT_NODE) return;
  if (root.nodeType === Node.ELEMENT_NODE) {
    const el = root as Element;
    if (shouldSkipElement(el)) return;
    applyLocaleToElementAttrs(el, locale);
  }
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT);
  let cur: Node | null = walker.nextNode();
  while (cur) {
    if (cur.nodeType === Node.TEXT_NODE) {
      applyLocaleToTextNode(cur as Text, locale);
    } else if (cur.nodeType === Node.ELEMENT_NODE) {
      applyLocaleToElementAttrs(cur as Element, locale);
    }
    cur = walker.nextNode();
  }
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const locale = useSyncExternalStore<Locale>(subscribeLocale, getLocale, (): Locale => 'vi');

  useEffect(() => {
    if (typeof document === 'undefined') return;
    document.documentElement.lang = locale;
    const rootEl = document.getElementById('root') ?? document.body;
    if (!rootEl) return;

    walkAndLocalizeTree(rootEl, locale);

    if (locale !== 'en') return;

    let syncing = false;
    const observer = new MutationObserver((mutations) => {
      if (syncing) return;
      syncing = true;
      try {
        for (const m of mutations) {
          if (m.type === 'characterData' && m.target.nodeType === Node.TEXT_NODE) {
            applyLocaleToTextNode(m.target as Text, 'en');
          } else if (m.type === 'attributes' && m.target.nodeType === Node.ELEMENT_NODE) {
            applyLocaleToElementAttrs(m.target as Element, 'en');
          } else if (m.type === 'childList') {
            for (const added of m.addedNodes) {
              walkAndLocalizeTree(added, 'en');
            }
          }
        }
      } finally {
        syncing = false;
      }
    });

    observer.observe(rootEl, {
      subtree: true,
      childList: true,
      characterData: true,
      attributes: true,
      attributeFilter: [...ATTRS_TO_LOCALIZE],
    });

    return () => observer.disconnect();
  }, [locale]);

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

  const tx = useCallback(
    (text: string) => translateText(text, locale),
    [locale]
  );

  const tr = useCallback(
    (viText: string, enText: string) => selectBilingual(viText, enText, locale),
    [locale]
  );

  return { locale, setLocale, toggleLocale, t, tx, tr };
}
