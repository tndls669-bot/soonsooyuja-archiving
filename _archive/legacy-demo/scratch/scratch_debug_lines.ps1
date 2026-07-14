$logPath = "C:\Users\tndls\.gemini\antigravity-ide\brain\ce75eb1f-0f0a-4fcf-af30-6cc2c6be483b\.system_generated\logs\transcript_full.jsonl"
$logText = Get-Content -Raw -Path $logPath
$lines = $logText -split "`n"

foreach ($line in $lines) {
    if ([string]::IsNullOrWhiteSpace($line)) { continue }
    $json = ConvertFrom-Json $line -ErrorAction SilentlyContinue
    if ($null -eq $json) { continue }
    
    if ($json.step_index -eq 168) {
        $contentLines = $json.content -split "`n"
        Write-Output "Step 168 total content lines: $($contentLines.Count)"
        Write-Output "First 20 lines:"
        Write-Output ($contentLines[0..20] -join "`r`n")
        Write-Output "Last 20 lines:"
        Write-Output ($contentLines[-20..-1] -join "`r`n")
    }
}
