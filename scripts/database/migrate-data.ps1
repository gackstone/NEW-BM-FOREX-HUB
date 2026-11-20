# PowerShell Script: migrate-data.ps1
# Runs the full production data migration runner (migrate.js)
[CmdletBinding()]
param()

$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$ProjectRoot = Resolve-Path "$ScriptDir\..\.."
Set-Location $ProjectRoot

Write-Host "============================================================" -ForegroundColor Cyan
Write-Host " ARCADEFX: EXECUTE PRODUCTION DATA MIGRATION" -ForegroundColor Cyan
Write-Host "============================================================" -ForegroundColor Cyan

node "$ProjectRoot\scripts\database\migrate.js"

if ($LASTEXITCODE -eq 0) {
  Write-Host "`n[SUCCESS] Production data migration completed." -ForegroundColor Green
} else {
  Write-Host "`n[FAILED] Production data migration failed." -ForegroundColor Red
  exit 1
}
