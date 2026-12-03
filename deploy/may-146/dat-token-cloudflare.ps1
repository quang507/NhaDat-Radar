# Nap API token Cloudflare cho buoc xoa cache cua deploy_web.ps1. Chay 1 lan tren may 146:
#   powershell -ExecutionPolicy Bypass -File C:\radar-web\dat-token-cloudflare.ps1
# Token duoc go/dan o che do an (khong hien len man hinh, khong vao lich su lenh), luu vao C:\radar-web\cloudflare.env
# va chi SYSTEM, Administrators va tai khoan dang chay doc duoc. Cach tao token: deploy/may-146/README.md.
# Zone ID: script tu hoi Cloudflare bang chinh token (token can them quyen Zone > Zone > Read); khong tim duoc moi hoi tay.
param([string]$ZoneId, [string]$TenMien = 'nhadatradar.com')
$f = 'C:\radar-web\cloudflare.env'

$s = Read-Host 'Dan API token Cloudflare roi bam Enter (chu se khong hien)' -AsSecureString
$p = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($s)
try { $t = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($p).Trim() } finally { [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($p) }
if ($t.Length -lt 30 -or $t -match '\s') { Write-Host 'Token trong hoac sai dang. Chua luu gi.'; exit 1 }

[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
if (-not $ZoneId) {
  try {
    $z = Invoke-RestMethod -Uri ('https://api.cloudflare.com/client/v4/zones?name=' + $TenMien) -Headers @{ Authorization = ('Bearer ' + $t) } -TimeoutSec 30
    if ($z.success -and @($z.result).Count -ge 1) { $ZoneId = @($z.result)[0].id; Write-Host ('Da tim thay zone ' + $TenMien + '.') }
  } catch { Write-Host ('Khong tu tim duoc Zone ID (' + $_.Exception.Message + ').') }
}
if (-not $ZoneId -and (Test-Path $f)) {
  $ZoneId = Get-Content $f | ForEach-Object { if ($_ -match '^\s*CF_ZONE_ID\s*=\s*(\S+)') { $matches[1] } } | Select-Object -First 1
}
if (-not $ZoneId) { $ZoneId = (Read-Host 'Dan Zone ID (32 ky tu, cot ben phai trang Overview cua zone tren Cloudflare)').Trim() }
if ($ZoneId -notmatch '^[0-9a-f]{32}$') { Write-Host 'Zone ID phai la 32 ky tu 0-9 a-f. Chua luu gi.'; exit 1 }

Set-Content -Path $f -Value @(('CF_ZONE_ID=' + $ZoneId), ('CF_API_TOKEN=' + $t)) -Encoding ASCII
$t = $null
# S-1-5-18 = SYSTEM (task deploy chay duoi quyen nay), S-1-5-32-544 = Administrators
icacls $f /inheritance:r /grant:r '*S-1-5-18:(R,W)' '*S-1-5-32-544:(F)' ($env:USERNAME + ':(R,W)') | Out-Null
Write-Host 'Da luu C:\radar-web\cloudflare.env. Dang thu xoa cache...'

powershell -NoProfile -ExecutionPolicy Bypass -File C:\radar-web\deploy_web.ps1 -XoaCache
if ($LASTEXITCODE -eq 0) { Write-Host 'OK: Cloudflare da nhan lenh xoa cache. Tu nay moi lan deploy web se tu xoa.' }
else { Write-Host 'CHUA DUOC: mo C:\radar-web\logs\deploy.log xem dong "Cloudflare:" cuoi cung (thuong la token thieu quyen Cache Purge).' }
