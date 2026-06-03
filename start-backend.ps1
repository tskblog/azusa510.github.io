$ErrorActionPreference = "Stop"

$Root = Split-Path -Parent $MyInvocation.MyCommand.Path
$HostName = if ($env:HOST) { $env:HOST } else { "127.0.0.1" }
$Port = if ($env:PORT) { $env:PORT } else { "8787" }

$Node = (Get-Command node -ErrorAction SilentlyContinue | Select-Object -First 1 -ExpandProperty Source)
if (-not $Node) {
  $BundledNode = "C:\Users\azusa\.cache\codex-runtimes\codex-primary-runtime\dependencies\node\bin\node.exe"
  if (Test-Path -LiteralPath $BundledNode) {
    $Node = $BundledNode
  }
}

if (-not $Node) {
  Write-Host "未找到 Node.js。请先安装 Node.js，或在 Codex 环境中运行本脚本。" -ForegroundColor Red
  exit 1
}

Write-Host "A-SOUL 后端启动中..." -ForegroundColor Cyan
Write-Host "目录: $Root"
Write-Host "Node: $Node"
Write-Host "主页: http://$HostName`:$Port/index.html"
Write-Host "搜索: http://$HostName`:$Port/search.html"
Write-Host "教程: http://$HostName`:$Port/backend-guide.html"
Write-Host ""
Write-Host "按 Ctrl+C 可以停止服务。" -ForegroundColor Yellow

Set-Location -LiteralPath $Root
& $Node "server.js"
