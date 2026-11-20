# PowerShell Script: inspect-source-database.ps1
# Inspects source Supabase and SQLite databases and outputs inventory metrics
[CmdletBinding()]
param()

$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$ProjectRoot = Resolve-Path "$ScriptDir\..\.."
Set-Location $ProjectRoot

Write-Host "============================================================" -ForegroundColor Cyan
Write-Host " BM FOREX HUB: INSPECT SOURCE DATABASE" -ForegroundColor Cyan
Write-Host "============================================================" -ForegroundColor Cyan

node "$ProjectRoot\scratch\count_source.js"
python "$ProjectRoot\scratch\inspect_sqlite.py"

Write-Host "[SUCCESS] Source database inspection completed." -ForegroundColor Green
