import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import PlayerAccountGate from './components/PlayerAccountGate';
import { sound } from './game/audio';
import { preloadImpactFlare } from './game/vfx';
import './index.css';
import './components/frontEnd.css';

sound.preload();
void preloadImpactFlare();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <PlayerAccountGate />
  </StrictMode>
);
