# Run from a Windows workstation with the .NET 10 SDK. This script never runs
# the desktop app. Only the executable, docs and dependency notices are copied.
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$project = Join-Path $root 'src\YouXia.csproj'
$version = ([xml](Get-Content -LiteralPath $project -Raw -Encoding UTF8)).Project.PropertyGroup.Version
$artifacts = Join-Path $root 'artifacts'
$staging = Join-Path $artifacts ([guid]::NewGuid().ToString('N'))
$app = Join-Path $staging 'app'
$bundle = Join-Path $staging 'bundle'
$notices = Join-Path $bundle 'THIRD-PARTY'
[IO.Directory]::CreateDirectory($notices) | Out-Null
$archive = Join-Path $artifacts "YouXia-v$version-win-x64.zip"

dotnet restore $project --locked-mode
if ($LASTEXITCODE) { throw 'Restore failed.' }
dotnet publish $project -c Release --no-restore -o $app -p:UseSharedCompilation=false
if ($LASTEXITCODE) { throw 'Publish failed.' }

$binary = @(Get-ChildItem -LiteralPath $app -Filter '*.exe' -File)
if ($binary.Count -ne 1) { throw 'Expected a single executable.' }
Copy-Item -LiteralPath $binary[0].FullName -Destination $bundle
foreach ($file in 'README.md','GUIDE.md') {
    Copy-Item -LiteralPath (Join-Path $root $file) -Destination $bundle
}

$docs = Join-Path $bundle 'docs'
[IO.Directory]::CreateDirectory($docs) | Out-Null
Copy-Item -LiteralPath (Join-Path $root 'docs\preview.png') -Destination $docs

$assets = Get-Content -LiteralPath (Join-Path $root 'src\obj\project.assets.json') -Raw -Encoding UTF8 | ConvertFrom-Json
$packages = $assets.packageFolders.PSObject.Properties.Name | Select-Object -First 1
$runtime = $assets.project.frameworks.PSObject.Properties.Value.downloadDependencies
$webview = $assets.libraries.PSObject.Properties.Name |
    Where-Object { $_ -like 'Microsoft.Web.WebView2/*' } | Select-Object -First 1
if (-not $webview) { throw 'Missing WebView2 dependency.' }
$components = @($webview)
foreach ($id in 'Microsoft.NETCore.App.Runtime.win-x64','Microsoft.WindowsDesktop.App.Runtime.win-x64') {
    $found = $runtime | Where-Object { $_.name -eq $id } | Select-Object -First 1
    if (!$found) { throw "Cannot determine $id version." }
    $resolved = ($found.version.Trim('[',']').Split(',')[0]).Trim()
    $components += "$id/$resolved"
}
foreach ($component in $components) {
    $folder = Join-Path $packages ($component.ToLowerInvariant())
    $files = @(Get-ChildItem -LiteralPath $folder -File | Where-Object { $_.Name -match 'LICENSE|NOTICE' })
    if (!$files.Count) { throw "Missing notices for $component." }
    foreach ($file in $files) {
        $name = ($component.Replace('/','-')) + '-' + $file.Name
        Copy-Item -LiteralPath $file.FullName -Destination (Join-Path $notices $name)
    }
}

Add-Type -AssemblyName System.IO.Compression.FileSystem
$tempZip = Join-Path $staging 'bundle.zip'
[IO.Compression.ZipFile]::CreateFromDirectory($bundle, $tempZip)
Copy-Item -LiteralPath $tempZip -Destination $archive -Force
$sha = (Get-FileHash -LiteralPath $archive -Algorithm SHA256).Hash.ToLowerInvariant()
[IO.File]::WriteAllText("$archive.sha256", "$sha  $([IO.Path]::GetFileName($archive))" + [Environment]::NewLine, [Text.Encoding]::ASCII)
Write-Output "Created $archive"
Write-Output "SHA-256 $sha"
