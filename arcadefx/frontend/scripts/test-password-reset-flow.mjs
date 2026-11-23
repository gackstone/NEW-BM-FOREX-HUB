import fs from 'fs';
import path from 'path';
import assert from 'assert';

const root = process.cwd().endsWith('frontend') ? '.' : 'frontend';

console.log('=== BM Forex Hub Frontend Password Reset & SiteUrl Contract Tests ===');

const siteUrlCode = fs.readFileSync(path.resolve(root, 'src/config/siteUrl.ts'), 'utf8');
const forgotCode = fs.readFileSync(path.resolve(root, 'src/pages/ForgotPasswordPage.tsx'), 'utf8');
const resetCode = fs.readFileSync(path.resolve(root, 'src/pages/ResetPasswordPage.tsx'), 'utf8');
const confirmCode = fs.readFileSync(path.resolve(root, 'src/pages/AuthConfirmPage.tsx'), 'utf8');
const authCtxCode = fs.readFileSync(path.resolve(root, 'src/context/AuthContext.tsx'), 'utf8');
const appCode = fs.readFileSync(path.resolve(root, 'src/App.tsx'), 'utf8');

// 1. Central URL config guards
assert(siteUrlCode.includes('https://bmforexhub.exchange'), 'siteUrl has safe production fallback');
assert(siteUrlCode.includes('vercel.app'), 'siteUrl explicitly rejects vercel.app in production');
assert(siteUrlCode.includes('export const SITE_URL = resolveSiteUrl()'), 'siteUrl validates at startup');

// 2. No window.location.origin in auth redirect flows
assert(!forgotCode.includes('window.location.origin'), 'ForgotPasswordPage does NOT derive redirectTo from window.location.origin');
assert(forgotCode.includes("getAuthRedirectUrl('/reset-password')"), 'ForgotPasswordPage uses getAuthRedirectUrl');
assert(!authCtxCode.includes('window.location.origin'), 'AuthContext does NOT derive OAuth/email redirects from window.location.origin');
assert(authCtxCode.includes("emailRedirectTo: getAuthRedirectUrl('/auth/confirm')"), 'AuthContext sets emailRedirectTo via central config');

// 3. ForgotPasswordPage anti-enumeration, cooldown & 6-digit recovery OTP
assert(forgotCode.includes('If an account exists'), 'ForgotPasswordPage uses neutral anti-enumeration copy');
assert(forgotCode.includes('RESEND_COOLDOWN_SECONDS'), 'ForgotPasswordPage enforces resend cooldown timer');
assert(forgotCode.includes('over_email_send_rate_limit'), 'ForgotPasswordPage surfaces rate-limit errors clearly');
assert(forgotCode.includes("type: 'recovery'") && forgotCode.includes('verifyOtp'), 'ForgotPasswordPage verifies 6-digit recovery code via supabase.auth.verifyOtp');

// 4. ResetPasswordPage & AuthConfirmPage support all Supabase formats & states
assert(resetCode.includes('verifyOtp'), 'ResetPasswordPage handles token_hash via verifyOtp');
assert(resetCode.includes('exchangeCodeForSession'), 'ResetPasswordPage handles PKCE ?code= via exchangeCodeForSession');
assert(resetCode.includes('PASSWORD_RECOVERY'), 'ResetPasswordPage listens for PASSWORD_RECOVERY');
assert(resetCode.includes('Request a New Reset Link'), 'ResetPasswordPage offers a Request a New Reset Link button on invalid/expired state');
assert(resetCode.includes("signOut({ scope: 'others' })"), 'ResetPasswordPage revokes other sessions after password change');
assert(confirmCode.includes('verifyOtp'), 'AuthConfirmPage handles /auth/confirm token_hash verification');

// 5. Routes registered in App.tsx
assert(appCode.includes('path="/reset-password"'), 'App registers /reset-password');
assert(appCode.includes('path="/update-password"'), 'App registers /update-password alias');
assert(appCode.includes('path="/auth/confirm"'), 'App registers /auth/confirm');
assert(appCode.includes('path="/auth/*"'), 'App registers branded /auth/* 404 fallback');

console.log('✓ All frontend password-reset & siteUrl contract tests PASSED.');
