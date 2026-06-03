$ErrorActionPreference = "Stop"

$Port = if ($env:PORT) { [int]$env:PORT } else { 8787 }
$connections = Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue

if (-not $connections) {
  Write-Host "端口 $Port 上没有正在运行的后端服务。"
  exit 0
}

$processIds = $connections | Select-Object -ExpandProperty OwningProcess -Unique
foreach ($processId in $processIds) {
  $process = Get-Process -Id $processId -ErrorAction SilentlyContinue
  if ($process) {
    Write-Host "停止进程 $processId ($($process.ProcessName))..."
    Stop-Process -Id $processId -Force
  }
}

Write-Host "已停止端口 $Port 上的后端服务。"
