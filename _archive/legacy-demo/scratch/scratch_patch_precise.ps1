$filePath = Join-Path $PSScriptRoot "index.html"
$lines = [System.IO.File]::ReadAllLines($filePath, [System.Text.Encoding]::UTF8)

# Define precise replacements with correct original line numbers
$replacements = @{
    331 = "      <!-- 2. CHARTS GRID -->"
    333 = "        <!-- Labor Chart (2 cols on large screen) -->"
    876 = '          if (titleEl) titleEl.textContent = "6단계: 작업 유형";'
    877 = '          if (leftText) leftText.textContent = "이전 작업";'
    890 = '          if (titleEl) titleEl.textContent = "7단계: 투입 자재";'
    891 = '          if (leftText) leftText.textContent = "이전 자재";'
    943 = '          }).join(", ") || "감지 없음";'
    947 = '            "병해충 감지 상태를 선택하세요 (다중선택)", selectedLabels,'
    948 = '            "클릭 시 태그가 추가/제거됩니다", true, wPestTags'
    951 = '          if (titleEl) titleEl.textContent = "11단계: 병해충 감지";'
    952 = '          if (leftText) leftText.textContent = "이전 병해충";'
    953 = '          if (centerText) centerText.textContent = "태그 확정/반전";'
    954 = '          if (rightText) rightText.textContent = "사진 등록으로";'
    960 = '          photoListHtml += ''<button type="button" onclick="document.getElementById(\''w-files\'').click();" class="py-3 bg-[#E8F3FF] hover:bg-[#D4E8FF] text-[#3182F6] rounded-xl text-[11px] font-black border-none transition active:scale-95 flex items-center justify-center space-x-1"><i data-lucide="camera" class="w-3.5 h-3.5"></i><span>사진 추가하기</span></button>'';'
    969 = '            photoListHtml += ''<span class="text-[10px] text-slate-400 font-bold">등록된 사진 없음</span>'';'
    979 = '              ''<p class="text-[11px] text-[#8B95A1] font-bold">현장 사진을 등록해 주세요</p>'' +'
    980 = '              ''<h2 class="text-2xl font-black text-[#191F28] tracking-tight leading-snug">사진 '' + wImages.length + ''장</h2>'' +'
    981 = '              ''<p class="text-[10px] text-[#3182F6] font-bold">사진 선택 후 다음으로 이동하세요</p>'' +'
    988 = '          if (titleEl) titleEl.textContent = "12단계: 현장 사진";'
    989 = '          if (leftText) leftText.textContent = "이전 병해충";'
    990 = '          if (centerText) centerText.textContent = "사진 선택 (PC/ALBUM)";'
    991 = '          if (rightText) rightText.textContent = "음성 기록으로";'
    997 = '          voiceLeftHtml += ''<button type="button" onclick="triggerSTT()" class="py-3 bg-[#FFF9E6] hover:bg-[#FFF3CD] text-[#D97706] rounded-xl text-[11px] font-black border-none transition active:scale-95 flex items-center justify-center space-x-1"><i data-lucide="mic" class="w-3.5 h-3.5"></i><span>'' + (isRecording ? "녹음 중..." : "목소리 기록") + ''</span></button>'';'
    1000 = '            voiceLeftHtml += ''<div class="bg-[#E8F3FF] rounded-[12px] p-2 flex items-center justify-center space-x-1.5 min-h-[40px]"><div class="w-1.5 h-5 bg-[#3182F6] rounded-full wave-bar"></div><div class="w-1.5 h-5 bg-[#3182F6] rounded-full wave-bar"></div><div class="w-1.5 h-5 bg-[#3182F6] rounded-full wave-bar"></div><span class="text-[9px] text-[#3182F6] font-bold">듣고 있어요...</span></div>'';'
    1002 = '            voiceLeftHtml += ''<div class="text-[9px] border border-slate-100 p-2 rounded-xl text-slate-500 font-semibold bg-slate-50/50 max-h-[80px] overflow-y-auto leading-relaxed text-left line-clamp-3" title="'' + (wTaskDetail || "모의 음성 데이터 없음") + ''">'' + (wTaskDetail || "목소리로 남긴 일지가 여기에 표시됩니다.") + ''</div>'';'
    1012 = '              ''<p class="text-[11px] text-[#8B95A1] font-bold">오늘 작업에 대해 들려주세요</p>'' +'
    1013 = '              ''<h2 class="text-2xl font-black text-[#191F28] tracking-tight leading-snug">'' + (isRecording ? "듣는 중" : "녹음 대기") + ''</h2>'' +'
    1014 = '              ''<p class="text-[10px] text-[#3182F6] font-bold">마이크 버튼 누르고 말하세요</p>'' +'
    1021 = '          if (titleEl) titleEl.textContent = "13단계: 목소리 일지";'
    1022 = '          if (leftText) leftText.textContent = "이전 사진";'
    1023 = '          if (centerText) centerText.textContent = "음성 녹음 시작";'
    1024 = '          if (rightText) rightText.textContent = "전송 및 저장";'
}

$keys = $replacements.Keys | Sort-Object

foreach ($idx in $keys) {
    $arrIdx = $idx - 1
    if ($arrIdx -ge 0 -and $arrIdx -lt $lines.Length) {
        $lines[$arrIdx] = $replacements[$idx]
        Write-Output "Patched line $idx successfully."
    }
}

$newText = [string]::Join("`r`n", $lines)
[System.IO.File]::WriteAllText($filePath, $newText, [System.Text.Encoding]::UTF8)
Write-Output "PRECISE PATCH COMPLETED SUCCESSFULLY ON CORRECT LINE NUMBERS!"
