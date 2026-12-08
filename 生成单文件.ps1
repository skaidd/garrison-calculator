$ErrorActionPreference = 'Stop'
$project = Join-Path $PSScriptRoot '源码'

function Get-ImageDataUri([string]$relativePath) {
    $path = Join-Path $project $relativePath
    $format = [IO.Path]::GetExtension($path).TrimStart('.')
    return 'data:image/' + $format + ';base64,' + [Convert]::ToBase64String([IO.File]::ReadAllBytes($path))
}

$html = [IO.File]::ReadAllText((Join-Path $project '阵容规划器.html'))
$css = [IO.File]::ReadAllText((Join-Path $project '规划器.css'))
$html = $html.Replace('<link rel="stylesheet" href="规划器.css">', '<style>' + $css + '</style>')
$html = [regex]::Replace($html, '<script src="([^"]+)"></script>', {
    param($match)
    $name = $match.Groups[1].Value
    $code = [IO.File]::ReadAllText((Join-Path $project $name))
    if ($name -in 'data.js', 'strategy-data.js') {
        $code = [regex]::Replace($code, '("avatar":\s*")((?:\./)?assets/[^"]+)(")', {
            param($avatar)
            return $avatar.Groups[1].Value + (Get-ImageDataUri $avatar.Groups[2].Value) + $avatar.Groups[3].Value
        })
    }
    if ($name -eq '规划器.js') {
        $icons = @{}
        foreach ($icon in Get-ChildItem -LiteralPath $project -Filter '卫戍协议_盟约_*.png') {
            $icons[$icon.BaseName.Substring('卫戍协议_盟约_'.Length)] = Get-ImageDataUri $icon.Name
        }
        $code = 'const embeddedIcons=' + (ConvertTo-Json -InputObject $icons -Compress) + ";`n" + $code
        $code = $code.Replace("src=""卫戍协议_盟约_'+esc(n)+'.png""", "src=""'+embeddedIcons[n]+'""")
    }
    return '<script>' + $code + '</script>'
})
return $html
