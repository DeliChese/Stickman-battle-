export const DEFAULT_SUPABASE_URL = 'https://ffbplkagixemvbjkffar.supabase.co';
export const DEFAULT_SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_I45-Up-7owWAzU8IJNcHrA_h5gEv0ln';

function readEnv(key: string): string | undefined {
  const env = (import.meta as ImportMeta & { env?: Record<string, string | undefined> }).env;
  const val = env?.[key]?.trim();
  return val || undefined;
}

export const SUPABASE_URL = readEnv('VITE_SUPABASE_URL') ?? DEFAULT_SUPABASE_URL;
export const SUPABASE_PUBLISHABLE_KEY =
  readEnv('VITE_SUPABASE_PUBLISHABLE_KEY') ?? DEFAULT_SUPABASE_PUBLISHABLE_KEY;

export function isSupabaseConfigured(): boolean {
  return Boolean(SUPABASE_URL && SUPABASE_PUBLISHABLE_KEY);
}
