import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { ErrorBoundary } from './components/ErrorBoundary';
import PlayerAccountGate from './components/PlayerAccountGate';
import { I18nProvider } from './i18n/I18nProvider';
import { sound } from './game/audio';
import { preloadImpactFlare } from './game/vfx';
import './index.css';
import './components/frontEnd.css';

// Recover once if a cached page tries to load a stale chunk after a rebuild/restart.
window.addEventListener('vite:preloadError', () => {
  try {
    const key = 'stickman_preload_reload_once';
    if (window.sessionStorage.getItem(key)) return;
    window.sessionStorage.setItem(key, '1');
  } catch {
    // Proceed with reload even if sessionStorage is unavailable.
  }
  window.location.reload();
});

try {
  sound.preload();
  void preloadImpactFlare();
} catch (error) {
  console.warn('Startup asset preload skipped:', error);
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>
      <I18nProvider>
        <PlayerAccountGate />
      </I18nProvider>
    </ErrorBoundary>
  </StrictMode>
);
