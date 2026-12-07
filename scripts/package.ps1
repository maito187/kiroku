$ErrorActionPreference = "Stop"
$Root = Split-Path -Parent $PSScriptRoot
$DistDir = Join-Path $Root "dist\Kiroku"
$ArtifactsDir = Join-Path $Root "artifacts"

if (-not (Test-Path (Join-Path $DistDir "Kiroku.exe"))) {
    throw "No se encontro dist\Kiroku\Kiroku.exe. Ejecuta scripts\build.ps1 primero."
}

New-Item -ItemType Directory -Force -Path $ArtifactsDir | Out-Null

$StageDir = Join-Path $env:TEMP ("KirokuStage_" + [guid]::NewGuid().ToString("N").Substring(0, 8))
New-Item -ItemType Directory -Force -Path $StageDir | Out-Null

try {
    $InnoCandidates = @(
        "$env:LOCALAPPDATA\Programs\Inno Setup 6\ISCC.exe",
        "${env:ProgramFiles(x86)}\Inno Setup 6\ISCC.exe",
        "$env:ProgramFiles\Inno Setup 6\ISCC.exe"
    )
    $InnoPath = $InnoCandidates | Where-Object { Test-Path $_ } | Select-Object -First 1
    if ($InnoPath) {
        Write-Host "[package] Compilando instalador con Inno Setup 6 ($InnoPath)..." -ForegroundColor Cyan
        & $InnoPath "/O$StageDir" "/FKiroku-Setup" (Join-Path $Root "installer\Kiroku.iss")
        if ($LASTEXITCODE -ne 0) { throw "ISCC fallo." }
        $SetupTarget = Join-Path $ArtifactsDir "Kiroku-Setup.exe"
        Copy-Item (Join-Path $StageDir "Kiroku-Setup.exe") $SetupTarget -Force
    } else {
        Write-Host "[package] Inno Setup 6 no detectado; creando paquete portable ZIP..." -ForegroundColor Yellow
        $PortableStage = Join-Path $StageDir "Kiroku-Portable.zip"
        $DistParent = Split-Path -Parent $DistDir
        & tar.exe -a -c -f $PortableStage -C $DistParent "Kiroku"
        if ($LASTEXITCODE -ne 0) {
            Compress-Archive -Path $DistDir -DestinationPath $PortableStage -CompressionLevel Optimal
        }
        Copy-Item $PortableStage (Join-Path $ArtifactsDir "Kiroku-Portable.zip") -Force
    }
} finally {
    if (Test-Path $StageDir) { Remove-Item $StageDir -Recurse -Force -ErrorAction SilentlyContinue }
}

$HashesFile = Join-Path $ArtifactsDir "SHA256SUMS.txt"
Get-ChildItem $ArtifactsDir -File | Where-Object { $_.Name -ne "SHA256SUMS.txt" } | ForEach-Object {
    $h = (Get-FileHash $_.FullName -Algorithm SHA256).Hash.ToLower()
    "$h  $($_.Name)"
} | Set-Content -Path $HashesFile -Encoding UTF8

Write-Host "[package] Artefactos listos en $ArtifactsDir" -ForegroundColor Green
