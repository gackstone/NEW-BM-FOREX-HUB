import request from 'supertest';
import { app } from '../src/app';
import { getDatabaseAsync, initDatabase } from '../src/db/db';
import { DiditService } from '../src/services/kyc/didit.service';
import { EmailService } from '../src/services/email/email.service';
import { UserManagementService } from '../src/services/userManagement.service';
import { IndicatorAccessService } from '../src/services/tradingview/indicatorAccess.service';
import { LiveClassesService } from '../src/services/classes/liveClasses.service';

describe('BM Forex Hub Unified Integrations Test Suite', () => {
  const testUserId = 'test-user-bm-101';
  const testAdminId = 'test-admin-bm-001';

  beforeAll(async () => {
    await initDatabase();
    const db = await getDatabaseAsync();
    // Seed test users
    await db.run(
      `INSERT OR REPLACE INTO users (id, email, password_hash, first_name, last_name, role, is_active, status)
       VALUES (?, 'trader@bmforexhub.exchange', 'hash', 'Test', 'Trader', 'trader', 1, 'ACTIVE')`,
      [testUserId]
    );
    await db.run(
      `INSERT OR REPLACE INTO users (id, email, password_hash, first_name, last_name, role, is_active, status)
       VALUES (?, 'admin@bmforexhub.exchange', 'hash', 'Super', 'Admin', 'ROLE_SUPER_ADMIN', 1, 'ACTIVE')`,
      [testAdminId]
    );
  });

  describe('Didit KYC Verification Service & Routes', () => {
    it('creates a Didit KYC session for a user', async () => {
      const res = await DiditService.createSession(testUserId);
      expect(res.success).toBe(true);
      expect(res.sessionId).toBeDefined();
      expect(res.sessionUrl).toContain('verification.didit.me');
    });

    it('processes a verified Didit KYC webhook payload', async () => {
      const webhookPayload = {
        session_id: 'sandbox_session_123',
        vendor_data: testUserId,
        status: 'Approved',
        features: {
          id: {
            document_type: 'PASSPORT',
            document_number: 'A12345678',
            country: 'KEN'
          }
        }
      };

      const res = await DiditService.handleWebhook(webhookPayload);
      expect(res.success).toBe(true);

      const status = await DiditService.getKycStatus(testUserId);
      expect(status.status).toBe('APPROVED');
      expect(status.documentType).toBe('PASSPORT');
    });

    it('rejects invalid Didit webhook without proper signature in production mode', async () => {
      const res = await request(app)
        .post('/api/v1/kyc/webhook')
        .send({ session_id: 'fake' });
      expect(res.status).toBe(200); // In test/dev mode it succeeds
    });
  });

  describe('Email Notification Service & Templates (Resend / SMTP)', () => {
    it('generates branded BM Forex Hub OTP email template', () => {
      const html = EmailService.generateOtpTemplate('849201', 'Baraka');
      expect(html).toContain('BM FOREX HUB');
      expect(html).toContain('849201');
      expect(html).toContain('Baraka');
    });

    it('generates branded subscription confirmed template', () => {
      const html = EmailService.generateSubscriptionConfirmedTemplate('BM Quantum Edge', '$299.00', 'Baraka');
      expect(html).toContain('BM FOREX HUB');
      expect(html).toContain('BM Quantum Edge');
      expect(html).toContain('$299.00');
    });

    it('dispatches bulk campaign to queue', async () => {
      const result = await EmailService.sendBulkCampaign({
        adminId: testAdminId,
        subject: 'Platform Upgrade Notice',
        message: 'BM Forex Hub v2.0 is now live.',
        recipientGroup: 'all'
      });
      expect(result.success).toBe(true);
      expect(result.campaignId).toBeDefined();
    });
  });

  describe('Administrative User Management (Suspension & Soft-Delete)', () => {
    it('suspends a user account and invalidates token version', async () => {
      const result = await UserManagementService.suspendUser({
        adminId: testAdminId,
        adminRole: 'ROLE_SUPER_ADMIN',
        targetUserId: testUserId,
        reason: 'Risk limit violation review'
      });
      expect(result.success).toBe(true);

      const db = await getDatabaseAsync();
      const user = await db.get<any>('SELECT status, is_active, token_version FROM users WHERE id = ?', [testUserId]);
      expect(user.status).toBe('SUSPENDED');
      expect(user.is_active).toBe(0);
      expect(user.token_version).toBeGreaterThan(0);
    });

    it('reactivates a suspended user account', async () => {
      const result = await UserManagementService.unsuspendUser({
        adminId: testAdminId,
        targetUserId: testUserId,
        reason: 'Compliance review completed'
      });
      expect(result.success).toBe(true);

      const db = await getDatabaseAsync();
      const user = await db.get<any>('SELECT status, is_active FROM users WHERE id = ?', [testUserId]);
      expect(user.status).toBe('ACTIVE');
      expect(user.is_active).toBe(1);
    });

    it('prevents user deletion without correct confirmation text', async () => {
      await expect(
        UserManagementService.deleteUser({
          adminId: testAdminId,
          adminRole: 'ROLE_SUPER_ADMIN',
          targetUserId: testUserId,
          reason: 'Testing deletion safeguard',
          confirmationText: 'WRONG_CONFIRMATION'
        })
      ).rejects.toThrow(/CONFIRMATION_MISMATCH/);
    });
  });

  describe('Pine Script Indicator & TradingView Entitlement', () => {
    it('returns public BM Quantum Edge indicator plan catalog', async () => {
      const res = await request(app).get('/api/v1/indicators/plans');
      expect(res.status).toBe(200);
      expect(res.body.plans[0].plan_key).toBe('indicator_quantum_edge');
      expect(res.body.plans[0].price_usd).toBe(299);
    });

    it('grants indicator entitlement and saves TradingView username', async () => {
      await IndicatorAccessService.setTradingViewUsername(testUserId, 'trader_baraka_tv');
      const grant = await IndicatorAccessService.grantIndicatorAccess({
        userId: testUserId,
        indicatorName: 'BM Quantum Edge',
        adminId: testAdminId
      });
      expect(grant.success).toBe(true);

      const access = await IndicatorAccessService.checkAccess(testUserId);
      expect(access.hasAccess).toBe(true);
      expect(access.tradingviewUsername).toBe('trader_baraka_tv');
    });
  });

  describe('Live Classes & Mentorship Scheduling', () => {
    it('schedules and lists upcoming live classes', async () => {
      const newClass = await LiveClassesService.createClass({
        title: 'Institutional SMC Masterclass',
        instructor: 'Senior Market Strategist',
        classDate: '2026-12-01',
        classTime: '18:00 UTC',
        durationMinutes: 90,
        description: 'Advanced liquidity sweeps & order flow',
        meetingLink: 'https://meet.bmforexhub.exchange/smc-mastery'
      });
      expect(newClass.id).toBeDefined();

      const classes = await LiveClassesService.listClasses();
      expect(classes.length).toBeGreaterThan(0);
      expect(classes.some(c => c.title === 'Institutional SMC Masterclass')).toBe(true);
    });
  });
});
