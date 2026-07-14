$filePath = Join-Path $PSScriptRoot "index.html"
$text = [System.IO.File]::ReadAllText($filePath, [System.Text.Encoding]::UTF8)

$patchPath = Join-Path $PSScriptRoot "replacement_patch.txt"
$patchText = [System.IO.File]::ReadAllText($patchPath, [System.Text.Encoding]::UTF8)

# Normalize LF for safe substring extraction
$text = $text -replace "`r`n", "`n"
$patchText = $patchText -replace "`r`n", "`n"

$keys = @("CASE5", "CASE6", "CASE10", "CASE11", "CASE12")

foreach ($k in $keys) {
    $targetAnchor = "---TARGET_$k---`n"
    $replaceAnchor = "---REPLACE_$k---`n"
    
    $tIdx = $patchText.IndexOf($targetAnchor)
    $rIdx = $patchText.IndexOf($replaceAnchor)
    
    if ($tIdx -ge 0 -and $rIdx -ge 0) {
        $targetBlockStart = $tIdx + $targetAnchor.Length
        $targetBlockLength = $rIdx - $targetBlockStart
        $targetBlock = $patchText.Substring($targetBlockStart, $targetBlockLength).Trim("`n`r")
        
        $nextMarkerIdx = $patchText.Length
        foreach ($nextK in $keys) {
            $nextAnchor = "---TARGET_$nextK---`n"
            $nIdx = $patchText.IndexOf($nextAnchor)
            if ($nIdx -gt $rIdx -and $nIdx -lt $nextMarkerIdx) {
                $nextMarkerIdx = $nIdx
            }
        }
        
        $replaceBlockStart = $rIdx + $replaceAnchor.Length
        $replaceBlockLength = $nextMarkerIdx - $replaceBlockStart
        $replaceBlock = $patchText.Substring($replaceBlockStart, $replaceBlockLength).Trim("`n`r")
        
        # literal replace
        $text = $text.Replace($targetBlock, $replaceBlock)
        Write-Output "Processed block $k"
    }
}

# Write back with CRLF
$text = $text -replace "`n", "`r`n"
[System.IO.File]::WriteAllText($filePath, $text, [System.Text.Encoding]::UTF8)
Write-Output "PATCH SUCCESSFUL!"
