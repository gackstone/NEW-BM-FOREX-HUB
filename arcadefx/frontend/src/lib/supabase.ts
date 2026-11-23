import { createClient } from '@supabase/supabase-js';

const CANONICAL_SUPABASE_URL = 'https://rmnudqejyrrklltodiaf.supabase.co';
const CANONICAL_SUPABASE_ANON = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InJtbnVkcWVqeXJya2xsdG9kaWFmIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTAzNTQyOTYsImV4cCI6MjEwNTkzMDI5Nn0.2Tg6KzAFA7gnQ09tQPhz_lES4X5by09-n3G1PePXId8';

const rawUrl = (import.meta.env.VITE_SUPABASE_URL || '').trim();
const rawKey = (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || import.meta.env.VITE_SUPABASE_ANON_KEY || '').trim();

export const supabaseUrl = (rawUrl && rawUrl.startsWith('https://')) ? rawUrl : CANONICAL_SUPABASE_URL;
export const supabaseKey = (rawKey && (rawKey.startsWith('sb_publishable_') || rawKey.startsWith('eyJ'))) ? rawKey : CANONICAL_SUPABASE_ANON;

// Safety assertion: Ensure client is not initialized with undefined or malformed keys
if (!supabaseUrl.startsWith('https://')) {
  throw new Error(`[Supabase Fatal] Invalid Supabase URL format: ${supabaseUrl}`);
}

if (!supabaseKey || supabaseKey.length < 20) {
  throw new Error('[Supabase Fatal] Missing or truncated Supabase public API key.');
}

function decodeJwtPayloadUnsafe(token: string): Record<string, any> | null {
  try {
    if (!token || !token.startsWith('eyJ')) return null;
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64 + '='.repeat((4 - (base64.length % 4)) % 4);
    return JSON.parse(atob(padded));
  } catch {
    return null;
  }
}

export const currentProjectRef = supabaseUrl.replace('https://', '').split('.')[0];

// Guard against mismatched project ref or accidental service_role exposure in browser env
const keyClaims = decodeJwtPayloadUnsafe(supabaseKey);
if (keyClaims) {
  if (keyClaims.role === 'service_role') {
    throw new Error('[Supabase Fatal] Refusing to initialize browser client with a service_role key.');
  }
  if (keyClaims.ref && currentProjectRef && keyClaims.ref !== currentProjectRef) {
    throw new Error(
      `[Supabase Fatal] Supabase key project ref (${keyClaims.ref}) does not match URL ref (${currentProjectRef}).`
    );
  }
}

const SUPABASE_STORAGE_KEY = 'alpha_coach_supabase_auth_token';

/**
 * One-time safe migration after Supabase project transfer:
 * Clears ONLY cached auth sessions whose JWT issuer/ref belongs to a different Supabase project,
 * leaving theme preferences, chart workspace, and all other localStorage data intact.
 */
function clearStaleProjectSessions(expectedRef: string): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    const keysToInspect: string[] = [SUPABASE_STORAGE_KEY];
    for (let i = 0; i < window.localStorage.length; i++) {
      const k = window.localStorage.key(i);
      if (k && /^sb-[a-z0-9]+-auth-token$/i.test(k) && !keysToInspect.includes(k)) {
        keysToInspect.push(k);
      }
    }

    for (const key of keysToInspect) {
      const raw = window.localStorage.getItem(key);
      if (!raw) continue;

      // Remove old-ref sb-<oldRef>-auth-token keys immediately
      const sbKeyMatch = key.match(/^sb-([a-z0-9]+)-auth-token$/i);
      if (sbKeyMatch && sbKeyMatch[1] !== expectedRef) {
        window.localStorage.removeItem(key);
        continue;
      }

      // Inspect stored session JWT issuer/ref
      try {
        const parsed = JSON.parse(raw);
        const accessToken = parsed?.access_token || parsed?.currentSession?.access_token;
        if (typeof accessToken === 'string') {
          const payload = decodeJwtPayloadUnsafe(accessToken);
          const iss = String(payload?.iss || '');
          const tokenRef = payload?.ref || (iss.match(/https:\/\/([a-z0-9]+)\.supabase\.co/i)?.[1] ?? null);
          if (tokenRef && tokenRef !== expectedRef) {
            window.localStorage.removeItem(key);
            window.sessionStorage?.setItem('bm_auth_session_migrated', '1');
          }
        }
      } catch {
        // Ignore non-JSON values
      }
    }
  } catch {
    // Storage access blocked (private browsing, etc.)
  }
}

clearStaleProjectSessions(currentProjectRef);

/**
 * Returns safe diagnostics for browser Supabase client without revealing secret values.
 */
export function getSupabaseBrowserDiagnostics() {
  const isPublishable = supabaseKey.startsWith('sb_publishable_');
  const isAnonJwt = supabaseKey.startsWith('eyJ');

  return {
    supabaseUrl,
    projectRef: currentProjectRef,
    browserKeyConfigured: Boolean(supabaseKey),
    browserKeyType: isPublishable ? 'publishable' : (isAnonJwt ? 'anon_jwt' : 'custom'),
    browserKeyLength: supabaseKey.length
  };
}

/**
 * Canonical browser Supabase client.
 * Single instance across the application lifecycle.
 */
export const supabase = createClient(supabaseUrl, supabaseKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    storageKey: SUPABASE_STORAGE_KEY
  }
});

export default supabase;
