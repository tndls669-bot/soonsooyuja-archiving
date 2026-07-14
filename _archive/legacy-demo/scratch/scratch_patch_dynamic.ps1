$filePath = Join-Path $PSScriptRoot "index.html"
$lines = [System.IO.File]::ReadAllLines($filePath, [System.Text.Encoding]::UTF8)

# 1. Define replacement strings securely via char codes
$str_step6 = [string]([char]0x0036 + [char]0xb2e8 + [char]0xacc4 + [char]0x003a + [char]0x0020 + [char]0xc791 + [char]0xc5c5 + [char]0x0020 + [char]0xc720 + [char]0xd615) # "6단계: 작업 유형"
$str_step7 = [string]([char]0x0037 + [char]0xb2e8 + [char]0xacc4 + [char]0x003a + [char]0x0020 + [char]0xd22c + [char]0xc785 + [char]0x0020 + [char]0xc790 + [char]0xc7ac) # "7단계: 투입 자재"
$str_pest_instruction = [string]([char]0xbcd1 + [char]0xd574 + [char]0xcda9 + [char]0x0020 + [char]0xac10 + [char]0xc9c0 + [char]0x0020 + [char]0xc0c1 + [char]0xd0dc + [char]0xb97c + [char]0x0020 + [char]0xc120 + [char]0xd0dd + [char]0xd558 + [char]0xc138 + [char]0xc694 + [char]0x0020 + [char]0x0028 + [char]0xb2e4 + [char]0xc911 + [char]0xc120 + [char]0xd0dd + [char]0x0029) # "병해충 감지 상태를 선택하세요 (다중선택)"
$str_jeonsong_save = [string]([char]0xc804 + [char]0xc1a1 + [char]0x0020 + [char]0xbc0f + [char]0x0020 + [char]0xc800 + [char]0xc7a5) # "전송 및 저장"
$str_step11 = [string]([char]0x0031 + [char]0x0031 + [char]0xb2e8 + [char]0xacc4 + [char]0x003a + [char]0x0020 + [char]0xbcd1 + [char]0xd574 + [char]0xcda9 + [char]0x0020 + [char]0xac10 + [char]0xc9c0) # "11단계: 병해충 감지"
$str_step13 = [string]([char]0x0031 + [char]0x0033 + [char]0xb2e8 + [char]0xacc4 + [char]0x003a + [char]0x0020 + [char]0xbaa9 + [char]0xc18c + [char]0xb9ac + [char]0x0020 + [char]0xc7c3 + [char]0xc9c0) # "13단계: 목소리 일지"

# 2. Replace comments at the start (lines are roughly 330-335)
for ($i = 320; $i -lt 340; $i++) {
    if ($lines[$i] -like "*{/* 2. CHARTS GRID */}*") {
        $lines[$i] = "      <!-- 2. CHARTS GRID -->"
    }
    if ($lines[$i] -like "*{/* Labor Chart (2 cols on large screen) */}*") {
        $lines[$i] = "        <!-- Labor Chart (2 cols on large screen) -->"
    }
}

# 3. Patch case 5
$case5Idx = -1
for ($i = 0; $i -lt $lines.Length; $i++) {
    if ($lines[$i] -like "*case 5:*") { $case5Idx = $i; break }
}
if ($case5Idx -ne -1) {
    for ($j = $case5Idx; $j -lt ($case5Idx + 40); $j++) {
        if ($lines[$j] -like "*titleEl.textContent*") {
            $lines[$j] = '          if (titleEl) titleEl.textContent = "' + $str_step6 + '";'
            Write-Output "Patched case 5 title successfully."
            break
        }
    }
}

# 4. Patch case 6
$case6Idx = -1
for ($i = 0; $i -lt $lines.Length; $i++) {
    if ($lines[$i] -like "*case 6:*") { $case6Idx = $i; break }
}
if ($case6Idx -ne -1) {
    for ($j = $case6Idx; $j -lt ($case6Idx + 40); $j++) {
        if ($lines[$j] -like "*titleEl.textContent*") {
            $lines[$j] = '          if (titleEl) titleEl.textContent = "' + $str_step7 + '";'
            Write-Output "Patched case 6 title successfully."
            break
        }
    }
}

# 5. Patch case 10
$case10Idx = -1
for ($i = 0; $i -lt $lines.Length; $i++) {
    if ($lines[$i] -like "*case 10:*") { $case10Idx = $i; break }
}
if ($case10Idx -ne -1) {
    for ($j = $case10Idx; $j -lt ($case10Idx + 40); $j++) {
        if ($lines[$j] -like "*\ubcd1\ud574\ucong*") {
            $lines[$j] = '            "' + $str_pest_instruction + '", selectedLabels,'
            Write-Output "Patched case 10 instruction successfully."
        }
        if ($lines[$j] -like "*titleEl.textContent*") {
            $lines[$j] = '          if (titleEl) titleEl.textContent = "' + $str_step11 + '";'
            Write-Output "Patched case 10 title successfully."
        }
    }
}

# 6. Patch case 12
$case12Idx = -1
for ($i = 0; $i -lt $lines.Length; $i++) {
    if ($lines[$i] -like "*case 12:*") { $case12Idx = $i; break }
}
if ($case12Idx -ne -1) {
    for ($j = $case12Idx; $j -lt ($case12Idx + 40); $j++) {
        if ($lines[$j] -like "*rightText.textContent*") {
            $lines[$j] = '          if (rightText) rightText.textContent = "' + $str_jeonsong_save + '";'
            Write-Output "Patched case 12 rightText successfully."
        }
        if ($lines[$j] -like "*titleEl.textContent*") {
            $lines[$j] = '          if (titleEl) titleEl.textContent = "' + $str_step13 + '";'
            Write-Output "Patched case 12 title successfully."
        }
    }
}

# 7. Write back
[System.IO.File]::WriteAllLines($filePath, $lines, [System.Text.Encoding]::UTF8)
Write-Output "INLINE DYNAMIC PATCH COMPLETED SUCCESSFULLY!"
