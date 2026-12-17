# Usage: close Unity, then run .\Restore-PicoSDK.ps1 in this project.
# Restores only the official PICO OpenXR editor and runtime, without sample
# models, enterprise, or online account SDKs. No SDK files are redistributed.
[CmdletBinding()]
param([string] $Archive)
$ErrorActionPreference = "Stop"
$ProgressPreference = "SilentlyContinue"
$commit = "3aa3e62bff41df618529eeb60ff02c29a515dafe"
$digest = "7F540316CD449986E4C98C829ED097F629AC89DCE0E1924BADC115D2E7C87663"
$url = "https://codeload.github.com/Pico-Developer/PICO-Unity-OpenXR-SDK/tar.gz/$commit"
$packages = Join-Path $PSScriptRoot "Packages"
if (-not (Test-Path -LiteralPath (Join-Path $packages "manifest.json"))) { throw "Place this script next to the Packages folder." }
$dest = Join-Path $packages "pico-openxr-1.4.1.tgz"
$tempPath = [IO.Path]::GetFullPath([IO.Path]::GetTempPath())
$stage = Join-Path $tempPath ("NursingLab-Pico-" + [guid]::NewGuid().ToString("N"))
$extract = Join-Path $stage "package"
New-Item -ItemType Directory -Path $extract -Force | Out-Null
try {
    if (-not $Archive) {
        $Archive = Join-Path $stage "source.tar.gz"
        [Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
        Write-Host "Downloading PICO OpenXR SDK 1.4.1 from the official GitHub repository..."
        Invoke-WebRequest -UseBasicParsing -Uri $url -OutFile $Archive -TimeoutSec 180
    }
    if ((Get-FileHash -Algorithm SHA256 -LiteralPath $Archive).Hash -ne $digest) {
        throw "SHA256 mismatch. Check the official SDK release before updating the pinned hash."
    }
    $base = "PICO-Unity-OpenXR-SDK-$commit"
    & tar.exe -xf $Archive -C $extract --strip-components=1 --exclude "$base/Assets*" --exclude "$base/Enterprise*" --exclude "$base/Platform*"
    if ($LASTEXITCODE -ne 0) {throw "Could not unpack PICO SDK."}
    $metadata = Get-Content -LiteralPath (Join-Path $extract "package.json") -Raw | ConvertFrom-Json
    if ($metadata.name -ne "com.unity.xr.openxr.picoxr" -or $metadata.version -ne "1.4.1") {throw "Unexpected package."}
    foreach ($rel in "LICENSE.md","Runtime/Android/arm64/libopenxr_loader.so","Runtime/Android/arm64/libopenxr_pico.so") {
        if (-not (Test-Path -LiteralPath (Join-Path $extract $rel))) { throw "Missing expected file $rel." }
    }
    $output = Join-Path $stage "sdk.tgz"
    & tar.exe -czf $output -C $stage package
    if ($LASTEXITCODE -ne 0) { throw "Could not create local UPM package." }
    Copy-Item -LiteralPath $output -Destination $dest -Force
    Write-Host "SDK restored in $dest. Read the PICO license before distribution."
} finally {
    $resolved = (Resolve-Path -LiteralPath $stage).Path
    if (($resolved -eq $stage) -and ($resolved.StartsWith($tempPath,[StringComparison]::OrdinalIgnoreCase)) -and ((Split-Path -Leaf $resolved) -match '^NursingLab-Pico-[0-9a-f]{32}$')) {
        Remove-Item -LiteralPath $resolved -Recurse -Force
    }
}
