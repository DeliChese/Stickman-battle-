export function publicUrl(relativePath: string): string {
  const base = (import.meta as ImportMeta & { env?: { BASE_URL?: string } }).env?.BASE_URL || '/';
  const normalizedBase = base.endsWith('/') ? base : `${base}/`;
  const clean = relativePath.replace(/^\/+/, '');
  return `${normalizedBase}${clean}`;
}
