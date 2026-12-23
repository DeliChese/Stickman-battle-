import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { pvpLocalRelayPlugin } from './server/pvpRelayPlugin.mjs';
import { audioAssetPlugin } from './server/audioAssetPlugin.mjs';
import { playerAccountsPlugin } from './server/playerAccountsPlugin.mjs';

function resolveBasePath(): string {
  const raw = process.env.VITE_BASE_PATH?.trim();
  if (!raw) return '/';
  const withLeading = raw.startsWith('/') ? raw : `/${raw}`;
  return withLeading.endsWith('/') ? withLeading : `${withLeading}/`;
}

export default defineConfig({
  base: resolveBasePath(),
  plugins: [react(), pvpLocalRelayPlugin(), audioAssetPlugin(), playerAccountsPlugin()],
  optimizeDeps: {
    include: ['pixi.js', '@esotericsoftware/spine-pixi-v8', 'gsap', 'lucide-react', 'recharts'],
  },
  server: {
    port: 47200,
    host: '0.0.0.0',
    allowedHosts: true,
    fs: { deny: ['.env', '.env.*', '*.{crt,pem}', '**/.git/**', '**/stickman-accounts.sqlite*'] },
  },
  preview: {
    port: 47200,
    host: '0.0.0.0',
    allowedHosts: true,
  },
});
