import fs from 'fs';
import path from 'path';

export interface IDatabase {
  query<T = any>(sql: string, params?: any[]): Promise<T[]>;
  get<T = any>(sql: string, params?: any[]): Promise<T | undefined>;
  run(sql: string, params?: any[]): Promise<{ changes: number; lastInsertRowid?: number | bigint }>;
  exec(sql: string): Promise<void>;
  close(): Promise<void>;
}

class SqlJsDatabaseWrapper implements IDatabase {
  private db: any;
  private filePath: string;
  private saveDebounceTimer: NodeJS.Timeout | null = null;

  constructor(db: any, filePath: string) {
    this.db = db;
    this.filePath = filePath;
  }

  private scheduleSave() {
    if (this.filePath === ':memory:') return;
    if (this.saveDebounceTimer) {
      clearTimeout(this.saveDebounceTimer);
    }
    this.saveDebounceTimer = setTimeout(() => {
      try {
        const data = this.db.export();
        const buffer = Buffer.from(data);
        fs.writeFileSync(this.filePath, buffer);
      } catch (err) {
        console.error('[DB Save Error]:', err);
      }
    }, 100);
  }

  public flushSync() {
    if (this.filePath === ':memory:') return;
    try {
      const data = this.db.export();
      const buffer = Buffer.from(data);
      fs.writeFileSync(this.filePath, buffer);
    } catch (err) {
      console.error('[DB Flush Error]:', err);
    }
  }

  async query<T = any>(sql: string, params: any[] = []): Promise<T[]> {
    const stmt = this.db.prepare(sql);
    const rows: T[] = [];
    if (params.length > 0) {
      stmt.bind(params);
    }
    while (stmt.step()) {
      rows.push(stmt.getAsObject() as T);
    }
    stmt.free();
    return rows;
  }

  async get<T = any>(sql: string, params: any[] = []): Promise<T | undefined> {
    const rows = await this.query<T>(sql, params);
    return rows.length > 0 ? rows[0] : undefined;
  }

  async run(sql: string, params: any[] = []): Promise<{ changes: number; lastInsertRowid?: number | bigint }> {
    const stmt = this.db.prepare(sql);
    if (params.length > 0) {
      stmt.bind(params);
    }
    stmt.step();
    stmt.free();
    this.scheduleSave();
    const rowsModified = this.db.getRowsModified();
    return { changes: rowsModified };
  }

  async exec(sql: string): Promise<void> {
    this.db.exec(sql);
    this.scheduleSave();
  }

  async close(): Promise<void> {
    this.flushSync();
    this.db.close();
  }
}

class PgDatabaseWrapper implements IDatabase {
  private pool: any;

  constructor(pool: any) {
    this.pool = pool;
  }

  private transformSql(sql: string): string {
    let index = 1;
    let transformed = sql.replace(/\?/g, () => `$${index++}`);
    if (/INSERT\s+OR\s+IGNORE\s+INTO/i.test(transformed)) {
      transformed = transformed.replace(/INSERT\s+OR\s+IGNORE\s+INTO/gi, 'INSERT INTO');
      if (!/ON\s+CONFLICT/i.test(transformed)) {
        transformed += ' ON CONFLICT DO NOTHING';
      }
    }
    return transformed;
  }

  async query<T = any>(sql: string, params: any[] = []): Promise<T[]> {
    const transformedSql = this.transformSql(sql);
    const res = await this.pool.query(transformedSql, params);
    return res.rows as T[];
  }

  async get<T = any>(sql: string, params: any[] = []): Promise<T | undefined> {
    const rows = await this.query<T>(sql, params);
    return rows.length > 0 ? rows[0] : undefined;
  }

  async run(sql: string, params: any[] = []): Promise<{ changes: number; lastInsertRowid?: number | bigint }> {
    const transformedSql = this.transformSql(sql);
    const res = await this.pool.query(transformedSql, params);
    return { changes: res.rowCount || 0 };
  }

  async exec(sql: string): Promise<void> {
    await this.pool.query(sql);
  }

  async close(): Promise<void> {
    await this.pool.end();
  }
}

import { SQL_WASM_BASE64 } from './wasm';

let dbInstance: IDatabase | null = null;
let dbInstancePromise: Promise<IDatabase> | null = null;

export async function getDatabaseAsync(): Promise<IDatabase> {
  if (dbInstance) return dbInstance;
  if (dbInstancePromise) return dbInstancePromise;

  dbInstancePromise = (async () => {
    const isProd = process.env.NODE_ENV === 'production';
    const isTest = process.env.NODE_ENV === 'test';

    // In production (or when DATABASE_URL is configured in non-test), connect to PostgreSQL / Supabase Postgres
    if (process.env.DATABASE_URL && !isTest) {
      try {
        const { Pool, types } = require('pg');
        if (types && typeof types.setTypeParser === 'function') {
          types.setTypeParser(1700, (val: string) => parseFloat(val));
        }
        const pool = new Pool({
          connectionString: process.env.DATABASE_URL,
          ssl: process.env.DATABASE_SSL === 'false' ? false : { rejectUnauthorized: false }
        });
        // Test connection
        await pool.query('SELECT 1');
        dbInstance = new PgDatabaseWrapper(pool);
        console.log('[DB] Connected to persistent PostgreSQL database.');
        return dbInstance;
      } catch (err: any) {
        if (isProd || process.env.VERCEL === '1') {
          console.error('[DB FATAL] Production PostgreSQL connection failed:', err);
          throw new Error(`[DB FATAL] Failed to connect to persistent PostgreSQL database: ${err.message}`);
        }
        console.warn('[DB] PostgreSQL connection failed, falling back to local SQLite engine:', err);
      }
    } else if (isProd || process.env.VERCEL === '1') {
      throw new Error('[DB FATAL] Production environment requires a valid persistent PostgreSQL/Supabase DATABASE_URL. Ephemeral in-memory fallback is disabled to preserve financial data integrity.');
    }

    // Local / Development / Test Engine: Persistent Local SQLite file (or in-memory for Jest tests)
    try {
      const initSqlJsModule = require('sql.js');
      const initSqlJs = typeof initSqlJsModule === 'function' ? initSqlJsModule : initSqlJsModule.default;
      const wasmBinary = Buffer.from(SQL_WASM_BASE64, 'base64');
      const SQL = await initSqlJs({ wasmBinary });
      
      let dbInstanceLocal: SqlJsDatabaseWrapper;
      if (isTest) {
        const db = new SQL.Database();
        dbInstanceLocal = new SqlJsDatabaseWrapper(db, ':memory:');
        console.log('[DB] Test in-memory SQLite engine initialized.');
      } else {
        const dataDir = process.env.DATA_DIR || path.join(__dirname, '../../../data');
        if (!fs.existsSync(dataDir)) {
          fs.mkdirSync(dataDir, { recursive: true });
        }
        const dbPath = process.env.DB_PATH || path.join(dataDir, 'alphacoach.sqlite');
        let db: any;
        if (fs.existsSync(dbPath)) {
          const fileBuffer = fs.readFileSync(dbPath);
          db = new SQL.Database(fileBuffer);
        } else {
          db = new SQL.Database();
        }
        dbInstanceLocal = new SqlJsDatabaseWrapper(db, dbPath);
        console.log('[DB] Local SQLite engine initialized for non-production environment.');
      }

      dbInstance = dbInstanceLocal;
      return dbInstance;
    } catch (sqliteErr) {
      console.error('[DB FATAL] SQLite engine unavailable:', sqliteErr);
      throw sqliteErr;
    }
  })();

  return dbInstancePromise;
}

export function getDatabase(): IDatabase {
  if (!dbInstance) {
    throw new Error('Database is unavailable. Please ensure database initialization has completed.');
  }
  return dbInstance;
}

export interface DatabaseDiagnostics {
  databaseProvider: 'postgresql' | 'sqlite';
  databasePersistent: boolean;
  databaseConnection: 'healthy' | 'unreachable' | 'unconfigured' | 'degraded';
  databaseLatencyMs: number;
  realQueryVerified: boolean;
  supabaseConfigured: boolean;
  supabaseServiceRoleConfigured: boolean;
  environment: 'production' | 'development' | 'test';
  productionStorageEnforced: boolean;
  error?: string;
}

export async function getDatabaseDiagnostics(): Promise<DatabaseDiagnostics> {
  const isProd = process.env.NODE_ENV === 'production' || process.env.VERCEL === '1';
  const isTest = process.env.NODE_ENV === 'test';
  const env: 'production' | 'development' | 'test' = isTest ? 'test' : (isProd ? 'production' : 'development');

  const { getSupabaseDiagnostics } = require('../lib/supabase');
  const supaDiag = getSupabaseDiagnostics();

  const start = Date.now();
  let dbStatus: 'healthy' | 'unreachable' | 'unconfigured' | 'degraded' = 'unconfigured';
  let provider: 'postgresql' | 'sqlite' = (process.env.DATABASE_URL || isProd) ? 'postgresql' : 'sqlite';
  let isPersistent = false;
  let realQuerySuccess = false;
  let errMsg: string | undefined = undefined;

  try {
    const db = await getDatabaseAsync();
    if (db) {
      // Execute a real SQL query to verify the engine and connection
      const res = await db.query('SELECT 1 as test_val');
      const latencyMs = Date.now() - start;
      if (res && res.length > 0) {
        realQuerySuccess = true;
        dbStatus = 'healthy';
        provider = process.env.DATABASE_URL ? 'postgresql' : 'sqlite';
        isPersistent = Boolean(process.env.DATABASE_URL || (!isTest && !isProd));
        return {
          databaseProvider: provider,
          databasePersistent: isPersistent,
          databaseConnection: dbStatus,
          databaseLatencyMs: latencyMs,
          realQueryVerified: realQuerySuccess,
          supabaseConfigured: supaDiag.supabaseConfigured,
          supabaseServiceRoleConfigured: supaDiag.supabaseServiceRoleConfigured,
          environment: env,
          productionStorageEnforced: true
        };
      }
    }
    dbStatus = 'unreachable';
  } catch (err: any) {
    dbStatus = 'unreachable';
    errMsg = err.message || 'Database connection error';
  }

  return {
    databaseProvider: provider,
    databasePersistent: isPersistent,
    databaseConnection: dbStatus,
    databaseLatencyMs: Date.now() - start,
    realQueryVerified: realQuerySuccess,
    supabaseConfigured: supaDiag.supabaseConfigured,
    supabaseServiceRoleConfigured: supaDiag.supabaseServiceRoleConfigured,
    environment: env,
    productionStorageEnforced: true,
    error: errMsg
  };
}

import { SCHEMA_SQL } from './schema';

export async function initDatabase(): Promise<IDatabase | null> {
  try {
    const db = await getDatabaseAsync();
    if (!db) return null;
    await db.exec(SCHEMA_SQL);
    const safeMigrations = [
      'ALTER TABLE raw_orders ADD COLUMN external_id TEXT',
      'ALTER TABLE reconstructed_positions ADD COLUMN current_price REAL',
      'ALTER TABLE reconstructed_positions ADD COLUMN floating_profit REAL DEFAULT 0.0',
      'ALTER TABLE reconstructed_positions ADD COLUMN magic INTEGER DEFAULT 0',
      'ALTER TABLE reconstructed_positions ADD COLUMN comment TEXT',
      'ALTER TABLE reconstructed_positions ADD COLUMN external_id TEXT',
      'ALTER TABLE reconstructed_positions ADD COLUMN fee_total REAL DEFAULT 0.0',
      'ALTER TABLE reconstructed_positions ADD COLUMN is_hedged INTEGER DEFAULT 0',
      'CREATE TABLE IF NOT EXISTS user_settings (id TEXT PRIMARY KEY, user_id TEXT NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE, settings_json TEXT NOT NULL, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP)',
      'CREATE INDEX IF NOT EXISTS idx_user_settings_user_id ON user_settings(user_id)',
      'ALTER TABLE notifications ADD COLUMN category TEXT DEFAULT \'SYSTEM\'',
      'ALTER TABLE notifications ADD COLUMN priority TEXT DEFAULT \'NORMAL\'',
      'ALTER TABLE notifications ADD COLUMN sound_type TEXT DEFAULT \'SYSTEM\'',
      'ALTER TABLE notifications ADD COLUMN delivery_status TEXT DEFAULT \'DELIVERED\'',
      'ALTER TABLE notifications ADD COLUMN target_url TEXT',
      'ALTER TABLE notifications ADD COLUMN dedup_key TEXT',
      'ALTER TABLE notifications ADD COLUMN data_json TEXT',
      'CREATE TABLE IF NOT EXISTS push_subscriptions (id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, endpoint TEXT NOT NULL UNIQUE, p256dh TEXT NOT NULL, auth TEXT NOT NULL, device_name TEXT, browser TEXT, os TEXT, platform TEXT, user_agent TEXT, is_active INTEGER NOT NULL DEFAULT 1, last_used_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP)',
      'CREATE INDEX IF NOT EXISTS idx_push_subscriptions_user ON push_subscriptions(user_id)',
      'CREATE INDEX IF NOT EXISTS idx_push_subscriptions_endpoint ON push_subscriptions(endpoint)',
      'CREATE TABLE IF NOT EXISTS user_notification_preferences (user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE, push_enabled INTEGER NOT NULL DEFAULT 1, sound_enabled INTEGER NOT NULL DEFAULT 1, trading_signals INTEGER NOT NULL DEFAULT 1, trade_executed INTEGER NOT NULL DEFAULT 1, take_profit_hit INTEGER NOT NULL DEFAULT 1, stop_loss_hit INTEGER NOT NULL DEFAULT 1, position_closed INTEGER NOT NULL DEFAULT 1, risk_warnings INTEGER NOT NULL DEFAULT 1, market_high_impact INTEGER NOT NULL DEFAULT 1, market_usd_releases INTEGER NOT NULL DEFAULT 1, market_gold_alerts INTEGER NOT NULL DEFAULT 1, system_connection_loss INTEGER NOT NULL DEFAULT 1, system_connection_restored INTEGER NOT NULL DEFAULT 1, system_bot_disconnect INTEGER NOT NULL DEFAULT 1, system_maintenance INTEGER NOT NULL DEFAULT 1, quiet_hours_enabled INTEGER NOT NULL DEFAULT 0, quiet_hours_start TEXT DEFAULT \'22:00\', quiet_hours_end TEXT DEFAULT \'07:00\', created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP)',
      'CREATE TABLE IF NOT EXISTS system_config (key TEXT PRIMARY KEY, value TEXT NOT NULL, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP)',
      'CREATE TABLE IF NOT EXISTS crypto_payment_invoices (id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, plan_code TEXT NOT NULL, interval TEXT NOT NULL DEFAULT \'month\', price_usd REAL NOT NULL, amount_usdt REAL NOT NULL, receiving_address TEXT NOT NULL, network TEXT NOT NULL DEFAULT \'TRC20\', token_contract TEXT NOT NULL DEFAULT \'TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t\', tx_hash TEXT UNIQUE, status TEXT NOT NULL DEFAULT \'CREATED\', amount_received_usdt REAL DEFAULT 0.0, blockchain_block INTEGER, blockchain_timestamp TEXT, confirmed_at TEXT, expires_at TEXT NOT NULL, subscription_activated INTEGER NOT NULL DEFAULT 0, subscription_id TEXT, admin_notes TEXT, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP)',
      'CREATE INDEX IF NOT EXISTS idx_crypto_invoices_user ON crypto_payment_invoices(user_id)',
      'CREATE INDEX IF NOT EXISTS idx_crypto_invoices_status ON crypto_payment_invoices(status)',
      'CREATE INDEX IF NOT EXISTS idx_crypto_invoices_tx ON crypto_payment_invoices(tx_hash)',
      'CREATE TABLE IF NOT EXISTS crypto_payment_config (key TEXT PRIMARY KEY, value TEXT NOT NULL, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP)',
      'ALTER TABLE users ADD COLUMN status TEXT DEFAULT \'ACTIVE\'',
      'ALTER TABLE users ADD COLUMN token_version INTEGER DEFAULT 0',
      'ALTER TABLE users ADD COLUMN tradingview_username TEXT',
      'ALTER TABLE users ADD COLUMN suspended_at TEXT',
      'ALTER TABLE users ADD COLUMN suspension_reason TEXT',
      'ALTER TABLE users ADD COLUMN deleted_at TEXT',
      'CREATE TABLE IF NOT EXISTS kyc_verifications (id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, session_id TEXT UNIQUE, vendor_data TEXT, status TEXT NOT NULL DEFAULT \'PENDING\', workflow_id TEXT, decision TEXT, document_type TEXT, document_number TEXT, country TEXT, failure_reason TEXT, raw_payload TEXT, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP)',
      'CREATE INDEX IF NOT EXISTS idx_kyc_user_id ON kyc_verifications(user_id)',
      'CREATE INDEX IF NOT EXISTS idx_kyc_session_id ON kyc_verifications(session_id)',
      'CREATE INDEX IF NOT EXISTS idx_kyc_status ON kyc_verifications(status)',
      'CREATE TABLE IF NOT EXISTS email_queue (id TEXT PRIMARY KEY, campaign_id TEXT, recipient_email TEXT NOT NULL, recipient_name TEXT, subject TEXT NOT NULL, body TEXT NOT NULL, status TEXT DEFAULT \'queued\', attempts INTEGER DEFAULT 0, max_attempts INTEGER DEFAULT 3, error_message TEXT, scheduled_at TEXT DEFAULT CURRENT_TIMESTAMP, created_at TEXT DEFAULT CURRENT_TIMESTAMP, updated_at TEXT DEFAULT CURRENT_TIMESTAMP)',
      'CREATE INDEX IF NOT EXISTS idx_email_queue_status ON email_queue(status, scheduled_at)',
      'CREATE TABLE IF NOT EXISTS email_campaigns (id TEXT PRIMARY KEY, admin_id TEXT NOT NULL, subject TEXT NOT NULL, message TEXT NOT NULL, recipient_group TEXT NOT NULL, selected_users TEXT, total_recipients INTEGER DEFAULT 0, sent_count INTEGER DEFAULT 0, failed_count INTEGER DEFAULT 0, status TEXT DEFAULT \'completed\', scheduled_at TEXT DEFAULT CURRENT_TIMESTAMP, created_at TEXT DEFAULT CURRENT_TIMESTAMP, updated_at TEXT DEFAULT CURRENT_TIMESTAMP)',
      'CREATE TABLE IF NOT EXISTS email_logs (id TEXT PRIMARY KEY, recipient_email TEXT NOT NULL, subject TEXT NOT NULL, provider TEXT NOT NULL, status TEXT NOT NULL, message_id TEXT, error TEXT, created_at TEXT DEFAULT CURRENT_TIMESTAMP)',
      'CREATE TABLE IF NOT EXISTS otp_records (id TEXT PRIMARY KEY, email TEXT NOT NULL, otp_hash TEXT NOT NULL, type TEXT DEFAULT \'signup\', expires_at TEXT NOT NULL, attempts INTEGER DEFAULT 0, resend_count INTEGER DEFAULT 1, last_sent_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP)',
      'CREATE INDEX IF NOT EXISTS idx_otp_email_type ON otp_records(email, type)',
      'CREATE TABLE IF NOT EXISTS live_classes (id TEXT PRIMARY KEY, title TEXT NOT NULL, instructor TEXT NOT NULL, class_date TEXT NOT NULL, class_time TEXT NOT NULL, duration_minutes INTEGER NOT NULL DEFAULT 60, description TEXT, meeting_link TEXT NOT NULL, is_live INTEGER NOT NULL DEFAULT 0, meeting_ready INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP)',
      'CREATE TABLE IF NOT EXISTS indicator_entitlements (id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, tradingview_username TEXT, indicator_name TEXT NOT NULL, access_granted INTEGER NOT NULL DEFAULT 1, granted_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, expires_at TEXT, created_at TEXT DEFAULT CURRENT_TIMESTAMP)',
      'CREATE INDEX IF NOT EXISTS idx_indicator_user ON indicator_entitlements(user_id)',
      'CREATE TABLE IF NOT EXISTS copy_traders (id TEXT PRIMARY KEY, user_id TEXT, full_name TEXT, email TEXT, subscription_plan TEXT DEFAULT \'copytrading\', payment_reference TEXT, broker_name TEXT, mt5_login TEXT, mt5_password TEXT, mt5_server TEXT, notes TEXT, status TEXT DEFAULT \'Pending\', created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP)',
      'CREATE TABLE IF NOT EXISTS elite_circle_enrollments (id TEXT PRIMARY KEY, user_id TEXT NOT NULL, member_name TEXT NOT NULL, id_passport_number TEXT NOT NULL, phone TEXT NOT NULL, email TEXT NOT NULL, country TEXT NOT NULL, investment_amount REAL NOT NULL, currency TEXT NOT NULL DEFAULT \'USD\', payment_reference TEXT, investment_start_date TEXT NOT NULL, expected_cycle_completion_date TEXT NOT NULL, terms_version TEXT NOT NULL DEFAULT \'1.0\', terms_content_hash TEXT NOT NULL, accepted INTEGER NOT NULL DEFAULT 1, accepted_at TEXT NOT NULL, notes TEXT, status TEXT NOT NULL DEFAULT \'ACTIVE\', created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP)',
      'CREATE TABLE IF NOT EXISTS trading_signals (id TEXT PRIMARY KEY, symbol TEXT NOT NULL, direction TEXT NOT NULL, entry_price REAL NOT NULL, stop_loss REAL NOT NULL, take_profit_1 REAL NOT NULL, take_profit_2 REAL, timeframe TEXT DEFAULT \'H1\', status TEXT NOT NULL DEFAULT \'ACTIVE\', notes TEXT, dispatched_by TEXT, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, closed_at TEXT)',
      'CREATE TABLE IF NOT EXISTS educational_articles (id TEXT PRIMARY KEY, title TEXT NOT NULL, slug TEXT, short_description TEXT, category TEXT DEFAULT \'General\', article_content TEXT, status TEXT DEFAULT \'published\', author TEXT DEFAULT \'BM Forex Hub\', views INTEGER DEFAULT 0, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP)',
      'CREATE TABLE IF NOT EXISTS featured_videos (id TEXT PRIMARY KEY, title TEXT NOT NULL, video_url TEXT NOT NULL, thumbnail_url TEXT, category TEXT DEFAULT \'General\', status TEXT DEFAULT \'published\', is_featured INTEGER DEFAULT 0, priority INTEGER DEFAULT 0, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP)',
      'CREATE TABLE IF NOT EXISTS promotions (id TEXT PRIMARY KEY, title TEXT NOT NULL, description TEXT, banner_url TEXT, button_text TEXT, button_link TEXT, start_date TEXT, end_date TEXT, status TEXT DEFAULT \'active\', created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP)',
      'CREATE TABLE IF NOT EXISTS market_announcements (id TEXT PRIMARY KEY, title TEXT NOT NULL, description TEXT, priority INTEGER DEFAULT 0, status TEXT DEFAULT \'published\', button_text TEXT, button_link TEXT, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP)',
      'CREATE TABLE IF NOT EXISTS contact_inquiries (id TEXT PRIMARY KEY, full_name TEXT NOT NULL, email TEXT NOT NULL, phone TEXT, subject TEXT, message TEXT NOT NULL, status TEXT DEFAULT \'NEW\', notes TEXT, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, resolved_at TEXT)',
      'CREATE TABLE IF NOT EXISTS payments (id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, merchant_txn_id TEXT NOT NULL UNIQUE, plan TEXT NOT NULL, amount REAL NOT NULL, amount_usd REAL, currency TEXT NOT NULL DEFAULT \'USD\', payment_method TEXT NOT NULL, payment_provider TEXT NOT NULL DEFAULT \'kora\', status TEXT NOT NULL DEFAULT \'pending\', processor_ref TEXT, kora_txn_id TEXT, kora_reference TEXT, failure_reason TEXT, raw_webhook TEXT, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP)',
      'CREATE INDEX IF NOT EXISTS idx_payments_user_id ON payments(user_id)',
      'CREATE INDEX IF NOT EXISTS idx_payments_merchant_txn_id ON payments(merchant_txn_id)',
      'CREATE INDEX IF NOT EXISTS idx_payments_status ON payments(status)',
      'ALTER TABLE subscriptions ADD COLUMN plan_key TEXT',
      'ALTER TABLE subscriptions ADD COLUMN plan_name TEXT',
      'ALTER TABLE subscriptions ADD COLUMN amount_usd REAL',
      'ALTER TABLE subscriptions ADD COLUMN amount_kes REAL',
      'ALTER TABLE subscriptions ADD COLUMN currency TEXT DEFAULT \'USD\'',
      'ALTER TABLE subscriptions ADD COLUMN payment_id TEXT',
      'ALTER TABLE subscriptions ADD COLUMN granted_by TEXT',
      'ALTER TABLE subscriptions ADD COLUMN notes TEXT',
      'ALTER TABLE subscriptions ADD COLUMN username TEXT',
      'CREATE TABLE IF NOT EXISTS bot_signals (id TEXT PRIMARY KEY, signal_id TEXT UNIQUE NOT NULL, ticket INTEGER, symbol TEXT NOT NULL, canonical_symbol TEXT NOT NULL, direction TEXT NOT NULL, strategy_name TEXT NOT NULL, timeframe TEXT NOT NULL DEFAULT \'M15\', entry_price REAL NOT NULL, current_price REAL, stop_loss REAL NOT NULL, initial_sl REAL, take_profit REAL NOT NULL, tp1 REAL, tp2 REAL, tp3 REAL, rr_ratio REAL NOT NULL DEFAULT 2.0, confidence REAL NOT NULL DEFAULT 85.0, risk_usd REAL, risk_pct REAL, lot_size REAL DEFAULT 0.01, floating_pnl REAL DEFAULT 0.0, realized_pnl REAL, lifecycle_status TEXT NOT NULL DEFAULT \'PUBLISHED\', break_even_status TEXT NOT NULL DEFAULT \'INACTIVE\', break_even_price REAL, locked_profit_usd REAL DEFAULT 0.0, trailing_status TEXT NOT NULL DEFAULT \'INACTIVE\', trailing_sl_price REAL, trailing_distance REAL, exit_price REAL, exit_reason TEXT, instance_id TEXT, raw_payload_json TEXT, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, closed_at TEXT)',
      'CREATE INDEX IF NOT EXISTS idx_bot_signals_symbol ON bot_signals(symbol)',
      'CREATE INDEX IF NOT EXISTS idx_bot_signals_canonical ON bot_signals(canonical_symbol)',
      'CREATE INDEX IF NOT EXISTS idx_bot_signals_status ON bot_signals(lifecycle_status)',
      'CREATE INDEX IF NOT EXISTS idx_bot_signals_ticket ON bot_signals(ticket)',
      'CREATE INDEX IF NOT EXISTS idx_bot_signals_created ON bot_signals(created_at DESC)'
    ];
    for (const sql of safeMigrations) {
      try {
        await db.exec(sql);
      } catch {
        // ignore if already exists
      }
    }
    await seedInitialData(db);
    return db;
  } catch (err) {
    console.warn('[DB Init Error]:', err);
    return null;
  }
}

async function seedInitialData(db: IDatabase) {
  const achievementCount = await db.get<{ count: number }>('SELECT COUNT(*) as count FROM achievements');
  if (!achievementCount || Number(achievementCount.count) === 0) {
    const initialAchievements = [
      { id: 'ach-1', code: 'FIRST_SYNC', title: 'Connected & Synced', description: 'Successfully synchronized your first MT5 trading account.', category: 'CONSISTENCY', xp: 50, icon: 'Zap' },
      { id: 'ach-2', code: 'JOURNAL_STREAK_7', title: '7-Day Discipline', description: 'Maintained a 7-day continuous trade journaling streak.', category: 'DISCIPLINE', xp: 150, icon: 'Flame' },
      { id: 'ach-3', code: 'REVIEW_25_LOSSES', title: 'Loss Master', description: 'Reviewed 25 losing trades to extract key lessons without revenge trading.', category: 'ANALYSIS', xp: 200, icon: 'ShieldCheck' },
      { id: 'ach-4', code: 'RULE_COMPLIANT_50', title: 'Risk Guardian', description: 'Completed 50 trades strictly within configured risk limits.', category: 'RISK_MANAGEMENT', xp: 250, icon: 'Award' },
      { id: 'ach-5', code: 'TRADES_100', title: 'Century Club', description: 'Analyzed over 100 reconstructed positions on BM Forex Hub.', category: 'CONSISTENCY', xp: 300, icon: 'Trophy' }
    ];

    for (const ach of initialAchievements) {
      await db.run(
        `INSERT OR IGNORE INTO achievements (id, code, title, description, category, xp_reward, icon)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [ach.id, ach.code, ach.title, ach.description, ach.category, ach.xp, ach.icon]
      );
    }
  }

  const mistakeCount = await db.get<{ count: number }>('SELECT COUNT(*) as count FROM mistake_tags');
  if (!mistakeCount || Number(mistakeCount.count) === 0) {
    const initialMistakes = [
      { id: 'mst-1', name: 'FOMO Entry', category: 'PSYCHOLOGY', severity: 'HIGH', description: 'Entered out of fear of missing a sudden impulse candle without valid setup.' },
      { id: 'mst-2', name: 'Revenge Trading', category: 'PSYCHOLOGY', severity: 'HIGH', description: 'Took immediate subsequent trade to recover a prior loss.' },
      { id: 'mst-3', name: 'Moved Stop Loss', category: 'RISK', severity: 'HIGH', description: 'Widened or removed initial stop loss when trade moved against bias.' },
      { id: 'mst-4', name: 'Oversized Position', category: 'RISK', severity: 'HIGH', description: 'Violated maximum account risk limit for this execution.' },
      { id: 'mst-5', name: 'Early Exit / Cut Winner', category: 'EXECUTION', severity: 'MEDIUM', description: 'Closed profitable position prematurely due to fear before target.' },
      { id: 'mst-6', name: 'Impatience / Early Entry', category: 'EXECUTION', severity: 'MEDIUM', description: 'Jumped in before full confluence confirmation formed.' },
      { id: 'mst-7', name: 'High-Impact News Gambling', category: 'STRATEGY', severity: 'HIGH', description: 'Held or entered directly through high-volatility red-folder news release.' },
      { id: 'mst-8', name: 'Correct Setup - Valid Loss', category: 'STRATEGY', severity: 'LOW', description: 'Followed system rules completely; market delivered standard statistical loss.' }
    ];

    for (const mst of initialMistakes) {
      await db.run(
        `INSERT OR IGNORE INTO mistake_tags (id, user_id, name, category, severity, description)
         VALUES (?, 'SYSTEM', ?, ?, ?, ?)`,
        [mst.id, mst.name, mst.category, mst.severity, mst.description]
      );
    }
  }
}
