$filePath = Join-Path $PSScriptRoot "index.html"
$text = [System.IO.File]::ReadAllText($filePath, [System.Text.Encoding]::UTF8)

# Replace invalid React/JSX comments to HTML comments
$text = $text.Replace("{/* 2. CHARTS GRID */}", "<!-- 2. CHARTS GRID -->")
$text = $text.Replace("{/* Labor Chart (2 cols on large screen) */}", "<!-- Labor Chart (2 cols on large screen) -->")

# Replace corrupted unicode escapes with clean Korean literals
$text = $text.Replace("\ubcd1\ud574\ucong", "병해충")
$text = $text.Replace("\uc804\uc1a\ubc0f", "전송 및")

# Also replace some other corrupted unicode occurrences if they exist
$text = $text.Replace('textContent = "6\ub2e8\uacc4: \uc791\uc5c5 燁삳똾?믤€⑥쥓??;', 'textContent = "6단계: 작업 유형";')
$text = $text.Replace('textContent = "7\ub2e8\uacc4: 燁살쓻?싧칰??ъ엯 \uc790\uc7ac";', 'textContent = "7단계: 투입 자재";')

# Write back to file with proper UTF-8 encoding
[System.IO.File]::WriteAllText($filePath, $text, [System.Text.Encoding]::UTF8)
Write-Output "STRING REPLACE COMPLETED SUCCESSFULLY!"
