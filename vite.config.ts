import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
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

function readBuildVersion(): string {
  try {
    const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8'));
    return String(pkg.version || '0.1.0');
  } catch {
    return '0.1.0';
  }
}

function readBuildCommit(): string {
  const envSha = process.env.GITHUB_SHA?.trim();
  if (envSha) return envSha.slice(0, 7);
  try {
    return execFileSync('git', ['rev-parse', '--short=7', 'HEAD'], { encoding: 'utf8' }).trim() || 'dev';
  } catch {
    return 'dev';
  }
}

const appVersion = readBuildVersion();
const appCommit = readBuildCommit();
const appBuildTime = new Date().toISOString();

export default defineConfig({
  base: resolveBasePath(),
  define: {
    __APP_VERSION__: JSON.stringify(appVersion),
    __APP_COMMIT__: JSON.stringify(appCommit),
    __APP_BUILD_TIME__: JSON.stringify(appBuildTime),
  },
  plugins: [react(), pvpLocalRelayPlugin(), audioAssetPlugin(), playerAccountsPlugin()],
  optimizeDeps: {
    include: ['pixi.js', '@esotericsoftware/spine-pixi-v8', 'gsap', 'lucide-react', 'recharts'],
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes('node_modules')) return;
          if (id.includes('pixi.js') || id.includes('@esotericsoftware/spine-pixi-v8')) return 'vendor-pixi';
          if (id.includes('recharts') || id.includes('d3-')) return 'vendor-charts';
          if (id.includes('@supabase/')) return 'vendor-supabase';
          if (id.includes('react-dom') || id.includes('/react/') || id.includes('\\react\\')) return 'vendor-react';
          if (id.includes('lucide-react') || id.includes('gsap')) return 'vendor-ui';
        },
      },
    },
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
