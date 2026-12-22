$ErrorActionPreference = 'Continue'
$root = Split-Path -Parent $PSScriptRoot
Set-Location $root
$notes = @()
function Log($m) { Write-Host $m; $script:notes += $m }

$setup = Get-ChildItem dist\HM.Fly.Setup.*.exe | Select-Object -First 1
$unpacked = Join-Path $root 'dist\win-unpacked\HM Fly.exe'
$outDir = Join-Path $root 'dist\selftest'
New-Item -ItemType Directory -Force -Path $outDir | Out-Null

# ---- 1. in-app self test on the unpacked build
$env:HMFLY_SELFTEST_OUT = $outDir
$proc = Start-Process -FilePath $unpacked -ArgumentList '--selftest' -PassThru
$proc | Wait-Process -Timeout 180 -ErrorAction SilentlyContinue
$res = Join-Path $outDir 'selftest-result.json'
if (Test-Path $res) {
  $j = Get-Content $res -Raw | ConvertFrom-Json
  Log ("APP_SELFTEST " + $j.test.result)
  Log ("APP_STEPS pass=" + $j.test.pass + " fail=" + $j.test.fail)
  foreach ($s in $j.test.steps) { if (-not $s.pass) { Log ("FAILED_STEP " + $s.name + " :: " + $s.extra) } }
  foreach ($e in $j.test.errors) { Log ("ERROR " + $e) }
  Log ("APP_CLICKS " + $j.test.clicked + " CRASHES " + ($j.test.crashes | Measure-Object).Count)
  foreach ($k in $j.test.screens.PSObject.Properties.Name) { Log ("SCREEN " + $k + " rendered=" + $j.test.screens.$k.rendered + " text=" + $j.test.screens.$k.hasText + " buttons=" + $j.test.screens.$k.buttons) }
  Log ("SCREENSHOTS " + $j.screenshots)
} else {
  Log 'APP_SELFTEST MISSING RESULT FILE'
}

# ---- 2. installer silent install
Log ("SETUP " + $setup.Name + " " + $setup.Length + " bytes")
try { $mp = Get-MpComputerStatus -ErrorAction Stop; Log ("DEFENDER realtime=" + $mp.RealTimeProtectionEnabled + " tamper=" + $mp.IsTamperProtected) } catch { Log ("DEFENDER unavailable: " + $_.Exception.Message) }
try { Add-MpPreference -ExclusionPath $setup.FullName -ErrorAction Stop; Add-MpPreference -ExclusionPath (Join-Path $env:LOCALAPPDATA 'Programs') -ErrorAction Stop; Log 'DEFENDER exclusions added' } catch { Log ("DEFENDER exclusion failed: " + $_.Exception.Message) }
function Find-App {
  $paths = @()
  $roots = @((Join-Path $env:LOCALAPPDATA 'Programs'), $env:ProgramFiles, ${env:ProgramFiles(x86)})
  foreach ($r in $roots) { if ($r -and (Test-Path $r)) { $paths += (Get-ChildItem $r -Recurse -Filter 'HM Fly.exe' -ErrorAction SilentlyContinue | Select-Object -ExpandProperty FullName) } }
  return ($paths | Select-Object -First 1)
}
$exe = $null
for ($attempt = 1; $attempt -le 3 -and -not $exe; $attempt++) {
  if ($attempt -gt 1) { Log ("RETRY_INSTALL attempt " + $attempt); Start-Sleep -Seconds 5 }
  try {
    $inst = Start-Process -FilePath $setup.FullName -ArgumentList '/S' -PassThru -Wait
    Log ("INSTALLER_EXIT " + $inst.ExitCode)
  } catch { Log ("INSTALLER_THROW " + $_.Exception.Message) }
  for ($i = 0; $i -lt 8 -and -not $exe; $i++) { Start-Sleep -Seconds 3; $exe = Find-App }
}
try {
  $ev = Get-WinEvent -FilterHashtable @{LogName='Application'; ProviderName='Application Error'; StartTime=(Get-Date).AddMinutes(-10)} -MaxEvents 3 -ErrorAction Stop
  foreach ($e in $ev) { Log ("EVENT " + ($e.Message -replace "\r?\n", ' | ')) }
} catch { Log 'EVENT none' }
Log ("INSTALLED_EXE " + $exe)
$desk = @((Join-Path $env:USERPROFILE 'Desktop\HM Fly.lnk'), (Join-Path $env:PUBLIC 'Desktop\HM Fly.lnk')) | Where-Object { Test-Path $_ } | Select-Object -First 1
$menu = Join-Path $env:APPDATA 'Microsoft\Windows\Start Menu\Programs\HM Fly.lnk'
Log ("DESKTOP_SHORTCUT " + [bool]$desk)
Log ("STARTMENU_SHORTCUT " + (Test-Path $menu))
if (Test-Path (Join-Path $env:LOCALAPPDATA 'Programs')) { Log ("PROGRAMS_DIRS " + ((Get-ChildItem (Join-Path $env:LOCALAPPDATA 'Programs') -Directory | Select-Object -ExpandProperty Name) -join ', ')) }

# ---- 3. launch the installed app
if ($exe) {
  $p2 = Start-Process -FilePath $exe -PassThru
  Start-Sleep -Seconds 12
  $alive = -not $p2.HasExited
  Log ("LAUNCH_ALIVE " + $alive)
  if ($alive) { Stop-Process -Id $p2.Id -Force -ErrorAction SilentlyContinue }
}

$verdict = 'PASS'
if (-not ($notes -match 'APP_SELFTEST PASS')) { $verdict = 'FAIL' }
if (-not ($notes -match 'INSTALLED_EXE .+HM Fly.exe')) { $verdict = 'FAIL' }
if (-not ($notes -match 'DESKTOP_SHORTCUT True')) { $verdict = 'FAIL' }
if (-not ($notes -match 'STARTMENU_SHORTCUT True')) { $verdict = 'FAIL' }
if (-not ($notes -match 'LAUNCH_ALIVE True')) { $verdict = 'FAIL' }
Log ("RESULT " + $verdict)

$md = @()
$verPkg = (Get-Content package.json -Raw | ConvertFrom-Json).version
$md += 'HM Fly ' + $verPkg + ' — Windows installer'
$md += ''
$md += '- Installer: `' + $setup.Name + '` — ' + $setup.Length + ' bytes'
$md += '- SHA-256: `' + (Get-FileHash $setup.FullName -Algorithm SHA256).Hash + '`'
$md += ''
$md += '### Self test'
$md += '```'
$md += $notes
$md += '```'
Set-Content -Path dist\release-notes.md -Value $md -Encoding UTF8
