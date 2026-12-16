import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { pvpLocalRelayPlugin } from './server/pvpRelayPlugin.mjs';

export default defineConfig({
  plugins: [react(), pvpLocalRelayPlugin()],
  server: {
    port: 5173,
    host: true,
  },
  preview: {
    port: 5173,
    host: true,
  },
});
