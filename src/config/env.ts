/**
 * Environment configuration module.
 * Uses a Supabase Publishable Key (`sb_publishable_...`), which is safe by design
 * for public browser clients (including GitHub Pages) when paired with strict Row-Level Security (RLS).
 * Explicitly blocks secret / service_role keys from ever being used in the frontend bundle.
 */
interface EnvConfig {
  supabaseUrl: string;
  supabaseKey: string;
}

const FALLBACK_URL = 'https://ldbasfdakhnqaigfixdy.supabase.co';
const FALLBACK_PUBLISHABLE_KEY =
  'sb_publishable_bSVvJrlf7lML1lkTanr7CQ_383VFQRf';

function isPrivilegedSupabaseKey(key: string): boolean {
  const trimmed = key.trim();
  if (trimmed.startsWith('sb_secret_')) {
    return true;
  }
  // Check legacy JWT keys for service_role claim
  const parts = trimmed.split('.');
  if (parts.length === 3) {
    try {
      const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
      const payload = JSON.parse(atob(base64)) as { role?: string };
      if (payload.role === 'service_role') {
        return true;
      }
    } catch {
      // Not a standard JSON JWT payload
    }
  }
  return false;
}

const resolvedUrl = (
  import.meta.env.VITE_SUPABASE_URL || FALLBACK_URL
).trim();

const resolvedKey = (
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
  import.meta.env.VITE_SUPABASE_ANON_KEY ||
  FALLBACK_PUBLISHABLE_KEY
).trim();

if (!resolvedUrl.startsWith('https://')) {
  throw new Error(
    '[Seguridad] VITE_SUPABASE_URL debe utilizar una conexión segura HTTPS.'
  );
}

if (isPrivilegedSupabaseKey(resolvedKey)) {
  throw new Error(
    '[Seguridad Crítica] Se detectó una llave secreta (sb_secret_ / service_role) en el cliente. Usa únicamente VITE_SUPABASE_PUBLISHABLE_KEY.'
  );
}

export const env: EnvConfig = {
  supabaseUrl: resolvedUrl,
  supabaseKey: resolvedKey,
};
