$logPath = "C:\Users\tndls\.gemini\antigravity-ide\brain\ce75eb1f-0f0a-4fcf-af30-6cc2c6be483b\.system_generated\logs\transcript_full.jsonl"
$logText = [System.IO.File]::ReadAllText($logPath, [System.Text.Encoding]::UTF8)
$lines = $logText -split "`n"

$htmlLines = @{}
$targetSteps = @(142, 146, 150, 160, 166, 168)

foreach ($line in $lines) {
    if ([string]::IsNullOrWhiteSpace($line)) { continue }
    try {
        $json = ConvertFrom-Json $line -ErrorAction Stop
        if ($null -eq $json) { continue }
        
        $stepIndex = $json.step_index
        if ($stepIndex -in $targetSteps) {
            $content = $json.content
            if ($content -like "*Showing lines*") {
                $contentLines = $content -split "`n"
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
        $rebuildLines.Add("")
    }
}

$targetStart = 343
$targetEnd = 356

$replacementPath = Join-Path $PSScriptRoot "replacement.txt"
$replacementText = [System.IO.File]::ReadAllText($replacementPath, [System.Text.Encoding]::UTF8)
$replacementLines = $replacementText -split "`r?`n"

$finalLines = New-Object System.Collections.Generic.List[string]
for ($i = 0; $i -lt $targetStart; $i++) {
    $finalLines.Add($rebuildLines[$i])
}
foreach ($rLine in $replacementLines) {
    $finalLines.Add($rLine)
}
for ($i = ($targetEnd + 1); $i -lt $rebuildLines.Count; $i++) {
    $finalLines.Add($rebuildLines[$i])
}

$outPath = Join-Path $PSScriptRoot "index.html"
$finalText = [string]::Join("`n", $finalLines)

[System.IO.File]::WriteAllText($outPath, $finalText, [System.Text.Encoding]::UTF8)

Write-Output "RESTORE COMPLETED AND WRITTEN SUCCESSFULLY WITH CORRECT UTF-8 ENCODING!"
