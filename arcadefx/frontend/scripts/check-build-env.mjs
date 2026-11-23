#!/usr/bin/env node
import { createRequire } from 'module';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const require = createRequire(import.meta.url);

const requiredPackages = [
  'typescript',
  'vite',
  '@vitejs/plugin-react'
];

const missing = [];

for (const pkg of requiredPackages) {
  try {
    require.resolve(pkg);
  } catch (err) {
    missing.push(pkg);
  }
}

// Also verify binary existence in node_modules/.bin
const projectRoot = path.resolve(__dirname, '..');
const binDir = path.join(projectRoot, 'node_modules', '.bin');
const tscBinName = process.platform === 'win32' ? 'tsc.cmd' : 'tsc';
const tscBinPath = path.join(binDir, tscBinName);
const tscUnixPath = path.join(binDir, 'tsc');

const hasTscBin = fs.existsSync(tscBinPath) || fs.existsSync(tscUnixPath);

if (missing.length > 0 || !hasTscBin) {
  console.error('\n' + '='.repeat(70));
  console.error('❌ BUILD ENVIRONMENT PREFLIGHT ERROR');
  console.error('='.repeat(70));
  if (missing.length > 0) {
    console.error(`Missing required build-time packages: ${missing.join(', ')}`);
  }
  if (!hasTscBin) {
    console.error(`Missing tsc executable in: ${binDir}`);
  }
  console.error('\nEnvironment Diagnostics:');
  console.error(`- NODE_ENV: ${process.env.NODE_ENV || '(unset)'}`);
  console.error(`- npm_config_omit: ${process.env.npm_config_omit || process.env.NPM_CONFIG_OMIT || '(unset)'}`);
  console.error(`- NPM_CONFIG_PRODUCTION: ${process.env.NPM_CONFIG_PRODUCTION || '(unset)'}`);
  console.error(`- Node version: ${process.version}`);
  console.error(`- Current directory: ${process.cwd()}`);
  console.error('\nRoot Cause:');
  console.error('In production environments (e.g., Vercel Production), npm ci defaults to');
  console.error('omitting devDependencies if NODE_ENV=production is set. Because build tools');
  console.error('like TypeScript and Vite reside in devDependencies, the build fails.');
  console.error('\nRemediation:');
  console.error('1. Ensure the install command is configured as: npm ci --include=dev');
  console.error('2. In Vercel Project Settings > General, ensure Install Command is:');
  console.error('   npm ci --include=dev (or uses vercel.json)');
  console.error('='.repeat(70) + '\n');
  process.exit(1);
}

// Security preflight: ensure no privileged backend secret is accidentally leaked into VITE_* env vars
const forbiddenViteSecrets = [
  'VITE_SUPABASE_SERVICE_ROLE_KEY',
  'VITE_SUPABASE_SECRET_KEY',
  'VITE_RESEND_API_KEY',
  'VITE_JWT_SECRET',
  'VITE_DATABASE_URL',
  'VITE_KORA_SECRET_KEY',
  'VITE_DIDIT_API_KEY',
  'VITE_DIDIT_WEBHOOK_SECRET',
];

for (const key of forbiddenViteSecrets) {
  if (process.env[key] && String(process.env[key]).trim() !== '') {
    console.error(`\n❌ BUILD SECURITY ERROR: Privileged secret "${key}" must NEVER be prefixed with VITE_ or exposed to the browser bundle.\n`);
    process.exit(1);
  }
}

// Guard against accidentally passing a service_role JWT or sb_secret_ key as VITE_SUPABASE_ANON_KEY / VITE_SUPABASE_PUBLISHABLE_KEY
for (const pubKeyName of ['VITE_SUPABASE_ANON_KEY', 'VITE_SUPABASE_PUBLISHABLE_KEY']) {
  const val = (process.env[pubKeyName] || '').trim();
  if (!val) continue;
  if (val.startsWith('sb_secret_')) {
    console.error(`\n❌ BUILD SECURITY ERROR: "${pubKeyName}" contains a Supabase secret key (sb_secret_*). Use the public anon/publishable key only.\n`);
    process.exit(1);
  }
  if (val.startsWith('eyJ')) {
    try {
      const parts = val.split('.');
      if (parts.length === 3) {
        const payload = JSON.parse(Buffer.from(parts[1].replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8'));
        if (payload?.role === 'service_role') {
          console.error(`\n❌ BUILD SECURITY ERROR: "${pubKeyName}" contains a service_role JWT! Refusing to bundle into frontend.\n`);
          process.exit(1);
        }
      }
    } catch {}
  }
}

// Guard against stale vercel.app URLs in production VITE_SITE_URL
const isVercelProd = process.env.VERCEL_ENV === 'production';
const viteSiteUrl = (process.env.VITE_SITE_URL || '').trim();
if (isVercelProd && viteSiteUrl && /vercel\.app/i.test(viteSiteUrl)) {
  console.error(`\n❌ BUILD CONFIG ERROR: VITE_SITE_URL ("${viteSiteUrl}") must not point to vercel.app in Production. Set VITE_SITE_URL=https://bmforexhub.exchange.\n`);
  process.exit(1);
}

console.log('✓ Build environment preflight check passed: all required devDependencies, binaries, and security guards are clean.');
process.exit(0);
