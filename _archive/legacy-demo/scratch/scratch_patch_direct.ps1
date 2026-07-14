$filePath = Join-Path $PSScriptRoot "index.html"
$lines = [System.IO.File]::ReadAllLines($filePath, [System.Text.Encoding]::UTF8)

# 1. Define replacement text blocks safely using char codes to avoid encoding bugs
$str_step6 = [string](
    [char]0x0036 + [char]0xb2e8 + [char]0xacc4 + [char]0x003a + [char]0x0020 +
    [char]0xc791 + [char]0xc5c5 + [char]0x0020 + [char]0xc720 + [char]0xd615
) # "6단계: 작업 유형"

$str_step7 = [string](
    [char]0x0037 + [char]0xb2e8 + [char]0xacc4 + [char]0x003a + [char]0x0020 +
    [char]0xd22c + [char]0xc785 + [char]0x0020 + [char]0xc790 + [char]0xc7ac
) # "7단계: 투입 자재"

$str_pest_instruction = [string](
    [char]0xbcd1 + [char]0xd574 + [char]0xcda9 + [char]0x0020 +
    [char]0xac10 + [char]0xc9c0 + [char]0x0020 + [char]0xc0c1 + [char]0xd0dc + [char]0xb97c + [char]0x0020 +
    [char]0xc120 + [char]0xd0dd + [char]0xd558 + [char]0xc138 + [char]0xc694 + [char]0x0020 +
    [char]0x0028 + [char]0xb2e4 + [char]0xc911 + [char]0xc120 + [char]0xd0dd + [char]0x0029
) # "병해충 감지 상태를 선택하세요 (다중선택)"

$str_jeonsong_save = [string](
    [char]0xc804 + [char]0xc1a1 + [char]0x0020 + [char]0xbc0f + [char]0x0020 +
    [char]0xc800 + [char]0xc7a5
) # "전송 및 저장" (저: 0xc800, 장: 0xc7a5)

# 2. Assign exact line index overwrites (1-indexed line numbers)
# Line 876: if (titleEl) titleEl.textContent = "6단계: 작업 유형";
$lines[875] = '          if (titleEl) titleEl.textContent = "' + $str_step6 + '";'

# Line 890: if (titleEl) titleEl.textContent = "7단계: 투입 자재";
$lines[889] = '          if (titleEl) titleEl.textContent = "' + $str_step7 + '";'

# Line 947: "병해충 감지 상태를 선택하세요 (다중선택)", selectedLabels,
$lines[946] = '            "' + $str_pest_instruction + '", selectedLabels,'

# Line 1024: if (rightText) rightText.textContent = "전송 및 저장";
$lines[1023] = '          if (rightText) rightText.textContent = "' + $str_jeonsong_save + '";'

# Write the modified array back to the file
[System.IO.File]::WriteAllLines($filePath, $lines, [System.Text.Encoding]::UTF8)
Write-Output "DIRECT LINE PATCH COMPLETED SUCCESSFULLY WITH CORRECTED KOREAN CHAR CODES!"
