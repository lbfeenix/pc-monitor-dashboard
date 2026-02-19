# Quick Test Script
# Verifies that project is properly set up

Write-Host "`n=== Dashboard Project Verification ===" -ForegroundColor Green

$issues = @()
$warnings = @()

# Check server structure
Write-Host "`n[1] Checking server structure..." -ForegroundColor Yellow

$serverFiles = @(
    "server/config.example.json",
    "server/README.md",
    "server/scripts/agent.ps1",
    "server/scripts/endpoints.ps1",
    "server/scripts/functions.ps1",
    "server/scripts/hardware-static.ps1",
    "server/scripts/hardware-smart.ps1",
    "server/scripts/hardware-dynamic.ps1",
    "server/scripts/task.ps1"
)

foreach ($file in $serverFiles) {
    if (Test-Path $file) {
        Write-Host "  ✓ $file" -ForegroundColor Green
    } else {
        Write-Host "  ✗ $file MISSING" -ForegroundColor Red
        $issues += $file
    }
}

# Check server config
if (-not (Test-Path "server/config.json")) {
    Write-Host "  ⚠ server/config.json not found (expected - create from example)" -ForegroundColor Yellow
    $warnings += "Create server/config.json from config.example.json"
}

# Check client structure
Write-Host "`n[2] Checking client structure..." -ForegroundColor Yellow

$clientDirs = @(
    "client/src",
    "client/public",
    "client/src/components",
    "client/src/i18n"
)

foreach ($dir in $clientDirs) {
    if (Test-Path $dir) {
        Write-Host "  ✓ $dir" -ForegroundColor Green
    } else {
        Write-Host "  ✗ $dir MISSING" -ForegroundColor Red
        $issues += $dir
    }
}

# Check client config
if (-not (Test-Path "client/public/config.json")) {
    Write-Host "  ⚠ client/public/config.json not found (expected - create from example)" -ForegroundColor Yellow
    $warnings += "Create client/public/config.json from config.example.json"
}

# Check node_modules
if (-not (Test-Path "client/node_modules")) {
    Write-Host "  ⚠ client/node_modules not found" -ForegroundColor Yellow
    $warnings += "Run 'npm install' in client directory"
}

# Check documentation
Write-Host "`n[3] Checking documentation..." -ForegroundColor Yellow

$docs = @(
    "README.md",
    "QUICKSTART.md",
    "PROJECT_STRUCTURE.md",
    "SERVER_INTEGRATION.md",
    "docs/SETUP.md",
    "docs/API.md"
)

foreach ($doc in $docs) {
    if (Test-Path $doc) {
        Write-Host "  ✓ $doc" -ForegroundColor Green
    } else {
        Write-Host "  ✗ $doc MISSING" -ForegroundColor Red
        $issues += $doc
    }
}

# Summary
Write-Host "`n=== Summary ===" -ForegroundColor Green

if ($issues.Count -eq 0) {
    Write-Host "✓ All critical files present!" -ForegroundColor Green
} else {
    Write-Host "✗ Issues found: $($issues.Count)" -ForegroundColor Red
    foreach ($issue in $issues) {
        Write-Host "  - $issue" -ForegroundColor Red
    }
}

if ($warnings.Count -gt 0) {
    Write-Host "`n⚠ Warnings: $($warnings.Count)" -ForegroundColor Yellow
    foreach ($warning in $warnings) {
        Write-Host "  - $warning" -ForegroundColor Yellow
    }
}

# Next steps
Write-Host "`n=== Next Steps ===" -ForegroundColor Cyan
Write-Host "1. Create server config:" -ForegroundColor White
Write-Host "   cd server" -ForegroundColor Gray
Write-Host "   Copy-Item config.example.json config.json" -ForegroundColor Gray
Write-Host ""
Write-Host "2. Create client config:" -ForegroundColor White
Write-Host "   cd client" -ForegroundColor Gray
Write-Host "   Copy-Item public/config.example.json public/config.json" -ForegroundColor Gray
Write-Host ""
Write-Host "3. Install client dependencies:" -ForegroundColor White
Write-Host "   cd client" -ForegroundColor Gray
Write-Host "   npm install" -ForegroundColor Gray
Write-Host ""
Write-Host "4. Start server and client:" -ForegroundColor White
Write-Host "   Terminal 1: cd server/scripts && .\agent.ps1" -ForegroundColor Gray
Write-Host "   Terminal 2: cd client && npm run dev" -ForegroundColor Gray
Write-Host ""

if ($issues.Count -eq 0) {
    Write-Host "✓ Project is ready to go!" -ForegroundColor Green
} else {
    Write-Host "⚠ Please fix issues above before proceeding" -ForegroundColor Yellow
}

Write-Host ""
