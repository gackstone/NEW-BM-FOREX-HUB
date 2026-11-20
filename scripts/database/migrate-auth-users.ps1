# PowerShell Script: migrate-auth-users.ps1
# Specifically migrates and synchronizes all Supabase auth.users accounts
[CmdletBinding()]
param()

$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$ProjectRoot = Resolve-Path "$ScriptDir\..\.."
Set-Location $ProjectRoot

Write-Host "============================================================" -ForegroundColor Cyan
Write-Host " ARCADEFX: MIGRATE AUTH.USERS & IDENTITIES" -ForegroundColor Cyan
Write-Host "============================================================" -ForegroundColor Cyan

node "$ProjectRoot\scripts\database\migrate.js"

Write-Host "[SUCCESS] Auth user synchronization completed." -ForegroundColor Green
