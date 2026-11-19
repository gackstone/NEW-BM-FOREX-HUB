/**
 * Centralized, cached Currency Conversion Service
 * Converts USD amounts to KES based on live/configured rates.
 * Mirrors the canonical CurrencyConversionService from BM Forex.
 */

export class CurrencyConversionService {
  private static cachedRate: number | null = null;
  private static lastFetched: number = 0;
  private static readonly CACHE_TTL_MS = 60 * 60 * 1000; // 1 hour
  private static readonly FALLBACK_RATE = 129.00; // 129 KES per USD baseline

  /**
   * Retrieves the current USD to KES exchange rate.
   */
  public static async getExchangeRate(): Promise<number> {
    const now = Date.now();
    if (this.cachedRate && (now - this.lastFetched) < this.CACHE_TTL_MS) {
      return this.cachedRate;
    }

    try {
      // Optional external exchange rate fetch with short timeout
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 2500);

      const res = await fetch('https://api.exchangerate-api.com/v4/latest/USD', {
        signal: controller.signal
      });
      clearTimeout(timeoutId);

      if (res.ok) {
        const data = await res.json() as any;
        if (data?.rates?.KES && typeof data.rates.KES === 'number' && data.rates.KES > 50) {
          this.cachedRate = Math.round(data.rates.KES * 100) / 100;
          this.lastFetched = now;
          return this.cachedRate;
        }
      }
    } catch {
      // Graceful fallback during network or rate-limit issues
    }

    if (this.cachedRate) {
      return this.cachedRate;
    }

    this.cachedRate = this.FALLBACK_RATE;
    this.lastFetched = now;
    return this.cachedRate;
  }

  /**
   * Converts a USD amount to KES.
   */
  public static async convertUsdToKes(usdAmount: number): Promise<number> {
    const rate = await this.getExchangeRate();
    return Math.round(usdAmount * rate * 100) / 100;
  }
}

export default CurrencyConversionService;
