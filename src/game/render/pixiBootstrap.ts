import { Application, ApplicationOptions } from 'pixi.js';

export type PixiRendererBackend = 'webgpu' | 'webgl' | 'canvas';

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
 * Initializes PixiJS v8 with WebGPU preferred and automatic safe fallback to WebGL,
 * then Canvas2D if hardware/context creation is unavailable in the browser or iframe.
 */
export async function initPixiAppWithFallback(options: Partial<ApplicationOptions>): Promise<PixiBootstrapResult> {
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
  try {
    await glApp.init({
      ...options,
      preference: 'webgl',
      powerPreference: 'high-performance',
    });
    return {
      app: glApp,
      backend: 'webgl',
    };
  } catch {
    destroyPixiAppSafely(glApp);
  }

  const canvasApp = new Application();
  await canvasApp.init({
    ...options,
    preference: 'canvas',
  });
  return {
    app: canvasApp,
    backend: 'canvas',
  };
}
