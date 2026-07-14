$filePath = "index.html"
$lines = Get-Content -Path $filePath

$startIndex = -1
for ($i = 0; $i -lt $lines.Length; $i++) {
    if ($lines[$i] -like "*24.5 *C*" -and $lines[$i+2] -like "*laborChart.update()*") {
        $startIndex = $i - 1
        break
    }
}

if ($startIndex -ne -1) {
    Write-Output "Found target starting at line $startIndex"
    
    $endIndex = -1
    for ($j = $startIndex; $j -lt $lines.Length; $j++) {
        if ($lines[$j] -like "*toggleSidebar()*" -and $lines[$j+2] -eq "    }") {
            $endIndex = $j + 2
            break
        }
    }
    
    if ($endIndex -ne -1) {
        Write-Output "Found end at line $endIndex"
        
        $replacementText = Get-Content -Raw -Path "replacement.txt"
        
        $newLines = $lines[0..($startIndex-1)]
        $newLines += $replacementText -split "`r?`n"
        $newLines += $lines[$endIndex..($lines.Length-1)]
        
        $newLines | Out-File -FilePath $filePath -Encoding utf8
        Write-Output "SUCCESSFULLY RESTORED"
    } else {
        Write-Output "Error: End index not located."
    }
} else {
    Write-Output "Error: Start index not located."
}
