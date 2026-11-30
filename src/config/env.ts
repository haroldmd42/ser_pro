/**
 * Environment configuration module.
 * Uses publishable key by default as recommended by Supabase security best practices.
 */
interface EnvConfig {
  supabaseUrl: string;
  supabaseKey: string;
}

const FALLBACK_URL = 'https://ldbasfdakhnqaigfixdy.supabase.co';
const FALLBACK_PUBLISHABLE_KEY = 'sb_publishable_bSVvJrlf7lML1lkTanr7CQ_383VFQRf';

export const env: EnvConfig = {
  supabaseUrl: import.meta.env.VITE_SUPABASE_URL || FALLBACK_URL,
  supabaseKey:
    import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
    import.meta.env.VITE_SUPABASE_ANON_KEY ||
    FALLBACK_PUBLISHABLE_KEY,
};
