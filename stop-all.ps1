# Compatibility entry point; implementation lives in scripts/.
& (Join-Path $PSScriptRoot 'scripts/stop-all.ps1') @args
