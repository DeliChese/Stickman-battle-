import { Application } from 'pixi.js';

export type PixiRendererBackend = 'webgpu' | 'webgl';

export interface PixiBootstrapResult {
  app: Application;
  backend: PixiRendererBackend;
}

/**
 * Safely destroys a PixiJS v8 Application without wiping PixiJS's module-level
 * GlobalResourceRegistry (which would null out `Batch.textures` in the shared
 * BatchPool and crash other live PixiJS instances during React StrictMode or
 * modal preview mounts with `Cannot read properties of null (reading 'clear')`).
 */
export function destroyPixiAppSafely(app: Application): void {
  try {
    app.destroy({ removeView: true, releaseGlobalResources: false }, { children: true });
  } catch {
    // Ignore cleanup error if partial init failed
  }
}

/**
 * Initializes PixiJS v8 with WebGPU preferred and automatic safe fallback to WebGL.
 * Ensures zero black-screen failures in browsers/iframes without WebGPU support.
 */
export async function initPixiAppWithFallback(options: {
  resizeTo: HTMLElement;
  background: number;
  backgroundAlpha?: number;
  antialias: boolean;
  resolution: number;
  autoDensity: boolean;
}): Promise<PixiBootstrapResult> {
  const hasWebGpu = typeof navigator !== 'undefined' && 'gpu' in navigator;

  if (hasWebGpu) {
    const gpuApp = new Application();
    try {
      await gpuApp.init({
        ...options,
        preference: 'webgpu',
        powerPreference: 'high-performance',
      });
      const rendererType = (gpuApp.renderer as { type?: number; name?: string })?.name;
      const isWebGpu = typeof rendererType === 'string' && rendererType.toLowerCase().includes('webgpu');
      return {
        app: gpuApp,
        backend: isWebGpu ? 'webgpu' : 'webgl',
      };
    } catch {
      destroyPixiAppSafely(gpuApp);
    }
  }

  const glApp = new Application();
  await glApp.init({
    ...options,
    preference: 'webgl',
    powerPreference: 'high-performance',
  });
  return {
    app: glApp,
    backend: 'webgl',
  };
}
