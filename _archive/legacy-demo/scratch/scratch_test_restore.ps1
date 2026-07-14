$logPath = "C:\Users\tndls\.gemini\antigravity-ide\brain\ce75eb1f-0f0a-4fcf-af30-6cc2c6be483b\.system_generated\logs\transcript_full.jsonl"
$logText = [System.IO.File]::ReadAllText($logPath, [System.Text.Encoding]::UTF8)
$lines = $logText -split "`n"

$htmlLines = @{}

foreach ($line in $lines) {
    if ([string]::IsNullOrWhiteSpace($line)) { continue }
    try {
        $json = ConvertFrom-Json $line -ErrorAction SilentlyContinue
        if ($null -eq $json) { continue }
        
        if ($json.content -like "*index.html*" -and $json.content -like "*Showing lines*") {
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
    } catch {
        # ignore parse errors
    }
}

Write-Output "Total unique lines recovered: $($htmlLines.Count)"
# Let's see if we have lines from 1 to 1808
$missing = @()
for ($i = 1; $i -le 1808; $i++) {
    if (-not $htmlLines.ContainsKey($i)) {
        $missing += $i
    }
}
Write-Output "Missing lines count: $($missing.Count)"
if ($missing.Count -gt 0) {
    Write-Output "First few missing lines: $($missing[0..9] -join ', ')"
}
