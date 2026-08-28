<#
.SYNOPSIS
  Records a screen capture of the app being used, for the delivery video.

.DESCRIPTION
  Starts `adb shell screenrecord` and then drives the app through the whole flow — first run, the
  four care actions, the diary charts filling in, a mood check-in, a wardrobe purchase, putting the
  item on, and the profile stats that result. The walk is scripted so the video can be re-recorded
  after any change instead of being performed by hand once.

  Pass -Manual to record without driving anything, and use the app yourself while it runs.

  screenrecord caps a clip at three minutes; this walk takes about eighty seconds.

.PARAMETER Seconds
  Recording length, 20 to 180. Defaults to 100.

.PARAMETER Manual
  Record only. Drive the app yourself.

.EXAMPLE
  npm run demo
#>

param(
  [ValidateRange(20, 180)][int]$Seconds = 100,
  [switch]$Manual,
  [switch]$KeepData,
  [string]$Serial = '',
  [string]$Sdk = 'C:\Android\Sdk'
)

$ErrorActionPreference = 'Stop'

$root = Split-Path -Parent $PSScriptRoot
$adb = Join-Path $Sdk 'platform-tools\adb.exe'
$apk = Join-Path $root 'android\app\build\outputs\apk\release\app-release.apk'
$output = Join-Path $root 'release\BulldogLife-demo.mp4'
$package = 'com.bulldoglife.app'

if (-not (Test-Path $adb)) { throw "adb not found at $adb" }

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

function Tap {
  param([int]$X, [int]$Y, [int]$Wait = 1100)
  Invoke-Adb @('shell', 'input', 'tap', "$X", "$Y") | Out-Null
  Start-Sleep -Milliseconds $Wait
}

function TypeText {
  param([string]$Text)
  Invoke-Adb @('shell', 'input', 'text', $Text.Replace(' ', '%s')) | Out-Null
  Start-Sleep -Milliseconds 500
}

if (-not $Manual -and -not $KeepData) {
  if (-not (Test-Path $apk)) { throw "No release APK. Run: cd android; ./gradlew assembleRelease" }
  Write-Host 'Reinstalling so the video starts at the first run...'
  Invoke-Adb @('uninstall', $package) 2>&1 | Out-Null
  Invoke-Adb @('install', '-r', $apk) | Out-Null
}

Write-Host 'Launching...'
Invoke-Adb @('shell', 'monkey', '-p', $package, '-c', 'android.intent.category.LAUNCHER', '1') | Out-Null
Start-Sleep -Seconds 7

# screenrecord blocks, so it goes in its own job while the walk runs against the same device.
Write-Host "Recording $Seconds seconds..."
$recorder = Start-Job -ScriptBlock {
  param($adb, $adbArgs, $seconds)
  & $adb @adbArgs shell screenrecord --time-limit $seconds --bit-rate 6000000 /sdcard/bulldog-demo.mp4
} -ArgumentList $adb, $adbArgs, $Seconds

Start-Sleep -Seconds 2

if ($Manual) {
  Write-Host 'Use the app now.'
} else {
  # The same walk the screenshots take, paced for video rather than for stills.
  Tap 540 1956 1400                 # the START heart
  Tap 288 1260                      # choose a coat
  Tap 540 2214 1500                 # This one
  Tap 540 1056 900                  # focus the name field
  TypeText 'Biscuit'
  Invoke-Adb @('shell', 'input', 'keyevent', '111') | Out-Null
  Start-Sleep -Milliseconds 700
  Tap 540 1374 2400                 # the heart: START HERE

  Tap 174 1884 2600                 # FEED  (hint card still on screen)
  Tap 431 1590 2600                 # WALK
  Tap 688 1590 2600                 # PLAY
  Tap 944 1590 3000                 # REST

  Tap 407 2296 2600                 # Diary
  Tap 540 1966 1600                 # Add mood check-in
  Tap 838 1146 1200                 # four hearts
  Tap 540 1440 2600                 # Save

  Tap 674 2296 2400                 # Wardrobe
  Tap 413 810 1600                  # sort: Cost, so the cheapest item is affordable
  Tap 288 1380 1800                 # unlock it
  Tap 288 1380 2000                 # wear it
  Tap 135 2296 3200                 # Home, wearing it

  Tap 944 2296 3000                 # Profile
  Invoke-Adb @('shell', 'input', 'swipe', '540', '1800', '540', '900', '400') | Out-Null
  Start-Sleep -Seconds 3
}

Wait-Job $recorder | Out-Null
Receive-Job $recorder | Out-Null
Remove-Job $recorder

Write-Host 'Pulling...'
New-Item -ItemType Directory -Force -Path (Split-Path -Parent $output) | Out-Null
Invoke-Adb @('pull', '/sdcard/bulldog-demo.mp4', $output)
Invoke-Adb @('shell', 'rm', '/sdcard/bulldog-demo.mp4') | Out-Null

Write-Host "Saved to $output"
