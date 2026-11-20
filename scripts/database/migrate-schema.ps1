# PowerShell Script: migrate-schema.ps1
# Applies all 20 ordered SQL schema migrations to the destination Supabase database
[CmdletBinding()]
param()

$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$ProjectRoot = Resolve-Path "$ScriptDir\..\.."
Set-Location $ProjectRoot

Write-Host "============================================================" -ForegroundColor Cyan
Write-Host " ARCADEFX: APPLY SCHEMA MIGRATIONS (001 - 020)" -ForegroundColor Cyan
Write-Host "============================================================" -ForegroundColor Cyan

node "$ProjectRoot\scratch\apply_migrations.js"

if ($LASTEXITCODE -eq 0) {
  Write-Host "[SUCCESS] All schema migrations applied successfully." -ForegroundColor Green
} else {
  Write-Host "[FAILED] Error applying schema migrations." -ForegroundColor Red
  exit 1
}
