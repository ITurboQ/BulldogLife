<#
.SYNOPSIS
  Installs the release APK on a running emulator and captures Play Store screenshots.

.DESCRIPTION
  The Play listing needs pictures of the real app, not mockups. This installs the release build,
  walks it through a realistic session using the app's own buttons, and pulls one PNG per screen
  into release/store/screenshots/.

  It drives the app with `adb shell input tap`, so it depends on where things are on screen. The
  coordinates below are for a 1080x2400 device and were read off real screenshots; if a layout
  changes, they have to change with it. That is the trade for not standing up an instrumentation
  harness to take six pictures.

  Note that the app is walked, not seeded: every number in these screenshots is the result of the
  taps above it. Play compares screenshots against the app, and the surest way to match is for them
  to be the same thing.

.PARAMETER Serial
  adb device serial. Defaults to the only attached device.

.EXAMPLE
  npm run shots
#>

param(
  [string]$Serial = '',
  [string]$Sdk = 'C:\Android\Sdk'
)

$ErrorActionPreference = 'Stop'

$root = Split-Path -Parent $PSScriptRoot
$adb = Join-Path $Sdk 'platform-tools\adb.exe'
$apk = Join-Path $root 'android\app\build\outputs\apk\release\app-release.apk'
$outDir = Join-Path $root 'release\store\screenshots'
$package = 'com.bulldoglife.app'

if (-not (Test-Path $adb)) { throw "adb not found at $adb" }
if (-not (Test-Path $apk)) { throw "No release APK. Run: cd android; ./gradlew assembleRelease" }

$adbArgs = @()
if ($Serial) { $adbArgs = @('-s', $Serial) }

<#
  Arguments are passed as an explicit array, never as loose tokens.

  PowerShell tries to bind a bare `-p` to a parameter of this function and the flag never reaches
  adb, so `screencap -p` silently wrote nothing and every screenshot came back missing.
#>
function Invoke-Adb {
  param([string[]]$Arguments)
  & $adb @adbArgs @Arguments
}

function Save-Shot {
  param([string]$Name)
  Start-Sleep -Milliseconds 1400
  Invoke-Adb @('shell', 'screencap', '-p', '/sdcard/shot.png') | Out-Null
  Invoke-Adb @('pull', '/sdcard/shot.png', (Join-Path $outDir "$Name.png")) | Out-Null
  Invoke-Adb @('shell', 'rm', '/sdcard/shot.png') | Out-Null
  Write-Host "  $Name.png"
}

function Tap {
  param([int]$X, [int]$Y, [int]$Wait = 900)
  Invoke-Adb @('shell', 'input', 'tap', "$X", "$Y") | Out-Null
  Start-Sleep -Milliseconds $Wait
}

function TypeText {
  param([string]$Text)
  Invoke-Adb @('shell', 'input', 'text', $Text.Replace(' ', '%s')) | Out-Null
  Start-Sleep -Milliseconds 400
}

New-Item -ItemType Directory -Force -Path $outDir | Out-Null

# A clean install, so the first-run flow is actually the first run.
Write-Host 'Installing the release build...'
Invoke-Adb @('uninstall', $package) 2>&1 | Out-Null
Invoke-Adb @('install', '-r', $apk)

Write-Host 'Launching...'
Invoke-Adb @('shell', 'monkey', '-p', $package, '-c', 'android.intent.category.LAUNCHER', '1') | Out-Null
Start-Sleep -Seconds 7

# Tab bar, shared by everything below.
$tabHome = @(135, 2296)
$tabDiary = @(407, 2296)
$tabWardrobe = @(674, 2296)
$tabProfile = @(944, 2296)

Write-Host 'Capturing...'

Save-Shot '01-welcome'
Tap 540 1956                      # the START heart

Save-Shot '02-choose-your-bulldog'
Tap 288 1260                      # the coat in the second row, left
Tap 540 2214 1400                 # This one

# Tap into the field before typing: the name screen does not raise the keyboard on its own, and
# `input text` goes nowhere without a focused field. ESC then drops the keyboard so it is not
# sitting over the heart.
Tap 540 1056
TypeText 'Biscuit'
Invoke-Adb @('shell', 'input', 'keyevent', '111') | Out-Null
Start-Sleep -Milliseconds 600
Tap 540 1374 2400                 # the heart: START HERE

# Four care actions. The empty-state card disappears after the first one, which moves the hearts
# up the screen — hence two sets of coordinates.
Tap 174 1884                      # FEED, with the hint card still present
Tap 431 1590                      # WALK
Tap 688 1590                      # PLAY
Save-Shot '03-home'

Tap 944 1590                      # REST, for the sleeping pose
Save-Shot '04-home-resting'

Tap $tabDiary[0] $tabDiary[1] 1600
Save-Shot '05-diary'

Tap 540 1966                      # Add mood check-in
Tap 838 1146                      # four hearts
Tap 540 1440                      # Save
Start-Sleep -Seconds 2

Tap $tabWardrobe[0] $tabWardrobe[1] 1600
Save-Shot '06-wardrobe'

# Sort by cost before buying. Four care actions pay 25 coins, and the alphabetically first item
# costs 35 — without this the purchase silently fails and the dog is photographed wearing nothing.
Tap 413 810 1200                  # sort: Cost
Tap 288 1380                      # unlock the cheapest item
Tap 288 1380                      # wear it
Tap $tabHome[0] $tabHome[1] 1600
Save-Shot '07-home-dressed'

Tap $tabProfile[0] $tabProfile[1] 1600
Save-Shot '08-profile'

Write-Host ''
Write-Host "Screenshots in $outDir"
Write-Host 'Play needs at least two phone screenshots; eight is the maximum shown on a listing.'
