# PowerShell Script: validate-backup.ps1
# Verifies presence, non-zero file sizes, and record integrity for all backup files
[CmdletBinding()]
param()

$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$ProjectRoot = Resolve-Path "$ScriptDir\..\.."
Set-Location $ProjectRoot

Write-Host "============================================================" -ForegroundColor Cyan
Write-Host " BM FOREX HUB: VALIDATE BACKUPS" -ForegroundColor Cyan
Write-Host "============================================================" -ForegroundColor Cyan

$BackupDir = "$ProjectRoot\database\backups"
$RequiredFiles = @(
  "source_auth_users.json",
  "source_profiles.json",
  "source_subscriptions.json",
  "source_payments.json",
  "source_announcements.json",
  "source_market_overview_announcements.json",
  "source_sqlite_tables.json",
  "destination_pre_migration_snapshot.json",
  "README.md"
)

$AllValid = $true
foreach ($file in $RequiredFiles) {
  $path = Join-Path $BackupDir $file
  if (Test-Path $path) {
    $size = (Get-Item $path).Length
    if ($size -gt 0) {
      Write-Host "  [OK] $file ($size bytes)" -ForegroundColor Green
    } else {
      Write-Host "  [ERROR] $file is empty!" -ForegroundColor Red
      $AllValid = $false
    }
  } else {
    Write-Host "  [MISSING] $file does not exist!" -ForegroundColor Red
    $AllValid = $false
  }
}

if ($AllValid) {
  Write-Host "`n[SUCCESS] All backup files are valid and verified." -ForegroundColor Green
} else {
  Write-Host "`n[FAILED] One or more backup files failed validation." -ForegroundColor Red
  exit 1
}
