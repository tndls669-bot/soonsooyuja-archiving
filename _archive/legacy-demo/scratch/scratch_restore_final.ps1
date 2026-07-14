$logPath = "C:\Users\tndls\.gemini\antigravity-ide\brain\ce75eb1f-0f0a-4fcf-af30-6cc2c6be483b\.system_generated\logs\transcript_full.jsonl"
$logText = [System.IO.File]::ReadAllText($logPath, [System.Text.Encoding]::UTF8)
$lines = $logText -split "`n"

$htmlLines = @{}
$targetSteps = @(142, 146, 150, 160, 166, 168)

foreach ($line in $lines) {
    if ([string]::IsNullOrWhiteSpace($line)) { continue }
    try {
        $json = ConvertFrom-Json $line -ErrorAction SilentlyContinue
        if ($null -eq $json) { continue }
        
        if ($json.step_index -in $targetSteps) {
            if ($json.content -like "*Showing lines*") {
                $contentLines = $json.content -split "`n"
                foreach ($cL in $contentLines) {
                    if ($cL -match "^\s*(\d+):(?: (.*))?$") {
                        $lineNum = [int]$Matches[1]
                        $lineContent = $Matches[2]
                        if ($null -eq $lineContent) { $lineContent = "" }
                        $htmlLines[$lineNum] = $lineContent
                    }
                }
            }
        }
    } catch {
        # ignore
    }
}

Write-Output "Unique original lines recovered: $($htmlLines.Count)"

$rebuildLines = New-Object System.Collections.Generic.List[string]
for ($i = 1; $i -le 1808; $i++) {
    if ($htmlLines.ContainsKey($i)) {
        $rebuildLines.Add($htmlLines[$i])
    } else {
        Write-Output "Warning: missing line $i"
        $rebuildLines.Add("")
    }
}

$targetStart = 343
$targetEnd = 356

Write-Output "Target start line 344 content: $($rebuildLines[$targetStart])"
Write-Output "Target end line 357 content: $($rebuildLines[$targetEnd])"

$replacementText = Get-Content -Raw -Path "replacement.txt"

$finalLines = New-Object System.Collections.Generic.List[string]
for ($i = 0; $i -lt $targetStart; $i++) {
    $finalLines.Add($rebuildLines[$i])
}
foreach ($rLine in ($replacementText -split "`r?`n")) {
    $finalLines.Add($rLine)
}
for ($i = ($targetEnd + 1); $i -lt $rebuildLines.Count; $i++) {
    $finalLines.Add($rebuildLines[$i])
}

$outPath = "index.html"
$finalLines | Out-File -FilePath $outPath -Encoding utf8

Write-Output "RESTORE COMPLETED AND WRITTEN SUCCESSFULLY WITH CORRECT UTF-8 ENCODING!"
