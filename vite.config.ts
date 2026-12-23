import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { pvpLocalRelayPlugin } from './server/pvpRelayPlugin.mjs';
import { audioAssetPlugin } from './server/audioAssetPlugin.mjs';
import { playerAccountsPlugin } from './server/playerAccountsPlugin.mjs';

export default defineConfig({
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
