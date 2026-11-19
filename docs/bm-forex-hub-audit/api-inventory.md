# BM FOREX HUB — COMPLETE API ENDPOINT INVENTORY

---

## 1. Overview & Dual-Mounting Contract

All backend routes are mounted simultaneously on `/api/v1/*`, `/v1/*`, and `/api/*` inside `arcadefx/backend/src/app.ts` to ensure compatibility across client fetch calls, serverless rewrites, and external webhooks.

Production Base URL: `/api/v1`

---

## 2. API Routes Catalog

### Auth & User Identity (`/api/v1/auth`)
| Method | Path | Auth Required | Purpose |
| :--- | :--- | :--- | :--- |
| `POST` | `/auth/login` | None | Direct password login (returns JWT) |
| `POST` | `/auth/register` | None | New user registration |
| `POST` | `/auth/refresh` | None | Refresh access token |
| `POST` | `/auth/logout` | None | Invalidate session |
| `GET` | `/auth/session-check` | Bearer Token | Validate current session health |

### Identity Verification & KYC (`/api/v1/kyc`)
| Method | Path | Auth Required | Purpose | Calling Component |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/kyc/status` | Bearer Token | Retrieve user verification status | `KYCPage.tsx` |
| `POST` | `/kyc/session` | Bearer Token | Create new Didit verification session | `KYCPage.tsx` |
| `POST` | `/kyc/webhook` | Webhook Signature | Process Didit verification callbacks | Didit Platform |

### AI Trading Intelligence (`/api/v1/ai`)
| Method | Path | Auth Required | Purpose | Calling Component |
| :--- | :--- | :--- | :--- | :--- |
| `POST` | `/ai/chat` | Bearer Token | Ask AI Trading Coach questions | `ChatContext.tsx` |
| `GET` | `/ai/trader-dna` | Bearer Token | Retrieve quantitative Trader DNA profile | `DashboardPage.tsx` |
| `ALL` | `/ai/market-analysis` | Bearer Token | Generate multi-timeframe SMC & CRT briefing | `ChartsPage.tsx` |

### Market Data & Forex Streams (`/api/v1/forex`)
| Method | Path | Auth Required | Purpose |
| :--- | :--- | :--- | :--- |
| `GET` | `/forex/candles` | None / User | Retrieve OHLCV historical candlestick data |
| `GET` | `/forex/levels` | None / User | Calculate dynamic support, resistance, and pivot levels |
| `GET` | `/forex/conditions` | None / User | Detect market regime (Trending, Range, Volatile) |
| `GET` | `/forex/quotes` | None / User | Current live bid, ask, and spread pips |
| `GET` | `/forex/stream` | None / User | Server-Sent Events (SSE) live price feed |

### Crypto Payments Vault (`/api/v1/payments/crypto`)
| Method | Path | Auth Required | Purpose |
| :--- | :--- | :--- | :--- |
| `GET` | `/payments/crypto/config` | None | Active wallet address, networks, minimum deposits |
| `POST` | `/payments/crypto/invoice` | Bearer Token | Create new Binance USDT payment invoice |
| `GET` | `/payments/crypto/invoice/:id` | Bearer Token | Retrieve invoice payment status and confirmations |
| `POST` | `/payments/crypto/invoice/:id/submit-hash` | Bearer Token | Submit blockchain TX hash for operator audit |
| `GET` | `/payments/crypto/history` | Bearer Token | User crypto deposit transaction history |

### Billing & Commercial Gateway (`/api/v1/billing`)
| Method | Path | Auth Required | Purpose |
| :--- | :--- | :--- | :--- |
| `POST` | `/billing/checkout` | Bearer Token | Initialize KoraPay checkout for cards/M-Pesa |
| `GET` | `/billing/verify/:reference` | Bearer Token | Verify transaction settlement status |
| `GET` | `/billing/plans` | None | Retrieve canonical products catalog |
| `GET` | `/billing/history` | Bearer Token | User subscription billing records |

### MT5 Bridge & Trade Synchronization (`/api/v1/mt5`)
| Method | Path | Auth Required | Purpose |
| :--- | :--- | :--- | :--- |
| `POST` | `/mt5/pair` | Bearer Token | Pair desktop MT5 companion app via 6-digit code |
| `POST` | `/mt5/sync` | Bridge Token | Ingest closed deal tickets from local MT5 client |
| `GET` | `/mt5/status` | Bearer Token | Telemetry status of linked MT5 terminals |

### Trading Journal & Analytics (`/api/v1/trades`, `/api/v1/analytics`)
| Method | Path | Auth Required | Purpose |
| :--- | :--- | :--- | :--- |
| `GET` | `/trades` | Bearer Token | List reconstructed positions with filter/search |
| `GET` | `/trades/:id` | Bearer Token | Retrieve single position trade lifecycle |
| `PATCH` | `/trades/:id` | Bearer Token | Update journal tags, emotions, and setup notes |
| `GET` | `/analytics/overview` | Bearer Token | Win rate, profit factor, drawdown, expectancy |

### Admin Infrastructure (`/api/v1/admin`)
| Method | Path | Auth Required | Purpose |
| :--- | :--- | :--- | :--- |
| `GET` | `/admin/users` | Admin Role | Paginated user accounts list |
| `POST` | `/admin/users/:id/suspend` | Admin Role | Suspend or activate a user account |
| `DELETE` | `/admin/users/:id` | Admin Role | Delete user account and cascade records |
| `GET` | `/admin/indicators` | Admin Role | TradingView indicator access grants list |
| `POST` | `/admin/indicators/grant` | Admin Role | Grant TradingView indicator access |
| `GET` | `/admin/signals` | Admin Role | Live signals publishing management |
| `POST` | `/admin/signals` | Admin Role | Create and publish market signal |
| `GET` | `/admin/elite-enrollments`| Admin Role | View BM Elites member applications |
| `GET` | `/admin/copy-traders` | Admin Role | Managed copy trading account subscriptions |

---

## 3. Serverless Health Diagnostics Contract

- **Endpoint:** `GET /health` or `GET /api/v1/health`
- **Behavior:** Executes a real `SELECT 1` query against Supabase PostgreSQL. If the database is unreachable, returns HTTP 503 `UNAVAILABLE`; when operational, returns HTTP 200 with connection latency and build metadata.
