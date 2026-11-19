/**
 * Comprehensive Products & Subscription Plans Catalog Configuration
 * Hard Rule 4: Do not hardcode prices in business logic code.
 * Preserves 100% of canonical products, pricing, and billing terms from BM Forex Hub.
 */

export interface PlanConfig {
  code: string;
  name: string;
  category: 'bot' | 'copytrading' | 'signals' | 'indicators' | 'classes' | 'elites';
  billingType: 'recurring' | 'one_time';
  durationDays: number;
  description: string;
  priceMonthlyCents: number; // in USD cents ($25.00 = 2500)
  priceAnnualCents: number;
  currency: string;
  maxInstances: number;
  maxAccounts: number;
  features: {
    paperTrading?: boolean;
    liveExecution?: boolean;
    telegramAlerts?: boolean;
    emailAlerts?: boolean;
    botAssistant?: boolean;
    customRiskCeilings?: boolean;
    multiVpsSupport?: boolean;
    prioritySupport?: boolean;
    fullAuditLogs?: boolean;
    [key: string]: boolean | undefined;
  };
}

export const SUBSCRIPTION_PLANS: PlanConfig[] = [
  // ── 1. AUTOMATED BOT EXECUTION & RISK PLATFORM ─────────────────────
  {
    code: 'starter',
    name: 'Starter Bot License',
    category: 'bot',
    billingType: 'recurring',
    durationDays: 30,
    description: 'Essential automated execution & monitoring for single-account traders.',
    priceMonthlyCents: 4900, // $49.00 / month
    priceAnnualCents: 47000, // $470.00 / year
    currency: 'USD',
    maxInstances: 1,
    maxAccounts: 1,
    features: {
      paperTrading: true,
      liveExecution: true,
      telegramAlerts: false,
      emailAlerts: true,
      botAssistant: true,
      customRiskCeilings: true,
      multiVpsSupport: false,
      prioritySupport: false,
      fullAuditLogs: false
    }
  },
  {
    code: 'pro',
    name: 'Pro Bot License',
    category: 'bot',
    billingType: 'recurring',
    durationDays: 30,
    description: 'Advanced multi-account trading with Telegram notifications and deep telemetry.',
    priceMonthlyCents: 9900, // $99.00 / month
    priceAnnualCents: 95000, // $950.00 / year
    currency: 'USD',
    maxInstances: 3,
    maxAccounts: 3,
    features: {
      paperTrading: true,
      liveExecution: true,
      telegramAlerts: true,
      emailAlerts: true,
      botAssistant: true,
      customRiskCeilings: true,
      multiVpsSupport: true,
      prioritySupport: true,
      fullAuditLogs: true
    }
  },
  {
    code: 'institutional',
    name: 'Elite Institutional Fleet',
    category: 'bot',
    billingType: 'recurring',
    durationDays: 30,
    description: 'High-capacity bot orchestration across proprietary desks and multi-VPS fleets.',
    priceMonthlyCents: 24900, // $249.00 / month
    priceAnnualCents: 239000, // $2,390.00 / year
    currency: 'USD',
    maxInstances: 10,
    maxAccounts: 10,
    features: {
      paperTrading: true,
      liveExecution: true,
      telegramAlerts: true,
      emailAlerts: true,
      botAssistant: true,
      customRiskCeilings: true,
      multiVpsSupport: true,
      prioritySupport: true,
      fullAuditLogs: true
    }
  },

  // ── 2. COPY TRADING INTEGRATION ────────────────────────────────────
  {
    code: 'copytrading',
    name: 'Copy Trading Integration',
    category: 'copytrading',
    billingType: 'one_time',
    durationDays: 36500, // Lifetime
    description: 'Fully automated, professionally managed SMC copy trading integration.',
    priceMonthlyCents: 24900, // $249.00 one-time
    priceAnnualCents: 24900,
    currency: 'USD',
    maxInstances: 1,
    maxAccounts: 2,
    features: {
      liveExecution: true,
      emailAlerts: true,
      prioritySupport: true
    }
  },

  // ── 3. TRADING SIGNALS ─────────────────────────────────────────────
  {
    code: 'grid_monthly',
    name: 'Grid Signal — Monthly',
    category: 'signals',
    billingType: 'recurring',
    durationDays: 30,
    description: 'Live institutional Smart Money Concept (SMC) signals and market intelligence.',
    priceMonthlyCents: 2500, // $25.00 / month
    priceAnnualCents: 25000,
    currency: 'USD',
    maxInstances: 1,
    maxAccounts: 1,
    features: {
      telegramAlerts: true,
      emailAlerts: true
    }
  },
  {
    code: 'grid_lifetime',
    name: 'Grid Signal — Lifetime',
    category: 'signals',
    billingType: 'one_time',
    durationDays: 36500, // Lifetime
    description: 'Full lifetime access to live SMC trade signals, ECB data feeds, and entry levels.',
    priceMonthlyCents: 49900, // $499.00 one-time
    priceAnnualCents: 49900,
    currency: 'USD',
    maxInstances: 1,
    maxAccounts: 1,
    features: {
      telegramAlerts: true,
      emailAlerts: true,
      prioritySupport: true
    }
  },

  // ── 4. TRADINGVIEW PINE SCRIPT INDICATOR ────────────────────────────
  {
    code: 'indicator_quantum_edge',
    name: 'BM Quantum Edge',
    category: 'indicators',
    billingType: 'one_time',
    durationDays: 36500, // Lifetime
    description: 'Multi-engine algorithmic indicator suite with institutional supply/demand zones.',
    priceMonthlyCents: 29900, // $299.00 one-time
    priceAnnualCents: 29900,
    currency: 'USD',
    maxInstances: 1,
    maxAccounts: 5,
    features: {
      liveExecution: true,
      telegramAlerts: true,
      emailAlerts: true,
      prioritySupport: true
    }
  },

  // ── 5. FOREX CLASSES & MENTORSHIP ──────────────────────────────────
  {
    code: 'classes_online',
    name: 'Forex Classes — Online Masterclass',
    category: 'classes',
    billingType: 'one_time',
    durationDays: 36500, // Lifetime
    description: 'Beginner to advanced SMC curriculum, live mentorship webinars, and strategy reviews.',
    priceMonthlyCents: 39900, // $399.00 one-time
    priceAnnualCents: 39900,
    currency: 'USD',
    maxInstances: 1,
    maxAccounts: 1,
    features: {
      emailAlerts: true,
      prioritySupport: true
    }
  },
  {
    code: 'classes_physical',
    name: 'Forex Classes — Physical Immersion',
    category: 'classes',
    billingType: 'one_time',
    durationDays: 36500, // Lifetime
    description: 'In-person classroom training, live trading desk sessions, and direct mentorship.',
    priceMonthlyCents: 59900, // $599.00 one-time
    priceAnnualCents: 59900,
    currency: 'USD',
    maxInstances: 1,
    maxAccounts: 1,
    features: {
      emailAlerts: true,
      prioritySupport: true
    }
  },

  // ── 6. BM ELITES MANAGED INVESTMENT TIERS ──────────────────────────
  {
    code: 'elite_starter',
    name: 'BM Elites — $1,000 USD Starter',
    category: 'elites',
    billingType: 'one_time',
    durationDays: 36500,
    description: 'BM Elites Starter Capital Allocation (125,000 KES equivalent).',
    priceMonthlyCents: 100000, // $1,000.00
    priceAnnualCents: 100000,
    currency: 'USD',
    maxInstances: 1,
    maxAccounts: 1,
    features: {
      prioritySupport: true,
      fullAuditLogs: true
    }
  },
  {
    code: 'elite_intermediate',
    name: 'BM Elites — $2,000 USD Intermediate',
    category: 'elites',
    billingType: 'one_time',
    durationDays: 36500,
    description: 'BM Elites Intermediate Capital Allocation (250,000 KES equivalent).',
    priceMonthlyCents: 200000, // $2,000.00
    priceAnnualCents: 200000,
    currency: 'USD',
    maxInstances: 1,
    maxAccounts: 1,
    features: {
      prioritySupport: true,
      fullAuditLogs: true
    }
  },
  {
    code: 'elite_advanced',
    name: 'BM Elites — $3,000 USD Advanced',
    category: 'elites',
    billingType: 'one_time',
    durationDays: 36500,
    description: 'BM Elites Advanced Capital Allocation (375,000 KES equivalent).',
    priceMonthlyCents: 300000, // $3,000.00
    priceAnnualCents: 300000,
    currency: 'USD',
    maxInstances: 1,
    maxAccounts: 1,
    features: {
      prioritySupport: true,
      fullAuditLogs: true
    }
  },
  {
    code: 'elite_professional',
    name: 'BM Elites — $5,000 USD Professional',
    category: 'elites',
    billingType: 'one_time',
    durationDays: 36500,
    description: 'BM Elites Professional Capital Allocation (625,000 KES equivalent).',
    priceMonthlyCents: 500000, // $5,000.00
    priceAnnualCents: 500000,
    currency: 'USD',
    maxInstances: 1,
    maxAccounts: 1,
    features: {
      prioritySupport: true,
      fullAuditLogs: true
    }
  },
  {
    code: 'elite_premium',
    name: 'BM Elites — $6,000 USD Premium',
    category: 'elites',
    billingType: 'one_time',
    durationDays: 36500,
    description: 'BM Elites Premium Capital Allocation (750,000 KES equivalent).',
    priceMonthlyCents: 600000, // $6,000.00
    priceAnnualCents: 600000,
    currency: 'USD',
    maxInstances: 1,
    maxAccounts: 1,
    features: {
      prioritySupport: true,
      fullAuditLogs: true
    }
  },
  {
    code: 'elite_elite',
    name: 'BM Elites — $10,000 USD Ultimate VIP',
    category: 'elites',
    billingType: 'one_time',
    durationDays: 36500,
    description: 'BM Elites Ultimate VIP Capital Allocation (1,250,000 KES equivalent).',
    priceMonthlyCents: 1000000, // $10,000.00
    priceAnnualCents: 1000000,
    currency: 'USD',
    maxInstances: 1,
    maxAccounts: 1,
    features: {
      prioritySupport: true,
      fullAuditLogs: true
    }
  }
];

export const getPlanByCode = (code: string): PlanConfig | undefined => {
  if (!code) return undefined;
  const clean = code.toLowerCase().trim();
  if (['indicator_vip', 'indicator_gold', 'indicator_silver'].includes(clean)) {
    return SUBSCRIPTION_PLANS.find(p => p.code === 'indicator_quantum_edge');
  }
  return SUBSCRIPTION_PLANS.find(p => p.code.toLowerCase() === clean);
};

export const ALL_PLANS = SUBSCRIPTION_PLANS;
export const getPlanConfig = getPlanByCode;

export default SUBSCRIPTION_PLANS;
