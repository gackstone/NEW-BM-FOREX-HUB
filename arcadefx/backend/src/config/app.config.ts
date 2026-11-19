/**
 * Backend Global Application Branding & Configuration
 * Single source of truth for BM Forex Hub
 */

export const APP_NAME = process.env.APP_NAME || 'BM Forex Hub';
export const BOT_NAME = 'BM Forex MT5 Bot';
export const BOT_ASSISTANT_NAME = 'BM Forex Assistant';
export const APP_TAGLINE = 'Professional MT5 Bot Management & Forex Intelligence OS';
export const APP_DOMAIN = process.env.APP_DOMAIN || 'bmforexhub.exchange';

export default {
  APP_NAME,
  BOT_NAME,
  BOT_ASSISTANT_NAME,
  APP_TAGLINE,
  APP_DOMAIN
};
