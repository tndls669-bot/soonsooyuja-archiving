$logPath = "C:\Users\tndls\.gemini\antigravity-ide\brain\ce75eb1f-0f0a-4fcf-af30-6cc2c6be483b\.system_generated\logs\transcript_full.jsonl"
$logText = [System.IO.File]::ReadAllText($logPath, [System.Text.Encoding]::UTF8)
$lines = $logText -split "`n"

foreach ($line in $lines) {
    if ([string]::IsNullOrWhiteSpace($line)) { continue }
    try {
        $json = ConvertFrom-Json $line -ErrorAction SilentlyContinue
        if ($null -eq $json) { continue }
        
        if ($json.content -like "*Showing lines*") {
            $count = 0
            $contentLines = $json.content -split "`n"
            $firstLine = -1
            $lastLine = -1
            foreach ($cL in $contentLines) {
                if ($cL -match "^\s*(\d+):") {
                    $num = [int]$Matches[1]
                    if ($firstLine -eq -1) { $firstLine = $num }
                    $lastLine = $num
                    $count++
                }
            }
            Write-Output "Step $($json.step_index): Showing lines $firstLine to $lastLine ($count lines)"
        }
    } catch {
        # ignore
    }
}
