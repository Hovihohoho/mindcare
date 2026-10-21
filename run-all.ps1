# Compatibility entry point; implementation lives in scripts/.
& (Join-Path $PSScriptRoot 'scripts/run-all.ps1') @args
