import { publicUrl } from '../../utils/publicUrl';
import type { SyncAccountProgress } from './playerAccounts';

export interface AppBuildInfo {
  version: string;
  commit: string;
  buildTime: string;
}

export const APP_BUILD_INFO: AppBuildInfo = {
  version: typeof __APP_VERSION__ !== 'undefined' ? __APP_VERSION__ : '0.1.0',
  commit: typeof __APP_COMMIT__ !== 'undefined' ? __APP_COMMIT__ : 'dev',
  buildTime: typeof __APP_BUILD_TIME__ !== 'undefined' ? __APP_BUILD_TIME__ : '',
};

export function formatAppVersion(version: string, commit?: string): string {
  const cleanVersion = (version || '0.1.0').replace(/^v/i, '');
  const shortSha = (commit || '').trim().slice(0, 7);
  if (!shortSha || shortSha === 'dev' || shortSha === 'local') {
    return `v${cleanVersion}`;
  }
  return `v${cleanVersion} · ${shortSha}`;
}

export type AppUpdateMode = 'managed' | 'local' | 'web';

export interface UpdateCheckResult {
  mode: AppUpdateMode;
  online: boolean;
  updateAvailable: boolean;
  canApplyUpdate: boolean;
  currentVersion: string;
  currentCommit: string;
  latestVersion?: string;
  latestCommit?: string;
  sizeBytes?: number;
  builtAt?: string;
  checkedAt: number;
}

function extractModuleScriptSrc(html: string): string | null {
  const match = html.match(/<script\b[^>]*type=["']module["'][^>]*src=["']([^"']+)["'][^>]*>/i);
  return match?.[1] ?? null;
}

function getCurrentModuleScriptSrc(): string | null {
  if (typeof document === 'undefined') return null;
  for (const script of Array.from(document.scripts)) {
    if (script.type === 'module' && script.src) {
      try {
        return new URL(script.src, window.location.href).pathname;
      } catch {
        return script.getAttribute('src');
      }
    }
  }
  return null;
}

async function fetchJsonWithTimeout<T>(url: string, timeoutMs: number, init?: RequestInit): Promise<Response> {
  const controller = new AbortController();
  const timer = globalThis.setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, {
      ...init,
      cache: 'no-store',
      signal: controller.signal,
    });
  } finally {
    globalThis.clearTimeout(timer);
  }
}

export async function checkAppUpdate(): Promise<UpdateCheckResult> {
  const checkedAt = Date.now();
  const fallbackBase = {
    currentVersion: APP_BUILD_INFO.version,
    currentCommit: APP_BUILD_INFO.commit,
    checkedAt,
  };

  // 1. Prefer standalone server endpoint (/api/update-check) when running the desktop app.
  try {
    const res = await fetchJsonWithTimeout('/api/update-check', 9000, {
      method: 'GET',
      headers: { Accept: 'application/json' },
    });
    const ct = res.headers.get('content-type') || '';
    if (res.ok && ct.includes('application/json')) {
      const data = (await res.json()) as {
        online?: boolean;
        managed?: boolean;
        updateAvailable?: boolean;
        currentVersion?: string;
        currentCommit?: string;
        latestVersion?: string;
        latestCommit?: string;
        sizeBytes?: number;
        builtAt?: string;
      };
      const managed = Boolean(data.managed);
      const updateAvailable = Boolean(data.updateAvailable);
      return {
        mode: managed ? 'managed' : 'local',
        online: Boolean(data.online),
        updateAvailable,
        canApplyUpdate: managed && updateAvailable,
        currentVersion: data.currentVersion || APP_BUILD_INFO.version,
        currentCommit: data.currentCommit || APP_BUILD_INFO.commit,
        latestVersion: data.latestVersion,
        latestCommit: data.latestCommit,
        sizeBytes: data.sizeBytes,
        builtAt: data.builtAt,
        checkedAt,
      };
    }
  } catch {
    // Fall through to static web check below.
  }

  // 2. Static web fallback (GitHub Pages / Vite dev)
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return {
      ...fallbackBase,
      mode: 'web',
      online: false,
      updateAvailable: false,
      canApplyUpdate: false,
    };
  }

  try {
    const currentSrc = getCurrentModuleScriptSrc();
    if (!currentSrc || currentSrc.includes('/src/main.')) {
      // Dev server HMR handles updates live.
      return {
        ...fallbackBase,
        mode: 'local',
        online: true,
        updateAvailable: false,
        canApplyUpdate: false,
      };
    }

    const res = await fetchJsonWithTimeout(`${publicUrl('index.html')}?_t=${checkedAt}`, 8000, {
      method: 'GET',
      headers: { Accept: 'text/html' },
    });
    if (!res.ok) {
      return {
        ...fallbackBase,
        mode: 'web',
        online: false,
        updateAvailable: false,
        canApplyUpdate: false,
      };
    }
    const html = await res.text();
    const remoteRawSrc = extractModuleScriptSrc(html);
    let remotePath: string | null = null;
    if (remoteRawSrc) {
      try {
        remotePath = new URL(remoteRawSrc, window.location.href).pathname;
      } catch {
        remotePath = remoteRawSrc;
      }
    }
    const updateAvailable = Boolean(remotePath && currentSrc && remotePath !== currentSrc);
    return {
      ...fallbackBase,
      mode: 'web',
      online: true,
      updateAvailable,
      canApplyUpdate: updateAvailable,
    };
  } catch {
    return {
      ...fallbackBase,
      mode: 'web',
      online: false,
      updateAvailable: false,
      canApplyUpdate: false,
    };
  }
}

export async function safeReloadGame(progress: SyncAccountProgress | null): Promise<void> {
  if (progress) {
    const ok = await progress.flush();
    if (!ok) {
      throw new Error(progress.statusMessage || 'Chưa đồng bộ xong tiến trình tài khoản.');
    }
  }
  window.location.reload();
}

function waitMs(ms: number): Promise<void> {
  return new Promise((resolve) => globalThis.setTimeout(resolve, ms));
}

export async function applyAppUpdate(
  progress: SyncAccountProgress | null,
  mode: 'managed' | 'web',
  onStatus?: (message: string) => void
): Promise<void> {
  // Mandatory safety check: persist account progress BEFORE reloading or restarting.
  if (progress) {
    onStatus?.('Đang lưu an toàn tài khoản…');
    const flushed = await progress.flush();
    if (!flushed) {
      throw new Error(progress.statusMessage || 'Chưa thể lưu tài khoản trước khi cập nhật.');
    }
  }

  if (mode === 'web') {
    onStatus?.('Đang tải bản Web mới…');
    window.location.reload();
    return;
  }

  // Managed desktop install: ask standalone server to exit with code 42 so Launcher updates & restarts it.
  onStatus?.('Đang gửi yêu cầu cập nhật tới Launcher…');
  let previousStartedAt: number | undefined;
  try {
    const healthRes = await fetchJsonWithTimeout('/api/health', 3000, {
      method: 'GET',
      headers: { Accept: 'application/json' },
    });
    if (healthRes.ok) {
      const health = (await healthRes.json()) as { startedAt?: number };
      previousStartedAt = health.startedAt;
    }
  } catch {
    // ignore
  }

  const applyRes = await fetchJsonWithTimeout('/api/update-apply', 10000, {
    method: 'POST',
    headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
    body: '{}',
  });
  if (!applyRes.ok) {
    let errText = 'Không thể khởi động cập nhật tự động.';
    try {
      const body = (await applyRes.json()) as { error?: string };
      if (body?.error) errText = body.error;
    } catch {
      // ignore
    }
    throw new Error(errText);
  }
  try {
    const body = (await applyRes.json()) as { startedAt?: number };
    if (typeof body.startedAt === 'number') previousStartedAt = body.startedAt;
  } catch {
    // ignore
  }

  onStatus?.('Launcher đang tải và cài bản mới… (tài khoản được giữ nguyên)');
  const deadline = Date.now() + 120_000;
  let sawRestartGap = false;
  await waitMs(800);

  while (Date.now() < deadline) {
    try {
      const poll = await fetchJsonWithTimeout('/api/health', 2000, {
        method: 'GET',
        headers: { Accept: 'application/json' },
      });
      if (poll.ok) {
        const data = (await poll.json()) as { ok?: boolean; startedAt?: number };
        if (
          data.ok &&
          (sawRestartGap ||
            (typeof previousStartedAt === 'number' &&
              typeof data.startedAt === 'number' &&
              data.startedAt !== previousStartedAt))
        ) {
          onStatus?.('Cập nhật xong! Đang mở lại game…');
          window.location.reload();
          return;
        }
      } else {
        sawRestartGap = true;
      }
    } catch {
      sawRestartGap = true;
    }
    await waitMs(700);
  }

  throw new Error('Quá thời gian chờ Launcher cập nhật. Hãy kiểm tra cửa sổ Launcher hoặc bấm tải lại.');
}
