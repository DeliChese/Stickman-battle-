import { existsSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { normalizePath } from 'vite';

const moduleId = 'virtual:public-sfx';
const resolvedId = `\0${moduleId}`;
const audioExtension = /\.(?:mp3|wav|ogg)$/i;

export function audioAssetPlugin() {
  let sfxDirectory;
  return {
    name: 'stickman-public-sfx',
    configResolved(config) {
      sfxDirectory = config.publicDir ? normalizePath(resolve(config.publicDir, 'audio/sfx')) : null;
    },
    resolveId(id) {
      if (id === moduleId) return resolvedId;
    },
    load(id) {
      if (id !== resolvedId) return;
      const files = sfxDirectory && existsSync(sfxDirectory) ? readdirSync(sfxDirectory, { recursive: true }) : [];
      const urls = files.filter((file) => audioExtension.test(file))
        .map((file) => `/audio/sfx/${normalizePath(file)}`).sort();
      return `export default ${JSON.stringify(urls)};`;
    },
    configureServer(server) {
      const refresh = (path) => {
        if (!sfxDirectory || !normalizePath(path).startsWith(`${sfxDirectory}/`) || !audioExtension.test(path)) return;
        const module = server.moduleGraph.getModuleById(resolvedId);
        if (module) server.moduleGraph.invalidateModule(module);
        server.ws.send({ type: 'full-reload' });
      };
      server.watcher.on('add', refresh).on('unlink', refresh);
    },
  };
}
