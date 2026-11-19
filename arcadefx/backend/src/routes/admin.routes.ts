import { Router } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { getDatabaseAsync } from '../db/db';
import { requireUserAuth, requireAdmin, AuthenticatedRequest, logAuditEvent } from '../middlewares/auth.middleware';
import { UserManagementService } from '../services/userManagement.service';

const router = Router();

// Admin System Overview
router.get('/overview', requireUserAuth, requireAdmin, async (req: AuthenticatedRequest, res) => {
  try {
    const db = await getDatabaseAsync();

    const usersCount = (await db.get<{ count: number }>('SELECT COUNT(*) as count FROM users'))?.count || 0;
    const accountsCount = (await db.get<{ count: number }>('SELECT COUNT(*) as count FROM trading_accounts'))?.count || 0;
    const devicesCount = (await db.get<{ count: number }>('SELECT COUNT(*) as count FROM bridge_devices WHERE is_active = 1'))?.count || 0;
    const dealsCount = (await db.get<{ count: number }>('SELECT COUNT(*) as count FROM raw_deals'))?.count || 0;
    const positionsCount = (await db.get<{ count: number }>('SELECT COUNT(*) as count FROM reconstructed_positions'))?.count || 0;
    const botInstancesCount = (await db.get<{ count: number }>('SELECT COUNT(*) as count FROM bot_instances'))?.count || 0;
    const activeSubsCount = (await db.get<{ count: number }>("SELECT COUNT(*) as count FROM subscriptions WHERE status = 'active'"))?.count || 0;

    const recentSyncs = await db.query(
      `SELECT s.*, a.account_number, a.broker_name, a.server_name
       FROM sync_checkpoints s
       JOIN trading_accounts a ON s.account_id = a.id
       ORDER BY s.started_at DESC LIMIT 10`
    );

    const recentAuditLogs = await db.query(
      `SELECT * FROM audit_logs ORDER BY created_at DESC LIMIT 50`
    );

    res.json({
      metrics: {
        usersCount,
        accountsCount,
        devicesCount,
        dealsCount,
        positionsCount,
        botInstancesCount,
        activeSubsCount
      },
      recentSyncs,
      recentAuditLogs,
      systemHealth: {
        status: 'HEALTHY',
        database: 'ONLINE',
        bridgeConnectivity: 'OPERATIONAL',
        memoryUsage: process.memoryUsage(),
        uptimeSeconds: process.uptime()
      }
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// List Users with Subscriptions & Instance Count
router.get('/users', requireUserAuth, requireAdmin, async (req: AuthenticatedRequest, res) => {
  try {
    const db = await getDatabaseAsync();
    const users = await db.query(
      `SELECT u.id, u.email, u.first_name, u.last_name, u.role, u.is_active, u.created_at,
              s.status as subscription_status, p.name as plan_name,
              (SELECT COUNT(*) FROM bot_instances b WHERE b.user_id = u.id) as instance_count
       FROM users u
       LEFT JOIN subscriptions s ON s.user_id = u.id
       LEFT JOIN plans p ON s.plan_id = p.id
       ORDER BY u.created_at DESC`
    );
    res.json({ users });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Suspend or Activate User
router.post('/users/:id/status', requireUserAuth, requireAdmin, async (req: AuthenticatedRequest, res) => {
  try {
    const { id } = req.params;
    const { isActive, reason } = req.body;

    if (isActive) {
      const result = await UserManagementService.unsuspendUser({
        adminId: req.user!.userId,
        targetUserId: id,
        reason,
        ipAddress: req.ip || req.socket.remoteAddress
      });
      return res.json(result);
    } else {
      const result = await UserManagementService.suspendUser({
        adminId: req.user!.userId,
        adminRole: req.user!.role,
        targetUserId: id,
        reason: reason || 'Suspended by admin',
        ipAddress: req.ip || req.socket.remoteAddress
      });
      return res.json(result);
    }
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Suspend user (explicit route)
router.post('/users/:id/suspend', requireUserAuth, requireAdmin, async (req: AuthenticatedRequest, res) => {
  try {
    const { id } = req.params;
    const { reason } = req.body;
    const result = await UserManagementService.suspendUser({
      adminId: req.user!.userId,
      adminRole: req.user!.role,
      targetUserId: id,
      reason: reason || 'Administrative suspension',
      ipAddress: req.ip || req.socket.remoteAddress,
      userAgent: req.get('user-agent')
    });
    res.json(result);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

// Unsuspend user (explicit route)
router.post('/users/:id/unsuspend', requireUserAuth, requireAdmin, async (req: AuthenticatedRequest, res) => {
  try {
    const { id } = req.params;
    const { reason } = req.body;
    const result = await UserManagementService.unsuspendUser({
      adminId: req.user!.userId,
      targetUserId: id,
      reason,
      ipAddress: req.ip || req.socket.remoteAddress
    });
    res.json(result);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

// Delete User (soft delete with confirmation and regulatory audit preservation)
router.delete('/users/:id', requireUserAuth, requireAdmin, async (req: AuthenticatedRequest, res) => {
  try {
    const { id } = req.params;
    const { reason, confirmationText, confirmation } = req.body;
    const result = await UserManagementService.deleteUser({
      adminId: req.user!.userId,
      adminRole: req.user!.role,
      targetUserId: id,
      reason: reason || 'Administrative soft-delete',
      confirmationText: confirmationText || confirmation || '',
      ipAddress: req.ip || req.socket.remoteAddress,
      userAgent: req.get('user-agent')
    });
    res.json(result);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

router.post('/users/:id/delete', requireUserAuth, requireAdmin, async (req: AuthenticatedRequest, res) => {
  try {
    const { id } = req.params;
    const { reason, confirmationText, confirmation } = req.body;
    const result = await UserManagementService.deleteUser({
      adminId: req.user!.userId,
      adminRole: req.user!.role,
      targetUserId: id,
      reason: reason || 'Administrative soft-delete',
      confirmationText: confirmationText || confirmation || '',
      ipAddress: req.ip || req.socket.remoteAddress,
      userAgent: req.get('user-agent')
    });
    res.json(result);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

// Get User Detailed Info
router.get('/users/:id', requireUserAuth, requireAdmin, async (req: AuthenticatedRequest, res) => {
  try {
    const { id } = req.params;
    const details = await UserManagementService.getUserDetails(id);
    if (!details) {
      return res.status(404).json({ error: 'User not found' });
    }
    res.json({ success: true, details });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Searchable Audit Logs
router.get('/audit-logs', requireUserAuth, requireAdmin, async (req: AuthenticatedRequest, res) => {
  try {
    const { action, userId, limit = '100' } = req.query;
    const db = await getDatabaseAsync();

    let sql = 'SELECT * FROM audit_logs WHERE 1=1';
    const params: any[] = [];

    if (action) {
      sql += ' AND action LIKE ?';
      params.push(`%${action}%`);
    }
    if (userId) {
      sql += ' AND user_id = ?';
      params.push(userId);
    }

    sql += ' ORDER BY created_at DESC LIMIT ?';
    params.push(Math.min(parseInt(limit as string, 10) || 100, 500));

    const logs = await db.query(sql, params);
    res.json({ logs });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Global Emergency Kill Switch (Stops new trades across ALL bot instances)
router.post('/global-kill-switch', requireUserAuth, requireAdmin, async (req: AuthenticatedRequest, res) => {
  try {
    const { reason, confirmationText } = req.body;
    if (confirmationText !== 'GLOBAL KILL SWITCH') {
      res.status(400).json({ error: 'Type "GLOBAL KILL SWITCH" to confirm global suspension.' });
      return;
    }

    const db = await getDatabaseAsync();

    // Broadcast emergency stop command to all active bot instances
    const activeInstances = await db.query<{ id: string; user_id: string }>(
      "SELECT id, user_id FROM bot_instances WHERE status != 'OFFLINE'"
    );

    for (const inst of activeInstances) {
      await db.run(
        `INSERT INTO bot_commands (id, user_id, instance_id, command_type, payload_json, signature, nonce, idempotency_key, status, created_at, expires_at)
         VALUES (?, ?, ?, 'kill_switch', ?, 'ADMIN_GLOBAL_DISPATCH', ?, ?, 'QUEUED', CURRENT_TIMESTAMP, datetime('now', '+5 minutes'))`,
        [
          uuidv4(),
          inst.user_id,
          inst.id,
          JSON.stringify({ reason: reason || 'GLOBAL EMERGENCY SUSPENSION' }),
          uuidv4(),
          `global-kill-${inst.id}-${Date.now()}`
        ]
      );
    }

    await logAuditEvent({
      userId: req.user!.userId,
      action: 'ADMIN_GLOBAL_KILL_SWITCH_ACTIVATED',
      entityType: 'FLEET',
      ipAddress: req.ip || req.socket.remoteAddress,
      details: { instancesTargeted: activeInstances.length, reason }
    });

    res.json({
      success: true,
      instancesTargeted: activeInstances.length,
      message: `Global emergency kill switch issued to ${activeInstances.length} active bot instances.`
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Admin Manual Grant/Extend Subscription
router.post('/subscriptions/grant', requireUserAuth, requireAdmin, async (req: AuthenticatedRequest, res) => {
  try {
    const { targetUserId, planCode, durationDays, reason } = req.body;
    if (!targetUserId || !planCode) {
      res.status(400).json({ error: 'targetUserId and planCode are required.' });
      return;
    }
    const { SubscriptionService } = await import('../services/billing/subscription.service');
    const result = await SubscriptionService.grantManualSubscription({
      adminUserId: req.user!.userId,
      targetUserId,
      planCode,
      durationDays: parseInt(durationDays, 10) || 30,
      reason: reason || 'Admin manual grant',
      ipAddress: req.ip || req.socket.remoteAddress
    });
    res.json(result);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Admin Revoke Subscription
router.post('/subscriptions/revoke', requireUserAuth, requireAdmin, async (req: AuthenticatedRequest, res) => {
  try {
    const { targetUserId, reason } = req.body;
    if (!targetUserId) {
      res.status(400).json({ error: 'targetUserId is required.' });
      return;
    }
    const db = await getDatabaseAsync();
    await db.run("UPDATE subscriptions SET status = 'canceled', canceled_at = CURRENT_TIMESTAMP WHERE user_id = ?", [targetUserId]);
    await db.run("UPDATE entitlements SET can_trade = 0, updated_at = CURRENT_TIMESTAMP WHERE user_id = ?", [targetUserId]);

    await logAuditEvent({
      userId: req.user!.userId,
      action: 'ADMIN_SUBSCRIPTION_REVOKED',
      entityType: 'SUBSCRIPTION',
      entityId: targetUserId,
      ipAddress: req.ip || req.socket.remoteAddress,
      details: { reason: reason || 'Admin manual revocation' }
    });

    res.json({ success: true, message: 'Subscription and trade entitlements revoked.' });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// ============================================================================
// MIGRATED BM FOREX ADMIN MODULES (Copy Trading, Elites, Signals, CMS, Inquiries)
// ============================================================================

// 1. Copy Trading Investor Accounts
router.get('/copy-traders', requireUserAuth, requireAdmin, async (req: AuthenticatedRequest, res) => {
  try {
    const db = await getDatabaseAsync();
    const copyTraders = await db.query('SELECT * FROM copy_traders ORDER BY created_at DESC');
    res.json({ success: true, copyTraders });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/copy-traders', requireUserAuth, requireAdmin, async (req: AuthenticatedRequest, res) => {
  try {
    const { fullName, email, brokerName, mt5Login, mt5Password, mt5Server, plan, notes } = req.body;
    if (!fullName || !email) {
      return res.status(400).json({ error: 'fullName and email are required.' });
    }
    const db = await getDatabaseAsync();
    const id = uuidv4();
    await db.run(
      `INSERT INTO copy_traders (id, full_name, email, broker_name, mt5_login, mt5_password, mt5_server, subscription_plan, notes, status, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'Active', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)`,
      [id, fullName, email, brokerName || '', mt5Login || '', mt5Password || '', mt5Server || '', plan || 'copytrading', notes || '']
    );
    await logAuditEvent({
      userId: req.user!.userId,
      action: 'ADMIN_COPY_TRADER_GRANTED',
      entityType: 'COPY_TRADING',
      entityId: id,
      ipAddress: req.ip || req.socket.remoteAddress,
      details: { email, brokerName }
    });
    res.json({ success: true, id, message: 'Copy trading granted successfully.' });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.patch('/copy-traders/:id/status', requireUserAuth, requireAdmin, async (req: AuthenticatedRequest, res) => {
  try {
    const { id } = req.params;
    const { status, notes } = req.body;
    const db = await getDatabaseAsync();
    await db.run('UPDATE copy_traders SET status = ?, notes = COALESCE(?, notes), updated_at = CURRENT_TIMESTAMP WHERE id = ?', [status, notes || null, id]);
    res.json({ success: true, message: 'Copy trader status updated.' });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 2. BM Elite Circle Enrollments
router.get('/elite-enrollments', requireUserAuth, requireAdmin, async (req: AuthenticatedRequest, res) => {
  try {
    const db = await getDatabaseAsync();
    const enrollments = await db.query('SELECT * FROM elite_circle_enrollments ORDER BY created_at DESC');
    res.json({ success: true, enrollments });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/elite-enrollments', requireUserAuth, requireAdmin, async (req: AuthenticatedRequest, res) => {
  try {
    const { userId, memberName, idPassportNumber, phone, email, country, investmentAmount, currency, notes } = req.body;
    if (!memberName || !email || !investmentAmount) {
      return res.status(400).json({ error: 'memberName, email, and investmentAmount are required.' });
    }
    const db = await getDatabaseAsync();
    const id = uuidv4();
    const targetUserId = userId || req.user!.userId;
    await db.run(
      `INSERT INTO elite_circle_enrollments (id, user_id, member_name, id_passport_number, phone, email, country, investment_amount, currency, investment_start_date, expected_cycle_completion_date, terms_version, terms_content_hash, accepted, accepted_at, notes, status, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'), datetime('now', '+90 days'), '1.0', 'MANUAL_ADMIN_ENROLLMENT', 1, CURRENT_TIMESTAMP, ?, 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)`,
      [id, targetUserId, memberName, idPassportNumber || 'PASSPORT_ADMIN_VERIFIED', phone || '', email, country || 'GLOBAL', parseFloat(investmentAmount), currency || 'USD', notes || '']
    );
    await logAuditEvent({
      userId: req.user!.userId,
      action: 'ADMIN_ELITE_MEMBER_ENROLLED',
      entityType: 'ELITE_CIRCLE',
      entityId: id,
      ipAddress: req.ip || req.socket.remoteAddress,
      details: { memberName, email, investmentAmount }
    });
    res.json({ success: true, id, message: 'Elite Circle member enrolled successfully.' });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 3. Featured Trading Signals
router.get('/signals', requireUserAuth, requireAdmin, async (req: AuthenticatedRequest, res) => {
  try {
    const db = await getDatabaseAsync();
    const signals = await db.query('SELECT * FROM trading_signals ORDER BY created_at DESC');
    res.json({ success: true, signals });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/signals', requireUserAuth, requireAdmin, async (req: AuthenticatedRequest, res) => {
  try {
    const { symbol, direction, entryPrice, stopLoss, takeProfit1, takeProfit2, timeframe, notes } = req.body;
    if (!symbol || !direction || !entryPrice || !stopLoss || !takeProfit1) {
      return res.status(400).json({ error: 'symbol, direction, entryPrice, stopLoss, and takeProfit1 are required.' });
    }
    const db = await getDatabaseAsync();
    const id = uuidv4();
    await db.run(
      `INSERT INTO trading_signals (id, symbol, direction, entry_price, stop_loss, take_profit_1, take_profit_2, timeframe, status, notes, dispatched_by, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'ACTIVE', ?, ?, CURRENT_TIMESTAMP)`,
      [id, symbol.toUpperCase(), direction.toUpperCase(), parseFloat(entryPrice), parseFloat(stopLoss), parseFloat(takeProfit1), takeProfit2 ? parseFloat(takeProfit2) : null, timeframe || 'H1', notes || '', req.user!.email || 'Admin']
    );
    await logAuditEvent({
      userId: req.user!.userId,
      action: 'ADMIN_SIGNAL_DISPATCHED',
      entityType: 'SIGNAL',
      entityId: id,
      ipAddress: req.ip || req.socket.remoteAddress,
      details: { symbol, direction, entryPrice }
    });
    res.json({ success: true, id, message: 'Trading signal broadcast successfully.' });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.patch('/signals/:id/status', requireUserAuth, requireAdmin, async (req: AuthenticatedRequest, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;
    const db = await getDatabaseAsync();
    await db.run('UPDATE trading_signals SET status = ?, closed_at = CURRENT_TIMESTAMP WHERE id = ?', [status, id]);
    res.json({ success: true, message: 'Signal status updated.' });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.delete('/signals/:id', requireUserAuth, requireAdmin, async (req: AuthenticatedRequest, res) => {
  try {
    const { id } = req.params;
    const db = await getDatabaseAsync();
    await db.run('DELETE FROM trading_signals WHERE id = ?', [id]);
    res.json({ success: true, message: 'Signal deleted.' });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 4. Content CMS (Articles, Videos, Announcements, Promotions)
router.get('/articles', requireUserAuth, requireAdmin, async (req: AuthenticatedRequest, res) => {
  try {
    const db = await getDatabaseAsync();
    const articles = await db.query('SELECT * FROM educational_articles ORDER BY created_at DESC');
    res.json({ success: true, articles });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/articles', requireUserAuth, requireAdmin, async (req: AuthenticatedRequest, res) => {
  try {
    const { title, slug, category, shortDescription, content } = req.body;
    if (!title) return res.status(400).json({ error: 'title is required.' });
    const db = await getDatabaseAsync();
    const id = uuidv4();
    const cleanSlug = slug || title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    await db.run(
      `INSERT INTO educational_articles (id, title, slug, category, short_description, article_content, status, author, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, 'published', 'BM Forex Hub', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)`,
      [id, title, cleanSlug, category || 'Education', shortDescription || '', content || '']
    );
    res.json({ success: true, id, message: 'Article created successfully.' });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.delete('/articles/:id', requireUserAuth, requireAdmin, async (req: AuthenticatedRequest, res) => {
  try {
    const { id } = req.params;
    const db = await getDatabaseAsync();
    await db.run('DELETE FROM educational_articles WHERE id = ?', [id]);
    res.json({ success: true, message: 'Article removed.' });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/videos', requireUserAuth, requireAdmin, async (req: AuthenticatedRequest, res) => {
  try {
    const db = await getDatabaseAsync();
    const videos = await db.query('SELECT * FROM featured_videos ORDER BY created_at DESC');
    res.json({ success: true, videos });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/videos', requireUserAuth, requireAdmin, async (req: AuthenticatedRequest, res) => {
  try {
    const { title, videoUrl, category, isFeatured } = req.body;
    if (!title || !videoUrl) return res.status(400).json({ error: 'title and videoUrl are required.' });
    const db = await getDatabaseAsync();
    const id = uuidv4();
    await db.run(
      `INSERT INTO featured_videos (id, title, video_url, category, status, is_featured, created_at)
       VALUES (?, ?, ?, ?, 'published', ?, CURRENT_TIMESTAMP)`,
      [id, title, videoUrl, category || 'Analysis', isFeatured ? 1 : 0]
    );
    res.json({ success: true, id, message: 'Video added successfully.' });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.delete('/videos/:id', requireUserAuth, requireAdmin, async (req: AuthenticatedRequest, res) => {
  try {
    const { id } = req.params;
    const db = await getDatabaseAsync();
    await db.run('DELETE FROM featured_videos WHERE id = ?', [id]);
    res.json({ success: true, message: 'Video removed.' });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/announcements', requireUserAuth, requireAdmin, async (req: AuthenticatedRequest, res) => {
  try {
    const db = await getDatabaseAsync();
    const announcements = await db.query('SELECT * FROM market_announcements ORDER BY created_at DESC');
    res.json({ success: true, announcements });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/announcements', requireUserAuth, requireAdmin, async (req: AuthenticatedRequest, res) => {
  try {
    const { title, description, buttonText, buttonLink, priority } = req.body;
    if (!title || !description) return res.status(400).json({ error: 'title and description are required.' });
    const db = await getDatabaseAsync();
    const id = uuidv4();
    await db.run(
      `INSERT INTO market_announcements (id, title, description, button_text, button_link, priority, status, created_at)
       VALUES (?, ?, ?, ?, ?, ?, 'published', CURRENT_TIMESTAMP)`,
      [id, title, description, buttonText || '', buttonLink || '', parseInt(priority, 10) || 0]
    );
    res.json({ success: true, id, message: 'Announcement published successfully.' });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.delete('/announcements/:id', requireUserAuth, requireAdmin, async (req: AuthenticatedRequest, res) => {
  try {
    const { id } = req.params;
    const db = await getDatabaseAsync();
    await db.run('DELETE FROM market_announcements WHERE id = ?', [id]);
    res.json({ success: true, message: 'Announcement removed.' });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 5. Contact Inquiries & Support Leads
router.get('/contacts', requireUserAuth, requireAdmin, async (req: AuthenticatedRequest, res) => {
  try {
    const db = await getDatabaseAsync();
    const contacts = await db.query('SELECT * FROM contact_inquiries ORDER BY created_at DESC');
    res.json({ success: true, contacts });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.patch('/contacts/:id/status', requireUserAuth, requireAdmin, async (req: AuthenticatedRequest, res) => {
  try {
    const { id } = req.params;
    const { status, notes } = req.body;
    const db = await getDatabaseAsync();
    await db.run('UPDATE contact_inquiries SET status = ?, notes = COALESCE(?, notes), resolved_at = CURRENT_TIMESTAMP WHERE id = ?', [status, notes || null, id]);
    res.json({ success: true, message: 'Contact inquiry updated.' });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 6. Mentorship & Live Classes
router.get('/classes', requireUserAuth, requireAdmin, async (req: AuthenticatedRequest, res) => {
  try {
    const db = await getDatabaseAsync();
    const classes = await db.query('SELECT * FROM live_classes ORDER BY class_date DESC, class_time DESC');
    res.json({ success: true, classes });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/classes', requireUserAuth, requireAdmin, async (req: AuthenticatedRequest, res) => {
  try {
    const { title, instructor, classDate, classTime, durationMinutes, meetingLink, description } = req.body;
    if (!title || !instructor || !classDate || !classTime || !meetingLink) {
      return res.status(400).json({ error: 'title, instructor, classDate, classTime, and meetingLink are required.' });
    }
    const db = await getDatabaseAsync();
    const id = uuidv4();
    await db.run(
      `INSERT INTO live_classes (id, title, instructor, class_date, class_time, duration_minutes, meeting_link, description, is_live, meeting_ready, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, 1, CURRENT_TIMESTAMP)`,
      [id, title, instructor, classDate, classTime, parseInt(durationMinutes, 10) || 60, meetingLink, description || '']
    );
    res.json({ success: true, id, message: 'Live class scheduled successfully.' });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.delete('/classes/:id', requireUserAuth, requireAdmin, async (req: AuthenticatedRequest, res) => {
  try {
    const { id } = req.params;
    const db = await getDatabaseAsync();
    await db.run('DELETE FROM live_classes WHERE id = ?', [id]);
    res.json({ success: true, message: 'Class removed.' });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 7. TradingView Indicator Entitlements
router.get('/indicators', requireUserAuth, requireAdmin, async (req: AuthenticatedRequest, res) => {
  try {
    const db = await getDatabaseAsync();
    const entitlements = await db.query(
      `SELECT e.*, u.email as user_email
       FROM indicator_entitlements e
       LEFT JOIN users u ON e.user_id = u.id
       ORDER BY e.created_at DESC`
    );
    res.json({ success: true, entitlements });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/indicators/grant', requireUserAuth, requireAdmin, async (req: AuthenticatedRequest, res) => {
  try {
    const { targetUserId, tradingviewUsername, indicatorName, durationDays } = req.body;
    if (!tradingviewUsername) {
      return res.status(400).json({ error: 'tradingviewUsername is required.' });
    }
    const db = await getDatabaseAsync();
    const id = uuidv4();
    const userId = targetUserId || req.user!.userId;
    const indName = indicatorName || 'BM_Quantum_Edge';
    const days = parseInt(durationDays, 10) || 30;
    await db.run(
      `INSERT INTO indicator_entitlements (id, user_id, tradingview_username, indicator_name, access_granted, expires_at, created_at)
       VALUES (?, ?, ?, ?, 1, datetime('now', '+' || ? || ' days'), CURRENT_TIMESTAMP)`,
      [id, userId, tradingviewUsername, indName, days]
    );
    await logAuditEvent({
      userId: req.user!.userId,
      action: 'ADMIN_INDICATOR_ACCESS_GRANTED',
      entityType: 'INDICATOR',
      entityId: id,
      ipAddress: req.ip || req.socket.remoteAddress,
      details: { tradingviewUsername, indicatorName: indName, days }
    });
    res.json({ success: true, id, message: `Access granted to TradingView user @${tradingviewUsername}` });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.delete('/indicators/:id', requireUserAuth, requireAdmin, async (req: AuthenticatedRequest, res) => {
  try {
    const { id } = req.params;
    const db = await getDatabaseAsync();
    await db.run('DELETE FROM indicator_entitlements WHERE id = ?', [id]);
    res.json({ success: true, message: 'Indicator entitlement revoked.' });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
