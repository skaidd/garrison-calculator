param(
    [ValidatePattern('^[^/\\:]+\.exe$')]
    [string]$OutputName = '卫戍协议战斗叠层计算器.exe',
    [ValidatePattern('^\d+\.\d+\.\d+$')]
    [string]$AppVersion = '1.0.4',
    [ValidateSet('Setup','Calculator-Only')]
    [string]$Edition = 'Calculator-Only',
    [string]$ImageImportData
)

$ErrorActionPreference = 'Stop'
$project = $PSScriptRoot
$build = Join-Path $project ('.desktop-build-' + [Guid]::NewGuid().ToString('N'))
$version = '1.0.4370.26'
$expectedHash = '6y+vmgBDP/1YeSZiQt9JRSj3w5ffdiL/uu/SwIQ3hSgyvqcnRGunhOvwGGG5WOrDp150G6MP8JjRG8AtW5FZ5w=='
$compiler = Join-Path $env:WINDIR 'Microsoft.NET/Framework64/v4.0.30319/csc.exe'
$source = Join-Path $project '源码'
$release = Join-Path $project '发布'
$output = Join-Path $release $OutputName
New-Item -ItemType Directory -Path $release -Force | Out-Null

New-Item -ItemType Directory -Path $build | Out-Null
try {
    $packageUrl = "https://api.nuget.org/v3-flatcontainer/microsoft.web.webview2/$version/microsoft.web.webview2.$version.nupkg"
    $package = (Invoke-WebRequest -Uri $packageUrl).Content
    $sha = [Security.Cryptography.SHA512]::Create()
    try { $actualHash = [Convert]::ToBase64String($sha.ComputeHash($package)) } finally { $sha.Dispose() }
    if ($actualHash -ne $expectedHash) { throw 'WebView2 SDK 校验失败。' }
    Add-Type -AssemblyName System.IO.Compression
    $stream = [IO.MemoryStream]::new($package)
    $zip = [IO.Compression.ZipArchive]::new($stream)
    $resources = [ordered]@{
        'Microsoft.Web.WebView2.Core.dll' = 'lib/net462/Microsoft.Web.WebView2.Core.dll'
        'Microsoft.Web.WebView2.WinForms.dll' = 'lib/net462/Microsoft.Web.WebView2.WinForms.dll'
        'WebView2Loader.dll' = 'runtimes/win-x64/native/WebView2Loader.dll'
        'LICENSE.txt' = 'LICENSE.txt'
        'NOTICE.txt' = 'NOTICE.txt'
    }
    try {
        foreach ($name in $resources.Keys) {
            $entry = $zip.GetEntry($resources[$name]).Open()
            $out = [IO.File]::Create((Join-Path $build $name))
            try { $entry.CopyTo($out) } finally { $out.Dispose(); $entry.Dispose() }
        }
    } finally {
        $zip.Dispose()
        $stream.Dispose()
    }

    $html = & (Join-Path $project '生成单文件.ps1') -ImageImportData $ImageImportData
    [IO.File]::WriteAllText((Join-Path $build 'app.html'), $html)
    $exe = Join-Path $build 'calculator.exe'
    $manifest = Join-Path $source '桌面程序.manifest'
    $icon = Join-Path $source '应用图标.ico'
    $args = @('/nologo', '/codepage:65001', '/optimize+', '/target:winexe', '/platform:x64',
        "/win32manifest:$manifest", "/win32icon:$icon", "/out:$exe", "/resource:$icon,app.ico")
    foreach ($name in @($resources.Keys) + @('app.html')) {
        $args += '/resource:' + (Join-Path $build $name) + ',' + $name
    }
    foreach ($name in 'Microsoft.Web.WebView2.Core.dll','Microsoft.Web.WebView2.WinForms.dll') {
        $args += '/reference:' + (Join-Path $build $name)
    }
    $versionSource = Join-Path $build 'AssemblyInfo.cs'
    [IO.File]::WriteAllText($versionSource, @"
using System.Reflection;
[assembly: AssemblyTitle("卫戍协议战斗叠层计算器")]
[assembly: AssemblyProduct("卫戍协议战斗叠层计算器")]
[assembly: AssemblyFileVersion("$AppVersion.0")]
[assembly: AssemblyInformationalVersion("$AppVersion")]
[assembly: AssemblyConfiguration("$Edition")]
"@)
    & $compiler @args /reference:System.Web.Extensions.dll $versionSource (Join-Path $source '桌面程序.cs') (Join-Path $source '游戏截屏.cs') (Join-Path $source '独立识别桥.cs') (Join-Path $source '应用更新.cs')
    if ($LASTEXITCODE -ne 0) { throw '桌面程序编译失败。' }
    Copy-Item -LiteralPath $exe -Destination $output -Force
    Write-Output $output
} finally {
    $target = (Resolve-Path -LiteralPath $build).Path
    if ([IO.Path]::GetDirectoryName($target) -eq $project -and [IO.Path]::GetFileName($target).StartsWith('.desktop-build-')) {
        Remove-Item -LiteralPath $target -Recurse -Force
    }
}
