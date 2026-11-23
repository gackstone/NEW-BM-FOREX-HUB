/**
 * Single Source of Truth for BM Forex Hub Cryptocurrency Deposit Configuration
 * Exchange: Bybit | Asset: USDT | Network: TRON (TRC20)
 */

import crypto from 'crypto';

const TRON_BASE58_ALPHABET = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
const TRON_ADDRESS_REGEX = /^T[1-9A-HJ-NP-Za-km-z]{33}$/;

/**
 * Validates a TRON (TRC20) Base58Check address:
 * - Exactly 34 characters
 * - Starts with 'T'
 * - Valid Base58 alphabet only
 * - Decodes to 25 bytes starting with 0x41 (TRON mainnet prefix)
 * - Passes double-SHA256 Base58Check checksum verification
 */
export function isValidTronAddress(address: string): boolean {
  if (typeof address !== 'string' || !TRON_ADDRESS_REGEX.test(address)) {
    return false;
  }

  let val = BigInt(0);
  for (const ch of address) {
    const idx = TRON_BASE58_ALPHABET.indexOf(ch);
    if (idx === -1) return false;
    val = val * BigInt(58) + BigInt(idx);
  }

  let hex = val.toString(16);
  if (hex.length % 2 !== 0) hex = '0' + hex;
  while (hex.length < 50) hex = '0' + hex;
  if (hex.length !== 50) return false;

  const dataHex = hex.slice(0, 42);
  if (!dataHex.startsWith('41')) return false;

  const checksumHex = hex.slice(42, 50);
  const dataBuf = Buffer.from(dataHex, 'hex');
  const h1 = crypto.createHash('sha256').update(dataBuf).digest();
  const h2 = crypto.createHash('sha256').update(h1).digest();
  const expectedChecksum = h2.subarray(0, 4).toString('hex');

  return checksumHex.toLowerCase() === expectedChecksum.toLowerCase();
}

export const CRYPTO_DEPOSIT_CONFIG = {
  exchangeName: process.env.CRYPTO_DEPOSIT_EXCHANGE || 'Bybit',
  asset: process.env.CRYPTO_DEPOSIT_ASSET || 'USDT',
  network: process.env.CRYPTO_DEPOSIT_NETWORK || 'TRON (TRC20)',
  blockchain: 'TRON MAINNET',
  receivingAddress: process.env.CRYPTO_DEPOSIT_ADDRESS || 'TA9BZBieW71V6xeaujYxQXBNv7A6yHs3gt',
  tokenContract: process.env.CRYPTO_USDT_CONTRACT || 'TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t',
  qrCodeUrl: '/assets/payments/bybit-usdt-qr.png',
  logoUrl: '/assets/payments/bybit-logo.svg'
} as const;
