/**
 * Central public base URL configuration for BM Forex Hub (Frontend).
 *
 * Auth redirects (password reset, email confirmation, OAuth, email change)
 * MUST come from this module and NEVER from `window.location.origin`, which
 * breaks if triggered from a preview deployment or stale host.
 */

export const PRODUCTION_FALLBACK_SITE_URL = 'https://bmforexhub.exchange';

export interface SiteUrlOptions {
  envSiteUrl?: string;
  isProd?: boolean;
}

function readEnvSiteUrl(): string {
  try {
    const env = (import.meta as any)?.env;
    if (!env) return '';
    return String(env.VITE_SITE_URL || env.VITE_APP_URL || '').trim();
  } catch {
    return '';
  }
}

function readIsProd(): boolean {
  try {
    const env = (import.meta as any)?.env;
    return Boolean(env?.PROD);
  } catch {
    return false;
  }
}

/**
 * Validates and resolves the canonical public site origin.
 * Throws a clear error if the configured URL is malformed or points to a
 * `vercel.app` / local host in production.
 */
export function resolveSiteUrl(options: SiteUrlOptions = {}): string {
  const isProd = options.isProd ?? readIsProd();
  const raw = (options.envSiteUrl !== undefined ? options.envSiteUrl : readEnvSiteUrl()).trim();
  const candidate = raw || PRODUCTION_FALLBACK_SITE_URL;

  let parsed: URL;
  try {
    parsed = new URL(candidate);
  } catch {
    throw new Error(
      `[SiteUrl Config Error] Invalid public site URL "${candidate}". Set VITE_SITE_URL to a valid https:// origin (e.g. ${PRODUCTION_FALLBACK_SITE_URL}).`
    );
  }

  const hostname = parsed.hostname.toLowerCase();
  const isLocalHost = hostname === 'localhost' || hostname === '127.0.0.1' || hostname === '[::1]';
  const isVercelPreview = hostname === 'vercel.app' || hostname.endsWith('.vercel.app');

  if (parsed.protocol !== 'https:' && !(parsed.protocol === 'http:' && isLocalHost && !isProd)) {
    throw new Error(
      `[SiteUrl Config Error] Public site URL "${candidate}" must use https:// (got ${parsed.protocol}).`
    );
  }

  if (isProd && isVercelPreview) {
    throw new Error(
      `[SiteUrl Config Error] Refusing to use a vercel.app domain ("${parsed.origin}") as the production auth redirect base URL. Set VITE_SITE_URL to ${PRODUCTION_FALLBACK_SITE_URL}.`
    );
  }

  if (isProd && isLocalHost) {
    throw new Error(
      `[SiteUrl Config Error] Refusing to use localhost ("${parsed.origin}") as the production auth redirect base URL. Set VITE_SITE_URL to ${PRODUCTION_FALLBACK_SITE_URL}.`
    );
  }

  return parsed.origin.replace(/\/+$/, '');
}

/**
 * Returns a full canonical redirect URL for Supabase Auth flows
 * (e.g. `/reset-password`, `/auth/confirm`, `/welcome`).
 */
export function getAuthRedirectUrl(path: string, options: SiteUrlOptions = {}): string {
  const base = resolveSiteUrl(options);
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  return `${base}${normalizedPath}`;
}

/**
 * Validated at module startup so misconfigured production builds fail fast.
 */
export const SITE_URL = resolveSiteUrl();
