# BM FOREX HUB — AUTHORITATIVE PRODUCTS, PRICING & SUBSCRIPTIONS CATALOG

---

## 1. Authoritative Catalog Source of Truth

The product catalog, pricing, and billing terms are authoritatively defined in BM Forex Hub's core configuration and preserved in `arcadefx/frontend/src/config/plansConfig.ts` and `BM Forex/api/kora-config.php`.

Under no circumstances may client-side checkout requests alter the authoritative pricing defined below.

---

## 2. Product Categories & Pricing Matrix

### Category 1: Trading Signals & Market Intelligence
| Plan Code | Product Name | Price (USD) | Price (KES) | Duration | Billing Type | Features |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `grid_monthly` | Grid Signal — Monthly | **\$25.00** | KES 3,250 | 30 Days | Recurring | SMC signals, Telegram VIP alerts, email digests |
| `grid_lifetime`| Grid Signal — Lifetime | **\$499.00** | KES 64,870 | Lifetime | One-Time | Lifetime access to all current and future signal channels |

### Category 2: Copy Trading Integration
| Plan Code | Product Name | Price (USD) | Price (KES) | Duration | Billing Type | Features |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `copytrading` | Copy Trading Integration | **\$249.00** | KES 32,370 | Lifetime | One-Time | Automated mirror execution on client MT5 accounts |

### Category 3: Forex Academy & Educational Mentorship
| Plan Code | Product Name | Price (USD) | Price (KES) | Duration | Billing Type | Delivery Format |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `classes_online` | Forex Classes — Online | **\$399.00** | KES 51,870 | Lifetime | One-Time | Video curriculum, live webinars, student community |
| `classes_physical`| Forex Classes — Physical| **\$599.00** | KES 77,870 | Lifetime | One-Time | In-person intensive bootcamps and physical classroom training |

### Category 4: Algorithmic Indicator Plans (TradingView Access)
| Plan Code | Product Name | Price (USD) | Duration | TV Indicators Included |
| :--- | :--- | :--- | :--- | :--- |
| `indicator_3m` | BM Quantum Edge — 3 Months | **\$120.00** | 90 Days | Quantum Edge, Liquidity Sweeps, CRT Suite |
| `indicator_6m` | BM Quantum Edge — 6 Months | **\$200.00** | 180 Days | Quantum Edge, Liquidity Sweeps, CRT Suite |
| `indicator_1y` | BM Quantum Edge — 1 Year | **\$350.00** | 365 Days | Quantum Edge, Liquidity Sweeps, CRT Suite |
| `indicator_lifetime`| BM Quantum Edge — Lifetime | **\$600.00** | Lifetime | Quantum Edge, Liquidity Sweeps, CRT Suite |

### Category 5: BM Elites Trading Circle (Private Capital Tier)
| Plan Code | Tier Name | Minimum Capital (USD) | Duration | Program Details |
| :--- | :--- | :--- | :--- | :--- |
| `elite_starter` | BM Elites — Starter | **\$1,000.00** | 365 Days | Private allocation, direct risk manager oversight |
| `elite_intermediate` | BM Elites — Intermediate | **\$2,000.00** | 365 Days | Private allocation, direct risk manager oversight |
| `elite_advanced` | BM Elites — Advanced | **\$3,000.00** | 365 Days | Institutional execution, weekly performance reviews |
| `elite_professional` | BM Elites — Professional | **\$5,000.00** | 365 Days | Institutional execution, custom drawdown thresholds |
| `elite_enterprise` | BM Elites — Enterprise | **\$10,000.00** | 365 Days | VIP capital desk, priority risk reallocation |
| `elite_vip` | BM Elites — VIP | **\$20,000.00** | 365 Days | Dedicated fund executive, bespoke MT5 infrastructure |
| `elite_executive` | BM Elites — Executive | **\$30,000.00** | 365 Days | Bespoke fleet execution across multi-broker venues |
| `elite_master` | BM Elites — Master | **\$50,000.00** | 365 Days | Direct access to primary liquidity pools and trading desk |
| `elite_prestige` | BM Elites — Prestige | **\$100,000.00** | 365 Days | Highest institutional tier; customized execution algorithms |

### Category 6: MT5 Bot Management & Performance OS
| Plan Code | License Tier | Monthly Price | Annual Price | Max Accounts | Max Bot Instances |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `starter` | Starter Bot License | **\$49.00** | **\$470.00** | 1 Account | 1 Instance |
| `pro` | Pro Bot License | **\$99.00** | **\$950.00** | 3 Accounts | 3 Instances |
| `institutional`| Elite Institutional Fleet | **\$249.00** | **\$2,390.00** | 10 Accounts | 10 Instances |

---

## 3. Subscription Entitlement Synchronization

1. **Database Schema:** Entitlements are stored in the shared `public.subscriptions` table.
2. **Harmonized Columns:**
   - `plan_key` (VARCHAR 100) — Unique product code
   - `amount_usd` (NUMERIC 10,2) — Authoritative USD price
   - `amount_kes` (NUMERIC 12,2) — Authoritative KES equivalent
   - `granted_by` (VARCHAR 255) — Admin or payment processor reference
   - `status` (VARCHAR 50) — `active`, `past_due`, `cancelled`, `expired`
   - `expires_at` (TIMESTAMPTZ) — Subscription expiry boundary
3. **Administrative Access:** Admins grant access through `grant_user_subscription()` RPC or the Admin Commerce Tab without directly modifying raw database rows.
