import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { pvpLocalRelayPlugin } from './server/pvpRelayPlugin.mjs';
import { audioAssetPlugin } from './server/audioAssetPlugin.mjs';

export default defineConfig({
  plugins: [react(), pvpLocalRelayPlugin(), audioAssetPlugin()],
  server: {
    port: 3000,
    host: '0.0.0.0',
    allowedHosts: true,
  },
  preview: {
    port: 3000,
    host: '0.0.0.0',
    allowedHosts: true,
  },
});
