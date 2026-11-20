# BM FOREX HUB &rarr; ARCADEFX ROLLBACK GUIDE & DISASTER RECOVERY

**Document Version:** `1.0.0`  
**Target Environment:** ArcadeFX Production (`rmnudqejyrrklltodiaf`)  
**Safety Classification:** High Priority Recovery Procedure  

---

## 1. When to Initiate Rollback

A rollback should only be triggered if:
1. Significant schema regression breaks core MT5 bot management or telemetry services in ArcadeFX.
2. Irreparable data corruption occurs during migration.
3. Critical business operations cannot proceed on the migrated destination.

> [!NOTE]
> Since the migration is additive and strictly non-destructive (zero tables dropped, existing ArcadeFX bot records untouched), standard rollback typically only involves purging newly inserted BM Forex Hub rows or reverting DNS/domain cutover.

---

## 2. Pre-Migration Baseline Artifacts

Before the migration was started, complete snapshots were stored in:
- `database/backups/destination_pre_migration_snapshot.json`
- `database/backups/source_auth_users.json`
- `database/backups/source_profiles.json`
- `database/backups/source_subscriptions.json`
- `database/backups/source_payments.json`
- `database/backups/source_sqlite_tables.json`

---

## 3. Targeted Rollback Steps

### Scenario A: Reverting Migrated Users and Records
To remove migrated records without affecting ArcadeFX's original 125 test users and telemetry records:

```sql
-- Connect to destination PostgreSQL (aws-1-eu-west-1.pooler.supabase.com:6543)
-- Delete newly migrated subscriptions and payments
DELETE FROM public.subscriptions WHERE billing_provider = 'manual' AND current_period_start < '2026-11-20';
DELETE FROM public.payments WHERE currency = 'KES';
DELETE FROM public.kyc_verifications WHERE created_at < '2026-11-20';

-- Restore profiles to original pre-migration count
DELETE FROM public.profiles WHERE id NOT IN (
  SELECT (value->>'id')::uuid 
  FROM json_array_elements(pg_read_file('destination_pre_migration_snapshot.json')::json->'tables'->'public.profiles'->'rows')
);
```

### Scenario B: Restoring Destination From JSON Snapshot
Run the automated restore script using Node.js pg:
```powershell
powershell -ExecutionPolicy Bypass -File scripts/database/rollback-migration.ps1
```

---

## 4. Operational Checklists

- [ ] Confirm baseline snapshot verified in `database/backups/`
- [ ] Notify administrative team prior to executing rollback
- [ ] Verify ArcadeFX MT5 bridge reconnection
- [ ] Test admin login and trader authentication
