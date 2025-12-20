# PowerShell script to help start Redis on Windows
# This script provides instructions and attempts to start Redis

Write-Host "`n🔍 Checking Redis installation...`n" -ForegroundColor Cyan

# Check if Redis is installed as Windows service
$redisService = Get-Service -Name "*redis*" -ErrorAction SilentlyContinue
if ($redisService) {
    Write-Host "✅ Found Redis service: $($redisService.Name)" -ForegroundColor Green
    if ($redisService.Status -eq 'Stopped') {
        Write-Host "Starting Redis service..." -ForegroundColor Yellow
        Start-Service -Name $redisService.Name
        Write-Host "✅ Redis service started!" -ForegroundColor Green
        exit 0
    } else {
        Write-Host "✅ Redis service is already running!" -ForegroundColor Green
        exit 0
    }
}

# Check if redis-server.exe exists in PATH
$redisExe = Get-Command redis-server -ErrorAction SilentlyContinue
if ($redisExe) {
    Write-Host "✅ Found redis-server in PATH" -ForegroundColor Green
    Write-Host "Starting Redis server..." -ForegroundColor Yellow
    Start-Process redis-server -NoNewWindow
    Start-Sleep -Seconds 2
    Write-Host "✅ Redis server started!" -ForegroundColor Green
    exit 0
}

# Check for WSL
$wslAvailable = wsl --list --quiet 2>$null
if ($LASTEXITCODE -eq 0) {
    Write-Host "`nWSL is available. You can start Redis in WSL:" -ForegroundColor Yellow
    Write-Host "   wsl sudo service redis-server start" -ForegroundColor Cyan
    Write-Host "   OR" -ForegroundColor Cyan
    Write-Host "   wsl redis-server" -ForegroundColor Cyan
    Write-Host ""
}

# Instructions
Write-Host "`nRedis is not running. Please choose one of these options:`n" -ForegroundColor Red

Write-Host "Option 1: Install Redis for Windows" -ForegroundColor Yellow
Write-Host "   Download from: https://github.com/microsoftarchive/redis/releases" -ForegroundColor Cyan
Write-Host "   Or use Chocolatey: choco install redis-64" -ForegroundColor Cyan
Write-Host ""

Write-Host "Option 2: Use WSL (Windows Subsystem for Linux)" -ForegroundColor Yellow
Write-Host "   wsl sudo apt-get update" -ForegroundColor Cyan
Write-Host "   wsl sudo apt-get install redis-server" -ForegroundColor Cyan
Write-Host "   wsl sudo service redis-server start" -ForegroundColor Cyan
Write-Host ""

Write-Host "Option 3: Use Docker (if installed)" -ForegroundColor Yellow
Write-Host "   docker run -d -p 6379:6379 --name redis redis:latest" -ForegroundColor Cyan
Write-Host ""

Write-Host "Option 4: Use a cloud Redis service (Redis Cloud, AWS ElastiCache, etc.)" -ForegroundColor Yellow
Write-Host "   Update REDIS_URL in .env file" -ForegroundColor Cyan
Write-Host ""

Write-Host "After starting Redis, run the workers again:" -ForegroundColor Yellow
Write-Host "   npm run worker" -ForegroundColor Cyan
Write-Host ""

