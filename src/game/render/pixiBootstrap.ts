import { Application } from 'pixi.js';

export type PixiRendererBackend = 'webgpu' | 'webgl';

export interface PixiBootstrapResult {
  app: Application;
  backend: PixiRendererBackend;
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
      try {
        gpuApp.destroy(true);
      } catch {
        // Ignore cleanup error if partial init failed
      }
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
