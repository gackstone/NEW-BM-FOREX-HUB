/**
 * Pure URL-parsing, validation, and error-mapping helpers for Supabase
 * password recovery & auth confirmation links.
 *
 * Supports:
 *   1. Prefetch-safe token_hash links: ?token_hash=...&type=recovery(&next=/reset-password)
 *   2. PKCE code links:               ?code=...
 *   3. Legacy hash-fragment links:    #access_token=...&refresh_token=...&type=recovery
 *   4. Error redirects in query/hash: ?error=...&error_code=otp_expired or #error=...
 */

export type AuthCallbackKind =
  | 'error'
  | 'token_hash'
  | 'pkce_code'
  | 'hash_tokens'
  | 'none';

export interface ParsedAuthCallback {
  kind: AuthCallbackKind;
  tokenHash: string | null;
  code: string | null;
  type: string | null;
  next: string | null;
  accessToken: string | null;
  refreshToken: string | null;
  error: string | null;
  errorCode: string | null;
  errorDescription: string | null;
}

export function parseAuthCallbackParams(search: string, hash: string): ParsedAuthCallback {
  const queryParams = new URLSearchParams(search.startsWith('?') ? search.slice(1) : search);
  const hashParams = new URLSearchParams(hash.startsWith('#') ? hash.slice(1) : hash);

  const getParam = (key: string): string | null => {
    const q = queryParams.get(key);
    if (q !== null && q.trim() !== '') return q.trim();
    const h = hashParams.get(key);
    if (h !== null && h.trim() !== '') return h.trim();
    return null;
  };

  const error = getParam('error');
  const errorCode = getParam('error_code');
  const errorDescription = getParam('error_description');

  const tokenHash = getParam('token_hash');
  const code = getParam('code');
  const type = getParam('type');
  const next = getParam('next');
  const accessToken = hashParams.get('access_token')?.trim() || null;
  const refreshToken = hashParams.get('refresh_token')?.trim() || null;

  let kind: AuthCallbackKind = 'none';
  if (error || errorCode) {
    kind = 'error';
  } else if (tokenHash) {
    kind = 'token_hash';
  } else if (code) {
    kind = 'pkce_code';
  } else if (accessToken) {
    kind = 'hash_tokens';
  }

  return {
    kind,
    tokenHash,
    code,
    type,
    next,
    accessToken,
    refreshToken,
    error,
    errorCode,
    errorDescription,
  };
}

/**
 * Ensures any `next` redirect path is a safe relative in-app route.
 * Rejects protocol-relative URLs (`//evil.com`) and external origins.
 */
export function sanitizeNextPath(next: string | null | undefined, fallback = '/reset-password'): string {
  if (!next) return fallback;
  const trimmed = next.trim();
  if (!trimmed.startsWith('/') || trimmed.startsWith('//') || trimmed.includes('://')) {
    return fallback;
  }
  return trimmed;
}

/**
 * Maps Supabase auth error codes/descriptions to clear, user-friendly messages.
 */
export function mapRecoveryError(
  errorCode?: string | null,
  errorDescription?: string | null
): string {
  const code = String(errorCode || '').toLowerCase();
  const desc = String(errorDescription || '').toLowerCase();

  if (
    code === 'otp_expired' ||
    desc.includes('expired') ||
    desc.includes('invalid or has expired')
  ) {
    return 'This password reset link has expired or has already been used. Please request a fresh recovery link.';
  }

  if (
    code === 'access_denied' ||
    code === 'invalid_grant' ||
    desc.includes('invalid token') ||
    desc.includes('not found')
  ) {
    return 'This recovery link is invalid or has already been used. Please request a new password reset link.';
  }

  if (code === 'same_password' || desc.includes('different from the old password')) {
    return 'Your new password must be different from your previous password.';
  }

  if (
    code === 'weak_password' ||
    desc.includes('password should be at least')
  ) {
    return 'Please choose a stronger password (at least 8 characters).';
  }

  if (errorDescription && errorDescription.trim().length > 0) {
    return errorDescription.trim();
  }

  return 'Your recovery link is invalid or has expired. Please request a new password reset link.';
}

/**
 * Validates new password + confirmation input before calling updateUser.
 */
export function validateNewPassword(password: string, confirmPassword: string): string | null {
  if (!password || password.length < 8) {
    return 'Password must be at least 8 characters long.';
  }
  if (password !== confirmPassword) {
    return 'Passwords do not match. Please re-enter.';
  }
  return null;
}
