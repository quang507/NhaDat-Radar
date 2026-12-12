# Tu dong deploy web tren may 146 (thay Vercel, 20/11/2026). Task "Radar Web deploy" chay moi 5 phut (SYSTEM).
#   git fetch -> co commit moi tren main? -> neu chi doi crawler/docs thi chi cap nhat ma, KHONG build
#   -> neu doi file web: (npm ci khi package-lock doi) -> dung server -> npm run build -> chay lai -> thu 127.0.0.1:3000
#   -> that bai thi tra lai ban .next cu, chay lai server, nhan Telegram.
# Danh sach "file web" khop scripts/vercel-bo-qua.sh. Chay tay: powershell -File deploy_web.ps1 -Ep   (ep build du khong co commit moi)
# Web len ban moi thi xoa bo nho dem Cloudflare (3/12/2026, xem XoaCacheCloudflare). Chi xoa cache, khong build: -XoaCache
# GOM DEPLOY (6/12/2026, anh Quang): file web doi thi CHI build trong khung dem $KhungTu-$KhungDen gio (mac dinh 02-04h).
#   Moi lan deploy: server dung ~1 phut + mat cache ISR + xoa cache Cloudflare -> trang dung lai tu dau.
#   Can len NGAY: DONG TIEU DE commit co chu "[deploy-ngay]", hoac chay tay -Ngay (hoac -Ep: ep build ca khi khong co commit moi).
#   Chi do dong tieu de: 6/12 do ca than commit, mot commit chi NHAC toi chu nay trong phan mo ta da bi build ngay.
#   Commit da deploy ghi o C:\radar-web\da-deploy.txt: build hong thi dem sau thu lai (truoc day hong la khong bao gio thu lai).
param([switch]$Ep, [switch]$XoaCache, [switch]$Ngay, [int]$KhungTu = 2, [int]$KhungDen = 4)
$ErrorActionPreference = 'Continue'
$repo = 'C:\radar-web\NhaDat-Radar'
$log = 'C:\radar-web\logs\deploy.log'
$env:PATH = 'C:\Program Files\nodejs;C:\Program Files\Git\cmd;' + $env:PATH
$env:NODE_OPTIONS = '--max-old-space-size=3072'

function Ghi($m) { ('{0} {1}' -f (Get-Date -Format 'yyyy-MM-dd HH:mm:ss'), $m) | Add-Content -Path $log -Encoding UTF8 }
function BaoTelegram($m) {
  try {
    $e = @{}
    Get-Content "$repo\.env.production.local" -Encoding UTF8 | ForEach-Object { if ($_ -match '^(TELEGRAM_BOT_TOKEN|TELEGRAM_CHAT_ID)=(.*)$') { $e[$matches[1]] = $matches[2] } }
    if ($e.TELEGRAM_BOT_TOKEN -and $e.TELEGRAM_CHAT_ID) {
      Invoke-RestMethod -Method Post -Uri ('https://api.telegram.org/bot{0}/sendMessage' -f $e.TELEGRAM_BOT_TOKEN) -Body @{ chat_id = $e.TELEGRAM_CHAT_ID; text = $m } | Out-Null
    }
  } catch { Ghi ('khong gui duoc Telegram: ' + $_.Exception.Message) }
}
function ThuTrang() {
  for ($i = 0; $i -lt 24; $i++) {
    try { $r = Invoke-WebRequest -Uri 'http://127.0.0.1:3000/' -UseBasicParsing -TimeoutSec 20; if ($r.StatusCode -eq 200) { return $true } } catch { }
    Start-Sleep -Seconds 5
  }
  return $false
}
# Cloudflare giu HTML theo s-maxage cua Next (trang khu vuc 6 gio, bai viet 12 gio, sitemap 24 gio) va giu CA trang 404.
# 3/12/2026: deploy xong 3 phut ma khach + Googlebot van nhan ban cu; 3 bai viet moi bi goi som nen dinh 404 toi 12 gio.
# Can C:\radar-web\cloudflare.env gom 2 dong CF_ZONE_ID=... va CF_API_TOKEN=... (token chi co quyen Zone > Cache Purge,
# nap bang dat-token-cloudflare.ps1). Thieu file hoac Cloudflare loi thi chi ghi log, KHONG lam hong deploy.
function XoaCacheCloudflare() {
  $f = 'C:\radar-web\cloudflare.env'
  if (-not (Test-Path $f)) { Ghi 'Cloudflare: chua co cloudflare.env, bo qua xoa cache'; return $false }
  try {
    $e = @{}
    Get-Content $f -Encoding UTF8 | ForEach-Object { if ($_ -match '^\s*(CF_ZONE_ID|CF_API_TOKEN)\s*=\s*(.+?)\s*$') { $e[$matches[1]] = $matches[2] } }
    if (-not $e.CF_ZONE_ID -or -not $e.CF_API_TOKEN) { Ghi 'Cloudflare: cloudflare.env thieu CF_ZONE_ID hoac CF_API_TOKEN, bo qua xoa cache'; return $false }
    [Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
    $r = Invoke-RestMethod -Method Post -Uri ('https://api.cloudflare.com/client/v4/zones/{0}/purge_cache' -f $e.CF_ZONE_ID) -Headers @{ Authorization = ('Bearer ' + $e.CF_API_TOKEN) } -ContentType 'application/json' -Body '{"purge_everything":true}' -TimeoutSec 30
    if ($r.success) { Ghi 'Cloudflare: da xoa bo nho dem'; return $true }
    Ghi ('Cloudflare: xoa cache KHONG thanh cong: ' + (($r.errors | ForEach-Object { $_.message }) -join '; '))
  } catch { Ghi ('Cloudflare: loi khi xoa cache: ' + $_.Exception.Message) }
  return $false
}

if ($XoaCache) { if (XoaCacheCloudflare) { exit 0 } else { exit 1 } }

$daLen = $false
$mutex = New-Object System.Threading.Mutex($false, 'Global\RadarWebDeploy')
if (-not $mutex.WaitOne(0)) { exit 0 }
try {
  if ((Test-Path $log) -and ((Get-Item $log).Length -gt 5MB)) { Move-Item $log "$log.old" -Force }
  if ((Test-Path 'C:\radar-web\logs\web.log') -and ((Get-Item 'C:\radar-web\logs\web.log').Length -gt 50MB)) { Move-Item 'C:\radar-web\logs\web.log' 'C:\radar-web\logs\web.log.old' -Force }
  Set-Location $repo
  git fetch origin main 2>&1 | Out-Null
  $tepDaDeploy = 'C:\radar-web\da-deploy.txt'
  $tepCho = 'C:\radar-web\deploy-cho.txt'
  $tepLoi = 'C:\radar-web\deploy-loi.txt'
  $moi = (git rev-parse origin/main).Trim()
  # Commit cua ban dang chay: lan dau chua co tep thi lay HEAD (ma da build san trong .next)
  $cu = if (Test-Path $tepDaDeploy) { (Get-Content $tepDaDeploy -TotalCount 1).Trim() } else { (git rev-parse HEAD).Trim() }
  if (-not $cu) { $cu = (git rev-parse HEAD).Trim() }
  if ($cu -eq $moi -and -not $Ep) { exit 0 }

  $doi = @(git diff --name-only $cu $moi 2>$null)
  $web = @($doi | Where-Object { $_ -match '^(src/|public/|data/|next\.config\.mjs$|package(-lock)?\.json$|tailwind\.config\.ts$|postcss\.config\.mjs$|tsconfig\.json$|next-env\.d\.ts$)' })
  if ($web.Count -eq 0 -and -not $Ep) {
    Ghi ('commit moi {0} -> {1}, {2} file doi, 0 file web: chi cap nhat ma, khong build' -f $cu.Substring(0, 7), $moi.Substring(0, 7), $doi.Count)
    git reset --hard origin/main 2>&1 | Out-Null
    Set-Content -Path $tepDaDeploy -Value $moi -Encoding ASCII
    exit 0
  }

  $gap = $Ep -or $Ngay -or [bool](git log --format=%s "$cu..$moi" 2>$null | Select-String -SimpleMatch '[deploy-ngay]')
  $gio = (Get-Date).Hour
  if (-not $gap -and -not ($gio -ge $KhungTu -and $gio -lt $KhungDen)) {
    $daBao = if (Test-Path $tepCho) { (Get-Content $tepCho -TotalCount 1).Trim() } else { '' }
    if ($daBao -ne $moi) {
      Ghi ('commit moi {0} -> {1}, {2} file web: CHO khung {3:00}h-{4:00}h moi build (can gap: commit co [deploy-ngay])' -f $cu.Substring(0, 7), $moi.Substring(0, 7), $web.Count, $KhungTu, $KhungDen)
      Set-Content -Path $tepCho -Value $moi -Encoding ASCII
    }
    exit 0
  }
  # Build hong o commit nay hom nay roi thi khong thu lai lien tuc moi 5 phut (cho dem sau / commit moi / chay tay -Ep)
  $homNay = Get-Date -Format 'yyyy-MM-dd'
  if (-not $Ep -and (Test-Path $tepLoi) -and ((Get-Content $tepLoi -TotalCount 1).Trim() -eq "$moi|$homNay")) { exit 0 }

  Ghi ('commit moi {0} -> {1}, {2} file doi, {3} file web{4}' -f $cu.Substring(0, 7), $moi.Substring(0, 7), $doi.Count, $web.Count, $(if ($gap) { ' (deploy ngay)' } else { '' }))
  git reset --hard origin/main 2>&1 | Out-Null

  if ($doi -contains 'package-lock.json' -or -not (Test-Path "$repo\node_modules")) {
    Ghi 'npm ci'
    npm ci --no-audit --no-fund 2>&1 | Out-Null
    if ($LASTEXITCODE -ne 0) { Ghi 'npm ci LOI'; Set-Content -Path $tepLoi -Value "$moi|$homNay" -Encoding ASCII; BaoTelegram 'Deploy web 146: npm ci loi, giu ban cu.'; exit 1 }
  }

  if (Test-Path "$repo\.next") {
    if (Test-Path "$repo\.next-prev") { Remove-Item "$repo\.next-prev" -Recurse -Force }
    robocopy "$repo\.next" "$repo\.next-prev" /E /NFL /NDL /NJH /NJS /NP | Out-Null
  }
  schtasks /End /TN 'Radar Web' | Out-Null
  Start-Sleep -Seconds 3
  Ghi 'npm run build'
  $t0 = Get-Date
  $out = npm run build 2>&1
  $rc = $LASTEXITCODE
  $giay = [int]((Get-Date) - $t0).TotalSeconds
  if ($rc -ne 0) {
    Ghi ('BUILD LOI rc={0} sau {1}s; tra lai ban cu' -f $rc, $giay)
    Set-Content -Path $tepLoi -Value "$moi|$homNay" -Encoding ASCII
    ($out | Select-Object -Last 25) | ForEach-Object { Ghi ('  ' + $_) }
    if (Test-Path "$repo\.next-prev") {
      if (Test-Path "$repo\.next") { Remove-Item "$repo\.next" -Recurse -Force }
      Rename-Item "$repo\.next-prev" '.next'
    }
    schtasks /Run /TN 'Radar Web' | Out-Null
    BaoTelegram ('Deploy web 146 THAT BAI (build loi) tai commit ' + $moi.Substring(0, 7) + '. Da tra lai ban cu.')
    exit 1
  }
  Ghi ('build xong sau {0}s' -f $giay)
  schtasks /Run /TN 'Radar Web' | Out-Null
  if (ThuTrang) {
    Ghi ('OK: web chay lai tai commit ' + $moi.Substring(0, 7))
    Set-Content -Path $tepDaDeploy -Value $moi -Encoding ASCII
    Remove-Item $tepLoi, $tepCho -ErrorAction SilentlyContinue
    if (Test-Path "$repo\.next-prev") { Remove-Item "$repo\.next-prev" -Recurse -Force }
    $daLen = $true
    $cf = if (XoaCacheCloudflare) { ' Da xoa cache Cloudflare.' } else { ' CHUA xoa cache Cloudflare (xem deploy.log).' }
    BaoTelegram ('Deploy web 146 xong: ' + $moi.Substring(0, 7) + ' (build ' + $giay + 's).' + $cf)
  } else {
    Ghi 'SERVER KHONG LEN SAU BUILD; tra lai ban cu'
    Set-Content -Path $tepLoi -Value "$moi|$homNay" -Encoding ASCII
    schtasks /End /TN 'Radar Web' | Out-Null
    Start-Sleep -Seconds 3
    if (Test-Path "$repo\.next-prev") {
      if (Test-Path "$repo\.next") { Remove-Item "$repo\.next" -Recurse -Force }
      Rename-Item "$repo\.next-prev" '.next'
    }
    schtasks /Run /TN 'Radar Web' | Out-Null
    BaoTelegram ('Deploy web 146: server khong len sau build ' + $moi.Substring(0, 7) + '. Da tra lai ban cu.')
    exit 1
  }
} finally {
  $mutex.ReleaseMutex() | Out-Null
}

# Mo truoc cac trang trong sitemap khu vuc (12/12/2026): deploy xoa het cache nen nguoi mo dau tien phai cho 1-11 giay.
# Chay sau khi nha khoa; loi o day khong anh huong ban vua len. Gioi han thoi gian nam trong mo-truoc.mjs.
if ($daLen) {
  $ra = node "$repo\deploy\may-146\mo-truoc.mjs"
  Ghi ('mo truoc trang: ' + ($ra | Select-Object -Last 1))
}
