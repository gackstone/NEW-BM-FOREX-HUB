# PowerShell Script: backup-source.ps1
# Automates the extraction and backup of BM Forex Hub source data into database/backups/
[CmdletBinding()]
param()

$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$ProjectRoot = Resolve-Path "$ScriptDir\..\.."
Set-Location $ProjectRoot

Write-Host "============================================================" -ForegroundColor Cyan
Write-Host " BM FOREX HUB: BACKUP SOURCE DATABASE" -ForegroundColor Cyan
Write-Host "============================================================" -ForegroundColor Cyan

node "$ProjectRoot\scratch\export_backups.js"
python "$ProjectRoot\scratch\export_sqlite_backup.py"
node "$ProjectRoot\scratch\generate_backup_readme.js"

Write-Host "[SUCCESS] Source database backups created in database/backups/" -ForegroundColor Green
