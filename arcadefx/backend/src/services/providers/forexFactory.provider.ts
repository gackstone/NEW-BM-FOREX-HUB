/**
 * ForexFactoryProvider
 * Fetches economic calendar events from official Forex Factory (Fair Economy) data feeds.
 *
 * Forex Factory distributes weekly economic calendar feeds via Fair Economy CDN:
 * - https://nfs.faireconomy.media/ff_calendar_thisweek.json
 *
 * Rate Limit Compliance & Caching:
 * Fair Economy enforces a strict rate limit (max 2 requests per 5 minutes per IP).
 * Data is updated once per hour upstream. This provider implements dual-layer
 * (in-memory + persistent disk) caching with minimum 15-minute TTL to ensure
 * reliable data availability without triggering upstream rate limits.
 */

import * as fs from 'fs';
import * as path from 'path';
import * as os from 'os';

export interface ForexFactoryRawEvent {
  title: string;
  country: string; // e.g., 'USD', 'EUR', 'GBP', 'JPY', 'AUD', 'CAD', 'CHF', 'NZD', 'CNY'
  date: string;    // ISO timestamp with timezone offset, e.g. "2026-11-09T08:30:00-05:00"
  impact: string;  // "High" | "Medium" | "Low" | "Holiday"
  forecast?: string;
  previous?: string;
  actual?: string;
}

export interface ForexFactoryFetchResult {
  success: boolean;
  events: ForexFactoryRawEvent[];
  source: string;
  fetchedAt: string;
  isCached: boolean;
  error?: string;
}

const DEFAULT_THIS_WEEK_URL = 'https://nfs.faireconomy.media/ff_calendar_thisweek.json';

// In-memory cache to strictly enforce Fair Economy rate-limit safeguards
let cachedEvents: ForexFactoryRawEvent[] = [];
let cacheTimestamp = 0;
const CACHE_TTL_MS = 15 * 60 * 1000; // 15 minutes minimum cache
const REQUEST_TIMEOUT_MS = process.env.NODE_ENV === 'test' ? 1200 : 10000;

export class ForexFactoryProvider {
  public static readonly PROVIDER_NAME = 'FOREX_FACTORY_FAIR_ECONOMY';

  private static getDiskCachePaths(): string[] {
    return [
      path.resolve(__dirname, '../../../storage/bm_news_cache.json'),
      path.resolve(process.cwd(), 'storage/bm_news_cache.json'),
      path.resolve(process.cwd(), 'arcadefx/backend/storage/bm_news_cache.json'),
      path.join(os.tmpdir(), 'bm_news_cache.json')
    ];
  }

  private static loadDiskCache(): ForexFactoryRawEvent[] {
    for (const p of this.getDiskCachePaths()) {
      try {
        if (fs.existsSync(p)) {
          const content = fs.readFileSync(p, 'utf-8');
          const data = JSON.parse(content);
          if (Array.isArray(data) && data.length > 0) {
            const stats = fs.statSync(p);
            cacheTimestamp = stats.mtimeMs || Date.now();
            return data;
          }
        }
      } catch {}
    }
    return [];
  }

  private static saveDiskCache(events: ForexFactoryRawEvent[]): void {
    if (!Array.isArray(events) || events.length === 0) return;
    const json = JSON.stringify(events, null, 2);
    for (const p of this.getDiskCachePaths()) {
      try {
        const dir = path.dirname(p);
        if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
        fs.writeFileSync(p, json, 'utf-8');
      } catch {}
    }
  }

  /**
   * Fetch events from Forex Factory Fair Economy CDN with rate-limit protection and disk persistence.
   */
  public static async fetchEvents(forceRefresh = false): Promise<ForexFactoryFetchResult> {
    const now = Date.now();

    // Initialize from disk if memory cache is empty
    if (cachedEvents.length === 0) {
      const diskEvents = this.loadDiskCache();
      if (diskEvents.length > 0) {
        cachedEvents = diskEvents;
      }
    }

    // Serve from cache if valid and not forcing refresh
    if (!forceRefresh && cachedEvents.length > 0 && (now - cacheTimestamp) < CACHE_TTL_MS) {
      return {
        success: true,
        events: cachedEvents,
        source: this.PROVIDER_NAME,
        fetchedAt: new Date(cacheTimestamp).toISOString(),
        isCached: true
      };
    }

    const thisWeekUrl = process.env.FOREX_FACTORY_THIS_WEEK_URL || DEFAULT_THIS_WEEK_URL;

    try {
      const rawEvents = await this.fetchWithTimeout(thisWeekUrl);

      if (rawEvents.length > 0) {
        const uniqueEvents = this.deduplicateRawEvents(rawEvents);
        cachedEvents = uniqueEvents;
        cacheTimestamp = now;
        this.saveDiskCache(uniqueEvents);

        return {
          success: true,
          events: uniqueEvents,
          source: this.PROVIDER_NAME,
          fetchedAt: new Date(now).toISOString(),
          isCached: false
        };
      }

      throw new Error('Forex Factory returned zero events');
    } catch (err: any) {
      // Graceful fallback to disk or in-memory cache
      if (cachedEvents.length > 0) {
        return {
          success: true,
          events: cachedEvents,
          source: this.PROVIDER_NAME,
          fetchedAt: new Date(cacheTimestamp).toISOString(),
          isCached: true,
          error: `Upstream fetch failed (${err.message}), serving cached official events`
        };
      }

      return {
        success: false,
        events: [],
        source: this.PROVIDER_NAME,
        fetchedAt: new Date().toISOString(),
        isCached: false,
        error: err.message || 'Failed to fetch from Forex Factory'
      };
    }
  }

  /**
   * Internal fetch with AbortController timeout & rate-limit check
   */
  private static async fetchWithTimeout(url: string): Promise<ForexFactoryRawEvent[]> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

    try {
      const response = await fetch(url, {
        signal: controller.signal,
        headers: {
          'Accept': 'application/json, text/plain, */*',
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36'
        }
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status} ${response.statusText}`);
      }

      const text = await response.text();

      // Check for rate-limiting "Request Denied" page from Fair Economy
      if (text.includes('Request Denied') || text.includes('Rate Limited') || text.includes('<html>')) {
        throw new Error('Fair Economy CDN rate-limit triggered');
      }

      const data = JSON.parse(text);
      if (!Array.isArray(data)) {
        throw new Error('Forex Factory feed payload is not an array');
      }

      return data as ForexFactoryRawEvent[];
    } finally {
      clearTimeout(timer);
    }
  }

  /**
   * Deduplicate raw events by deterministic signature
   */
  private static deduplicateRawEvents(events: ForexFactoryRawEvent[]): ForexFactoryRawEvent[] {
    const map = new Map<string, ForexFactoryRawEvent>();
    for (const ev of events) {
      if (!ev.title || !ev.country || !ev.date) continue;
      const key = `${ev.country.toUpperCase()}_${ev.date}_${ev.title.trim().toLowerCase()}`;
      map.set(key, ev);
    }
    return Array.from(map.values());
  }

  /**
   * Expose cache state for monitoring and health check
   */
  public static getCacheState() {
    return {
      cachedCount: cachedEvents.length,
      lastFetchedAt: cacheTimestamp ? new Date(cacheTimestamp).toISOString() : null,
      isFresh: (Date.now() - cacheTimestamp) < CACHE_TTL_MS
    };
  }
}
