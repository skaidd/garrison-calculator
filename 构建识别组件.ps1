[CmdletBinding()]
param(
    [Parameter(Mandatory)][string]$YayaDirectory,
    [string]$OutputDirectory = (Join-Path $PSScriptRoot '发布')
)

$ErrorActionPreference = 'Stop'
$yaya = (Resolve-Path -LiteralPath $YayaDirectory).Path
$app = Join-Path $yaya 'app'
$native = Join-Path $app 'runtimes/win-x64/native'
$data = Join-Path $yaya 'data'
$dataFiles = @(
    'operators.json', 'equipment.json', 'garrison_maps.json', 'garrison_board_refs.json',
    'covenant_ids.json', 'covenant_bar_digits.json', 'prototypes.json', 'summons.json',
    'summon-templates.bin.gz', 'sprite-templates.bin.gz', 'sprite-model.onnx', 'sprite-model-classes.json',
    'field', 'model', 'maa_resource'
)
$libraries = @('OpenCvSharpExtern.dll', 'onnxruntime.dll', 'onnxruntime_providers_shared.dll', 'System.Numerics.Tensors.dll')
$notices = @('LICENSE', 'LICENSE.upstream', 'NOTICE', 'ASSETS.md')
foreach ($required in @(
    (Join-Path $app 'ASPAssistant.Core.dll'), $native
) + ($dataFiles | ForEach-Object { Join-Path $data $_ }) +
    ($libraries | ForEach-Object { Join-Path $app $_ }) +
    ($notices | ForEach-Object { Join-Path $yaya $_ })) {
    if (!(Test-Path -LiteralPath $required)) {
        throw "缺少识别所需文件 $required 。请指定高效雅雅 v1.3.15 的安装目录。"
    }
}

$worker = Join-Path $OutputDirectory 'recognizer'
$project = Join-Path $PSScriptRoot '识别组件/GarrisonRecognizer.csproj'
& dotnet publish $project -c Release --self-contained false "-p:YayaApp=$app" -o $worker
if ($LASTEXITCODE -ne 0) { throw '识别组件构建失败。请确认已安装 Windows x64 .NET 8 SDK。' }

$workerData = Join-Path $worker 'data'
$workerNative = Join-Path $worker 'runtimes/win-x64/native'
New-Item -ItemType Directory -Path $workerData, $workerNative -Force | Out-Null
foreach ($name in $dataFiles) {
    Copy-Item -LiteralPath (Join-Path $data $name) -Destination $workerData -Recurse -Force
}
foreach ($name in $libraries) {
    Copy-Item -LiteralPath (Join-Path $app $name) -Destination $worker -Force
}
Get-ChildItem -LiteralPath $native -File -Filter '*.dll' | Copy-Item -Destination $workerNative -Force
foreach ($name in $notices) {
    Copy-Item -LiteralPath (Join-Path $yaya $name) -Destination $worker -Force
}
Copy-Item -LiteralPath (Join-Path $PSScriptRoot '识别组件/NOTICE-独立识别.md') -Destination $worker -Force
Write-Output "识别组件已生成：$worker"
