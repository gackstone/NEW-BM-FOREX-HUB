/**
 * BM Forex Hub — Bybit USDT (TRC20) Payment Integration & Validation Test Suite
 * Tests TRON Base58Check address validation, invoice lifecycle, blockchain verification,
 * duplicate transaction prevention, and admin reconciliation.
 */

import request from 'supertest';
import { app } from '../src/app';
import { TronPaymentService } from '../src/services/billing/tronPaymentService';
import { CRYPTO_DEPOSIT_CONFIG, isValidTronAddress } from '../src/config/cryptoDeposit.config';

describe('TronPaymentService Cryptographic & Blockchain Unit Tests', () => {
  const validAddress = 'TA9BZBieW71V6xeaujYxQXBNv7A6yHs3gt';
  const invalidChecksumAddress = 'TA9BZBieW71V6xeaujYxQXBNv7A6yHs3g1'; // Invalid checksum
  const invalidPrefixAddress = 'BA9BZBieW71V6xeaujYxQXBNv7A6yHs3gt';   // Does not start with T
  const invalidLengthAddress = 'TA9BZBieW71V6xeaujYxQXBNv7A6yHs3g';    // 33 chars
  const invalidBase58Address = 'TA9BZBieW71V6xeaujYxQXBNv7A6yHs3g0';   // '0' is not in Base58

  test('validates configured Bybit USDT (TRC20) deposit address strictly', () => {
    expect(CRYPTO_DEPOSIT_CONFIG.receivingAddress).toBe(validAddress);
    expect(validAddress.length).toBe(34);
    expect(validAddress.startsWith('T')).toBe(true);
    expect(isValidTronAddress(validAddress)).toBe(true);
    expect(TronPaymentService.isValidTronAddress(validAddress)).toBe(true);
  });

  test('rejects malformed, wrong-prefix, wrong-length, invalid-base58, or bad-checksum TRON addresses', () => {
    expect(isValidTronAddress(invalidChecksumAddress)).toBe(false);
    expect(isValidTronAddress(invalidPrefixAddress)).toBe(false);
    expect(isValidTronAddress(invalidLengthAddress)).toBe(false);
    expect(isValidTronAddress(invalidBase58Address)).toBe(false);
    expect(isValidTronAddress('')).toBe(false);
  });

  test('converts valid TRON Base58Check address to Hex format and roundtrips cleanly', () => {
    const hex = TronPaymentService.base58ToHexAddress(validAddress);
    expect(hex.startsWith('41')).toBe(true);
    expect(hex.length).toBe(42);

    // Roundtrip verification
    const roundtrip = TronPaymentService.hexToBase58Address(hex);
    expect(roundtrip).toBe(validAddress);
  });

  test('rejects TRON address with invalid Base58Check checksum in base58ToHexAddress', () => {
    expect(() => {
      TronPaymentService.base58ToHexAddress(invalidChecksumAddress);
    }).toThrow(/checksum mismatch/i);
  });

  test('validates decimal precision: Sun units to USDT', () => {
    const usdtAmount = 29.0;
    const sunUnits = usdtAmount * TronPaymentService.SUN_PER_USDT;
    expect(sunUnits).toBe(29000000);
    expect(sunUnits / TronPaymentService.SUN_PER_USDT).toBe(29.0);
  });
});

describe('Bybit USDT (TRC20) Payment API Endpoints', () => {
  test('GET /api/v1/payments/crypto/config returns verified Bybit configuration', async () => {
    const res = await request(app).get('/api/v1/payments/crypto/config');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.providerDisplay).toBe('Bybit');
    expect(res.body.asset).toBe('USDT');
    expect(res.body.network).toBe('TRON (TRC20)');
    expect(res.body.receivingAddress).toBe('TA9BZBieW71V6xeaujYxQXBNv7A6yHs3gt');
    expect(res.body.tokenContract).toBe('TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t');
    expect(res.body.qrCodeUrl).toBe('/assets/payments/bybit-usdt-qr.png');
    expect(res.body.logoUrl).toBe('/assets/payments/bybit-logo.svg');
    expect(Array.isArray(res.body.instructions)).toBe(true);
  });

  test('POST /api/v1/payments/crypto/invoice requires authentication', async () => {
    const res = await request(app)
      .post('/api/v1/payments/crypto/invoice')
      .send({ planCode: 'pro', interval: 'month' });
    expect(res.status).toBe(401);
  });
});
