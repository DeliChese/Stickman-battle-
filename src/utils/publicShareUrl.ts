export const DEFAULT_PUBLIC_WEB_URL = 'https://delichese.github.io/Stickman-battle-/';
export const DEFAULT_CLIENT_INSTALL_URL =
  'https://github.com/DeliChese/Stickman-battle-/releases/download/client-latest/StickmanBattle-Launcher.zip';

export type InviteQueryKind = 'pvp_online' | 'coop_online' | 'room';

export interface ParsedInviteLink {
  kind: InviteQueryKind;
  roomId: string;
}

function readEnv(key: string): string | undefined {
  const env = (import.meta as ImportMeta & { env?: Record<string, string | undefined> }).env;
  const val = env?.[key]?.trim();
  return val || undefined;
}

function ensureTrailingSlash(url: string): string {
  return url.endsWith('/') ? url : `${url}/`;
}

function normalizeBasePath(basePath?: string): string {
  const raw = (basePath ?? readEnv('BASE_URL') ?? '/').trim();
  if (!raw || raw === '.' || raw === './') return '/';
  const withLead = raw.startsWith('/') ? raw : `/${raw}`;
  return withLead.endsWith('/') ? withLead : `${withLead}/`;
}

export function isLocalOrPrivateHost(hostname: string): boolean {
  const host = hostname.trim().toLowerCase();
  if (!host) return true;
  if (
    host === 'localhost' ||
    host === '127.0.0.1' ||
    host === '0.0.0.0' ||
    host === '::1' ||
    host === '[::1]' ||
    host.endsWith('.localhost') ||
    host.endsWith('.local')
  ) {
    return true;
  }
  const ipv4 = host.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (!ipv4) return false;
  const a = Number(ipv4[1]);
  const b = Number(ipv4[2]);
  if (a === 10 || a === 127) return true;
  if (a === 192 && b === 168) return true;
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 169 && b === 254) return true;
  return false;
}

/**
 * Resolves a public HTTPS web base URL that works across different networks
 * even when the sender is running the installed desktop app (`stickman.localhost:47200`)
 * or a subpath deploy (GitHub Pages `/Stickman-battle-/`).
 */
export function resolvePublicWebBaseUrl(options?: {
  origin?: string;
  hostname?: string;
  protocol?: string;
  basePath?: string;
  configuredWebUrl?: string;
}): string {
  const configured = options?.configuredWebUrl ?? readEnv('VITE_PUBLIC_WEB_URL');
  if (configured) {
    return ensureTrailingSlash(configured);
  }

  const origin =
    options?.origin ?? (typeof window !== 'undefined' ? window.location.origin : '');
  const hostname =
    options?.hostname ?? (typeof window !== 'undefined' ? window.location.hostname : '');
  const protocol =
    options?.protocol ?? (typeof window !== 'undefined' ? window.location.protocol : '');

  if (
    origin &&
    (protocol === 'https:' || protocol === 'http:') &&
    !isLocalOrPrivateHost(hostname)
  ) {
    return ensureTrailingSlash(`${origin}${normalizeBasePath(options?.basePath)}`);
  }

  return ensureTrailingSlash(DEFAULT_PUBLIC_WEB_URL);
}

export function getClientInstallUrl(): string {
  return readEnv('VITE_CLIENT_INSTALL_URL') ?? DEFAULT_CLIENT_INSTALL_URL;
}

export function isRunningDesktopLocalHost(): boolean {
  if (typeof window === 'undefined') return false;
  return isLocalOrPrivateHost(window.location.hostname);
}

/**
 * Builds a shareable invite URL:
 * - `pvp_online` / `coop_online`: always uses a public HTTPS URL (cross-network, zero-install Web).
 * - `room`: uses the provided LAN IP/origin for same-Wi-Fi LAN rooms.
 */
export function buildOnlineShareUrl(
  kind: InviteQueryKind,
  roomId: string,
  options?: {
    lanIp?: string;
    lanPort?: number;
    origin?: string;
    hostname?: string;
    protocol?: string;
    basePath?: string;
    configuredWebUrl?: string;
  }
): string {
  const cleanRoom = roomId.trim().toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
  if (!cleanRoom) return resolvePublicWebBaseUrl(options);

  if (kind === 'room') {
    if (options?.lanIp) {
      const port = options.lanPort || 47200;
      return `http://${options.lanIp}:${port}/?room=${encodeURIComponent(cleanRoom)}`;
    }
    const base = resolvePublicWebBaseUrl(options);
    return `${base}?room=${encodeURIComponent(cleanRoom)}`;
  }

  const base = resolvePublicWebBaseUrl(options);
  return `${base}?${kind}=${encodeURIComponent(cleanRoom)}`;
}

export function parseInviteFromSearch(search: string): ParsedInviteLink | null {
  try {
    const params = new URLSearchParams(search);
    const pvpOnline = (params.get('pvp_online') ?? '').trim().toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
    if (pvpOnline) return { kind: 'pvp_online', roomId: pvpOnline };
    const coopOnline = (params.get('coop_online') ?? '').trim().toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
    if (coopOnline) return { kind: 'coop_online', roomId: coopOnline };
    const lanRoom = (params.get('room') ?? '').trim().toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
    if (lanRoom) return { kind: 'room', roomId: lanRoom };
  } catch {
    // ignore malformed query strings
  }
  return null;
}

export function stripInviteParamsFromUrl(): void {
  if (typeof window === 'undefined' || !window.history?.replaceState) return;
  try {
    const url = new URL(window.location.href);
    let changed = false;
    for (const key of ['pvp_online', 'coop_online', 'room']) {
      if (url.searchParams.has(key)) {
        url.searchParams.delete(key);
        changed = true;
      }
    }
    if (changed) {
      const next = `${url.pathname}${url.search}${url.hash}`;
      window.history.replaceState(window.history.state, '', next);
    }
  } catch {
    // ignore
  }
}
