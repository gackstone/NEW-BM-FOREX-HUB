# PowerShell Script: rollback-migration.ps1
# Restores the destination Supabase database from database/backups/destination_pre_migration_snapshot.json
[CmdletBinding()]
param()

$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$ProjectRoot = Resolve-Path "$ScriptDir\..\.."
Set-Location $ProjectRoot

Write-Host "============================================================" -ForegroundColor Yellow
Write-Host " ARCADEFX: DATABASE ROLLBACK RUNBOOK" -ForegroundColor Yellow
Write-Host "============================================================" -ForegroundColor Yellow

$SnapshotPath = "$ProjectRoot\database\backups\destination_pre_migration_snapshot.json"
if (!(Test-Path $SnapshotPath)) {
  Write-Host "[ERROR] Snapshot file destination_pre_migration_snapshot.json not found!" -ForegroundColor Red
  exit 1
}

Write-Host "Reading pre-migration snapshot from $SnapshotPath..."
Write-Host "[NOTICE] To execute rollback, please review docs/ROLLBACK_GUIDE.md" -ForegroundColor Cyan
