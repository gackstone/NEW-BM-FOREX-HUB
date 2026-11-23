import {
  resolveSiteUrl as resolveBackendSiteUrl,
  getAuthRedirectUrl as getBackendAuthRedirectUrl,
  PRODUCTION_FALLBACK_SITE_URL,
} from '../src/config/siteUrl';
import {
  parseAuthCallbackParams,
  sanitizeNextPath,
  mapRecoveryError,
  validateNewPassword,
} from '../../frontend/src/lib/passwordReset';

describe('Central Site URL Configuration (Backend)', () => {
  test('falls back to production domain when env var is unset', () => {
    expect(resolveBackendSiteUrl({ env: {}, nodeEnv: 'production' })).toBe(
      PRODUCTION_FALLBACK_SITE_URL
    );
  });

  test('normalizes trailing slashes and paths to clean origin', () => {
    expect(
      resolveBackendSiteUrl({
        env: { APP_URL: 'https://www.bmforexhub.exchange///' },
        nodeEnv: 'production',
      })
    ).toBe('https://www.bmforexhub.exchange');

    expect(
      resolveBackendSiteUrl({
        env: { NEXT_PUBLIC_SITE_URL: 'https://bmforexhub.exchange/extra/path/' },
        nodeEnv: 'production',
      })
    ).toBe('https://bmforexhub.exchange');
  });

  test('builds canonical auth redirect URLs without double slashes', () => {
    expect(
      getBackendAuthRedirectUrl('/reset-password', {
        env: { APP_URL: 'https://bmforexhub.exchange/' },
        nodeEnv: 'production',
      })
    ).toBe('https://bmforexhub.exchange/reset-password');

    expect(
      getBackendAuthRedirectUrl('auth/confirm', {
        env: { APP_URL: 'https://bmforexhub.exchange' },
        nodeEnv: 'production',
      })
    ).toBe('https://bmforexhub.exchange/auth/confirm');
  });

  test('throws in production if URL contains vercel.app', () => {
    expect(() =>
      resolveBackendSiteUrl({
        env: { APP_URL: 'https://bm-forex-gackstone.vercel.app' },
        nodeEnv: 'production',
      })
    ).toThrow(/vercel\.app/i);
  });

  test('throws in production if URL is localhost or non-https', () => {
    expect(() =>
      resolveBackendSiteUrl({
        env: { APP_URL: 'http://localhost:5173' },
        nodeEnv: 'production',
      })
    ).toThrow(/https:\/\//i);

    expect(() =>
      resolveBackendSiteUrl({
        env: { APP_URL: 'https://localhost:4000' },
        nodeEnv: 'production',
      })
    ).toThrow(/localhost/i);
  });

  test('allows http://localhost in non-production development', () => {
    expect(
      resolveBackendSiteUrl({
        env: { APP_URL: 'http://localhost:5173' },
        nodeEnv: 'development',
      })
    ).toBe('http://localhost:5173');
  });

  test('throws on malformed URLs', () => {
    expect(() =>
      resolveBackendSiteUrl({
        env: { APP_URL: 'not-a-valid-url' },
        nodeEnv: 'production',
      })
    ).toThrow(/Invalid APP_URL/i);
  });
});

describe('Password Reset Callback Parsing & State Helpers', () => {
  test('parses prefetch-safe token_hash recovery link', () => {
    const parsed = parseAuthCallbackParams(
      '?token_hash=pkce_hash_123&type=recovery&next=/reset-password',
      ''
    );
    expect(parsed.kind).toBe('token_hash');
    expect(parsed.tokenHash).toBe('pkce_hash_123');
    expect(parsed.type).toBe('recovery');
    expect(parsed.next).toBe('/reset-password');
  });

  test('parses PKCE ?code=... link', () => {
    const parsed = parseAuthCallbackParams('?code=auth_code_xyz', '');
    expect(parsed.kind).toBe('pkce_code');
    expect(parsed.code).toBe('auth_code_xyz');
  });

  test('parses legacy hash-fragment recovery link', () => {
    const parsed = parseAuthCallbackParams(
      '',
      '#access_token=acc_123&refresh_token=ref_456&type=recovery'
    );
    expect(parsed.kind).toBe('hash_tokens');
    expect(parsed.accessToken).toBe('acc_123');
    expect(parsed.refreshToken).toBe('ref_456');
    expect(parsed.type).toBe('recovery');
  });

  test('parses expired link error in hash fragment', () => {
    const parsed = parseAuthCallbackParams(
      '',
      '#error=access_denied&error_code=otp_expired&error_description=Email+link+is+invalid+or+has+expired'
    );
    expect(parsed.kind).toBe('error');
    expect(parsed.errorCode).toBe('otp_expired');
    expect(mapRecoveryError(parsed.errorCode, parsed.errorDescription)).toMatch(/expired/i);
  });

  test('returns kind=none when no recovery params are present', () => {
    const parsed = parseAuthCallbackParams('', '');
    expect(parsed.kind).toBe('none');
  });

  test('sanitizes next path to prevent open redirects', () => {
    expect(sanitizeNextPath('/reset-password')).toBe('/reset-password');
    expect(sanitizeNextPath('//evil.com/phish')).toBe('/reset-password');
    expect(sanitizeNextPath('https://evil.com')).toBe('/reset-password');
    expect(sanitizeNextPath(null)).toBe('/reset-password');
  });

  test('validates password length and confirmation match', () => {
    expect(validateNewPassword('short', 'short')).toMatch(/at least 8/i);
    expect(validateNewPassword('StrongPass123!', 'Mismatch123!')).toMatch(/do not match/i);
    expect(validateNewPassword('StrongPass123!', 'StrongPass123!')).toBeNull();
  });
});
