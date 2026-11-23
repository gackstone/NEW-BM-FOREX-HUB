/**
 * Single Source of Truth for BM Forex Hub Frontend Cryptocurrency Deposit Defaults
 * Live values are fetched from /api/v1/payments/crypto/config; these defaults match
 * the configured Bybit USDT (TRON TRC20) receiving wallet.
 */

export const CRYPTO_DEPOSIT_DEFAULTS = {
  exchangeName: import.meta.env.VITE_CRYPTO_DEPOSIT_EXCHANGE || 'Bybit',
  asset: import.meta.env.VITE_CRYPTO_DEPOSIT_ASSET || 'USDT',
  network: import.meta.env.VITE_CRYPTO_DEPOSIT_NETWORK || 'TRON (TRC20)',
  blockchain: 'TRON Mainnet',
  receivingAddress: import.meta.env.VITE_CRYPTO_DEPOSIT_ADDRESS || 'TA9BZBieW71V6xeaujYxQXBNv7A6yHs3gt',
  tokenContract: 'TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t',
  qrCodeUrl: '/assets/payments/bybit-usdt-qr.png',
  logoUrl: '/assets/payments/bybit-logo.svg'
} as const;
