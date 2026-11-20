# PowerShell Script: export-source-data.ps1
# Exports structured JSON datasets from source Supabase and SQLite
[CmdletBinding()]
param()

$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$ProjectRoot = Resolve-Path "$ScriptDir\..\.."
Set-Location $ProjectRoot

Write-Host "============================================================" -ForegroundColor Cyan
Write-Host " BM FOREX HUB: EXPORT SOURCE DATA" -ForegroundColor Cyan
Write-Host "============================================================" -ForegroundColor Cyan

node "$ProjectRoot\scratch\export_backups.js"
python "$ProjectRoot\scratch\export_sqlite_backup.py"

Write-Host "[SUCCESS] Source data exported." -ForegroundColor Green
