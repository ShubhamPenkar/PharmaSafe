# PharmaSafe - Start FastAPI Backend & React Frontend
Write-Host "==========================================" -ForegroundColor Cyan
Write-Host "   Starting PharmaSafe Full-Stack App     " -ForegroundColor Cyan
Write-Host "==========================================" -ForegroundColor Cyan

$RootPath = Split-Path -Parent $PSScriptRoot
Set-Location $RootPath

# 1. Start FastAPI Backend if not already running on port 8000
$port8000 = Get-NetTCPConnection -State Listen -LocalPort 8000 -ErrorAction SilentlyContinue
if (-not $port8000) {
    Write-Host "[1/2] Starting FastAPI backend on http://127.0.0.1:8000 ..." -ForegroundColor Green
    Start-Process -FilePath ".\.venv\Scripts\python.exe" -ArgumentList "-m uvicorn api.main:app --host 127.0.0.1 --port 8000" -WindowStyle Minimized
    Start-Sleep -Seconds 2
} else {
    Write-Host "[1/2] FastAPI backend is already running on port 8000." -ForegroundColor Yellow
}

# 2. Start Vite React Frontend
Write-Host "[2/2] Starting React Vite dev server on http://127.0.0.1:5173 ..." -ForegroundColor Green
Set-Location "$RootPath\frontend"
Start-Process "http://127.0.0.1:5173"
npx vite --host 127.0.0.1 --port 5173
