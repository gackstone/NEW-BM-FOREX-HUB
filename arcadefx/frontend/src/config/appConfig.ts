/**
 * Global Application Branding & Configuration
 * Single source of truth for BM Forex Hub product name and module branding.
 */

export const APP_NAME: string = (import.meta.env.VITE_APP_NAME as string) || 'BM Forex Hub';
export const BOT_NAME: string = 'BM Forex MT5 Bot';
export const BOT_ASSISTANT_NAME: string = 'BM Forex Assistant';
export const APP_TAGLINE: string = 'Professional MT5 Bot Management & Forex Intelligence OS';
export const APP_DOMAIN: string = 'bmforexhub.exchange';

export default {
  APP_NAME,
  BOT_NAME,
  BOT_ASSISTANT_NAME,
  APP_TAGLINE,
  APP_DOMAIN
};
