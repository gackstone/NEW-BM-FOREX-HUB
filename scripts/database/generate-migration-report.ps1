# PowerShell Script: generate-migration-report.ps1
# Generates database/reports/MIGRATION_REPORT.md and database/reports/DATA_RECONCILIATION.csv
[CmdletBinding()]
param()

$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$ProjectRoot = Resolve-Path "$ScriptDir\..\.."
Set-Location $ProjectRoot

Write-Host "============================================================" -ForegroundColor Cyan
Write-Host " ARCADEFX: GENERATE MIGRATION RECONCILIATION REPORT" -ForegroundColor Cyan
Write-Host "============================================================" -ForegroundColor Cyan

node "$ScriptDir\generate_report.js"

Write-Host "`n[SUCCESS] Reports generated in database/reports/" -ForegroundColor Green
