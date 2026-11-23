/**
 * Central public base URL configuration for BM Forex Hub (Backend).
 *
 * Resolves from validated environment variables (`APP_URL`, `NEXT_PUBLIC_SITE_URL`,
 * `FRONTEND_URL`) with a safe production fallback to https://bmforexhub.exchange.
 * Rejects `vercel.app` and localhost origins in production.
 */

export const PRODUCTION_FALLBACK_SITE_URL = 'https://bmforexhub.exchange';

export interface BackendSiteUrlOptions {
  env?: Record<string, string | undefined>;
  nodeEnv?: string;
}

export function resolveSiteUrl(options: BackendSiteUrlOptions = {}): string {
  const env = options.env ?? process.env;
  const nodeEnv = (options.nodeEnv ?? env.NODE_ENV ?? '').toLowerCase();
  const isProd = nodeEnv === 'production' || Boolean(env.VERCEL_ENV === 'production');

  const raw = (
    env.APP_URL ||
    env.NEXT_PUBLIC_SITE_URL ||
    env.FRONTEND_URL ||
    ''
  ).trim();

  const candidate = raw || PRODUCTION_FALLBACK_SITE_URL;

  let parsed: URL;
  try {
    parsed = new URL(candidate);
  } catch {
    throw new Error(
      `[SiteUrl Config Error] Invalid APP_URL "${candidate}". Set APP_URL to a valid https:// origin (e.g. ${PRODUCTION_FALLBACK_SITE_URL}).`
    );
  }

  const hostname = parsed.hostname.toLowerCase();
  const isLocalHost = hostname === 'localhost' || hostname === '127.0.0.1' || hostname === '[::1]';
  const isVercelPreview = hostname === 'vercel.app' || hostname.endsWith('.vercel.app');

  if (parsed.protocol !== 'https:' && !(parsed.protocol === 'http:' && isLocalHost && !isProd)) {
    throw new Error(
      `[SiteUrl Config Error] APP_URL "${candidate}" must use https:// (got ${parsed.protocol}).`
    );
  }

  if (isProd && isVercelPreview) {
    throw new Error(
      `[SiteUrl Config Error] Refusing to use a vercel.app domain ("${parsed.origin}") as APP_URL in production. Set APP_URL to ${PRODUCTION_FALLBACK_SITE_URL}.`
    );
  }

  if (isProd && isLocalHost) {
    throw new Error(
      `[SiteUrl Config Error] Refusing to use localhost ("${parsed.origin}") as APP_URL in production. Set APP_URL to ${PRODUCTION_FALLBACK_SITE_URL}.`
    );
  }

  return parsed.origin.replace(/\/+$/, '');
}

export function getSiteUrl(options: BackendSiteUrlOptions = {}): string {
  return resolveSiteUrl(options);
}

export function getAuthRedirectUrl(path: string, options: BackendSiteUrlOptions = {}): string {
  const base = resolveSiteUrl(options);
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  return `${base}${normalizedPath}`;
}

// Validate at startup so production misconfiguration surfaces immediately.
export const SITE_URL = resolveSiteUrl();
