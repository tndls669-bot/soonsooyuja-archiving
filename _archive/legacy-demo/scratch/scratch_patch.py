import os

target_path = r"c:\Users\User\Desktop\채수인\아카이빙 시스템\index.html"

# Read original file
with open(target_path, "r", encoding="utf-8") as f:
    content = f.read()

# 1. Update updateWizardUI function
old_wizard_js = """    function updateWizardUI() {
      const titleEl = document.getElementById('wizard-step-title');
      const fractionEl = document.getElementById('wizard-step-fraction');
      const barEl = document.getElementById('wizard-progress-bar');
      const instructionEl = document.getElementById('wizard-instruction');
      const displayEl = document.getElementById('wizard-value-display');
      const subDisplayEl = document.getElementById('wizard-sub-display');
      const iconEl = document.getElementById('wizard-icon-container');
      const extraEl = document.getElementById('wizard-extra-container');
      
      const leftBtn = document.getElementById('btn-wizard-left');
      const leftText = document.getElementById('btn-wizard-left-text');
      const centerBtn = document.getElementById('btn-wizard-center');
      const centerText = document.getElementById('btn-wizard-center-text');
      const rightBtn = document.getElementById('btn-wizard-right');
      const rightText = document.getElementById('btn-wizard-right-text');

      // ----------------------------------------------------
      // Left Steps List Generation
      // ----------------------------------------------------
      const stepsListEl = document.getElementById('wizard-steps-list-container');
      const stepNames = [
        "1. 작업 일자", "2. 사업 부문", "3. 작물 품목", "4. 작물 품종",
        "5. 생육 단계", "6. 작업 유형", "7. 투입 자재", "8. 자재 투입량",
        "9. 투입 인원", "10. 오늘 날씨", "11. 병해충 감지", "12. 현장 사진", "13. 목소리 일지"
      ];
      if (wBusinessType === 'NURSERY') {
        stepNames[4] = "5. 묘목 연차";
      }

      stepsListEl.innerHTML = '';
      stepNames.forEach((name, idx) => {
        const isActive = currentStep === idx;
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.onclick = () => jumpToStep(idx);
        
        let statusStyle = "text-slate-400 hover:text-white border-transparent";
        if (isActive) {
          statusStyle = "bg-amber-500/10 text-brand-yellow font-bold border-brand-yellow/30 shadow-inner";
        }
        
        btn.className = `w-full text-left py-2 px-2 rounded-xl border text-[9px] transition-all flex items-center justify-between focus:outline-none ${statusStyle}`;
        
        let checkIcon = '';
        if (idx < currentStep) {
          checkIcon = `<i data-lucide="check" class="w-2.5 h-2.5 text-emerald-400 stroke-[3]"></i>`;
        }
        
        btn.innerHTML = `<span class="truncate pr-1">${name}</span>${checkIcon}`;
        stepsListEl.appendChild(btn);
      });
      
      // Auto Scroll active step
      const activeBtn = stepsListEl.children[currentStep];
      if (activeBtn) {
        stepsListEl.scrollTo({
          top: activeBtn.offsetTop - stepsListEl.offsetTop - 50,
          behavior: 'smooth'
        });
      }

      // ----------------------------------------------------
      // Horizontal Scroll Options view (Upper Carousel)
      // ----------------------------------------------------
      const horizontalContainer = document.getElementById('wizard-horizontal-items-container');
      const scrollInstructionEl = document.getElementById('wizard-scroll-instruction');
      horizontalContainer.innerHTML = '';
      
      let options = [];
      let currentVal = '';
      let onSelectOption = null;

      switch (currentStep) {
        case 0: // Date list centering on wDate
          const centerDate = new Date(wDate);
          for (let i = -3; i <= 3; i++) {
            const d = new Date(centerDate);
            d.setDate(d.getDate() + i);
            const dStr = d.toISOString().split('T')[0];
            options.push({ id: dStr, name: dStr === new Date().toISOString().split('T')[0] ? '오늘' : dStr.substring(5) });
          }
          currentVal = wDate;
          onSelectOption = (val) => { wDate = val; };
          break;
        case 1: // Business Type
          options = BUSINESS_OPTIONS.map(o => ({ id: o.id, name: o.name }));
          currentVal = wBusinessType;
          onSelectOption = (val) => { 
            wBusinessType = val;
            wCropName = '유자';
            updateVarietiesOptions();
            wStage = wBusinessType === 'NURSERY' ? NURSERY_STAGE_OPTIONS[0] : GROWTH_STAGE_OPTIONS[2];
          };
          break;
        case 2: // Crop Name
          options = CROP_OPTIONS.map(c => ({ id: c, name: c }));
          currentVal = wCropName;
          onSelectOption = (val) => {
            wCropName = val;
            updateVarietiesOptions();
          };
          break;
        case 3: // Crop Variety
          options = (MOCK_CROPS_VARIETY[wCropName] || []).map(v => ({ id: v, name: v }));
          currentVal = wCropVariety;
          onSelectOption = (val) => { wCropVariety = val; };
          break;
        case 4: // Stage
          const stageList = wBusinessType === 'NURSERY' ? NURSERY_STAGE_OPTIONS : GROWTH_STAGE_OPTIONS;
          options = stageList.map(s => ({ id: s, name: s }));
          currentVal = wStage;
          onSelectOption = (val) => { wStage = val; };
          break;
        case 5: // Task Category
          options = TASK_CATEGORIES.map(t => ({ id: t.id, name: t.name }));
          currentVal = wTaskCategory;
          onSelectOption = (val) => { wTaskCategory = val; };
          break;
        case 6: // Materials
          options = MATERIALS_OPTIONS.map(m => ({ id: m === '자재 없음' ? '' : m, name: m }));
          currentVal = wMaterials;
          onSelectOption = (val) => {
            wMaterials = val;
            wAmount = wMaterials ? AMOUNT_OPTIONS[2] : '자재 없음';
          };
          break;
        case 7: // Amount
          options = AMOUNT_OPTIONS.map(a => ({ id: a, name: a }));
          currentVal = wAmount;
          onSelectOption = (val) => { wAmount = val; };
          break;
        case 8: // Labor
          options = Array.from({ length: 8 }, (_, i) => ({ id: i + 1, name: `${i + 1}명` }));
          currentVal = wLabor;
          onSelectOption = (val) => { wLabor = parseInt(val); };
          break;
        case 9: // Weather
          options = WEATHER_OPTIONS.map(w => ({ id: w, name: w }));
          currentVal = wWeather;
          onSelectOption = (val) => { wWeather = val; };
          break;
        case 10: // Pest
          options = PEST_DISEASE_TAGS.map(p => ({ id: p.id, name: p.name, isMulti: true }));
          break;
      }

      if (currentStep >= 11) {
        horizontalContainer.parentElement.classList.add('hidden');
      } else {
        horizontalContainer.parentElement.classList.remove('hidden');
        scrollInstructionEl.textContent = currentStep === 10 
          ? "병해충 감지 상태를 지정하세요 (다중선택)"
          : "세부 옵션을 선택하세요 (슬라이드 가능)";

        options.forEach(opt => {
          const isSelected = opt.isMulti 
            ? wPestTags.includes(opt.id)
            : opt.id === currentVal;

          const pill = document.createElement('button');
          pill.type = 'button';
          pill.onclick = () => {
            if (opt.isMulti) {
              const index = wPestTags.indexOf(opt.id);
              if (index > -1) {
                wPestTags.splice(index, 1);
              } else {
                wPestTags.push(opt.id);
              }
            } else {
              onSelectOption(opt.id);
            }
            updateWizardUI();
          };

          let activeStyle = "bg-slate-950/60 text-slate-400 border-slate-805 hover:text-slate-200";
          if (isSelected) {
            activeStyle = opt.isMulti
              ? "bg-rose-500/10 text-rose-400 border-rose-500/40 font-bold"
              : "bg-brand-yellow/10 text-brand-yellow border-brand-yellow/40 font-bold";
          }

          pill.className = `px-3.5 py-1.5 rounded-full border text-[10px] transition-all focus:outline-none ${activeStyle}`;
          pill.textContent = opt.name;
          horizontalContainer.appendChild(pill);
        });

        // Focus selected option scroll
        const activePillIndex = currentStep === 10
          ? currentPestNavIndex
          : options.findIndex(o => o.id === currentVal);
        
        if (activePillIndex > -1) {
          const activePill = horizontalContainer.children[activePillIndex];
          if (activePill) {
            horizontalContainer.scrollTo({
              left: activePill.offsetLeft - horizontalContainer.offsetLeft - 30,
              behavior: 'smooth'
            });
          }
        }
      }

      // Set progress bar width
      const progressPercent = ((currentStep + 1) / TOTAL_STEPS) * 100;
      barEl.style.width = `${progressPercent}%`;
      fractionEl.textContent = `${currentStep + 1} / ${TOTAL_STEPS}`;

      // Reset extra container
      extraEl.innerHTML = '';
      extraEl.classList.add('hidden');

      switch (currentStep) {
        case 0: // Date Select
          titleEl.textContent = "1단계: 작업 일자";
          iconEl.innerHTML = `<i data-lucide="calendar" class="w-10 h-10"></i>`;
          instructionEl.textContent = "오늘의 작업 날짜가 맞나요?";
          displayEl.textContent = wDate;
          subDisplayEl.textContent = "좌우 버튼으로 날짜를 변경하세요";
          
          leftText.textContent = "하루 전";
          centerText.textContent = "날짜 선택 완료";
          rightText.textContent = "하루 뒤";
          break;

        case 1: // Business Type
          titleEl.textContent = "2단계: 사업 부문";
          const currentBType = BUSINESS_OPTIONS.find(o => o.id === wBusinessType);
          iconEl.innerHTML = `<i data-lucide="${currentBType.icon}" class="w-10 h-10"></i>`;
          instructionEl.textContent = "어느 사업 일지인가요?";
          displayEl.textContent = currentBType.name;
          subDisplayEl.textContent = "";
          
          leftText.textContent = "묘목 부문";
          centerText.textContent = "부문 확정";
          rightText.textContent = "유기농 유자";
          break;

        case 2: // Crop Name
          titleEl.textContent = "3단계: 작물 품목";
          iconEl.innerHTML = `<i data-lucide="leaf" class="w-10 h-10"></i>`;
          instructionEl.textContent = "대상 품목을 선택하십시오";
          displayEl.textContent = wCropName;
          subDisplayEl.textContent = "";

          leftText.textContent = "이전 품목";
          centerText.textContent = "품목 선택 완료";
          rightText.textContent = "다음 품목";
          break;

        case 3: // Crop Variety
          titleEl.textContent = "4단계: 작물 품종";
          iconEl.innerHTML = `<i data-lucide="citrus" class="w-10 h-10"></i>`;
          instructionEl.textContent = `[${wCropName}]의 세부 품종을 골라주세요`;
          displayEl.textContent = wCropVariety;
          subDisplayEl.textContent = "";

          leftText.textContent = "이전 품종";
          centerText.textContent = "품종 선택 완료";
          rightText.textContent = "다음 품종";
          break;

        case 4: // Growth Stage / Nursery Stage
          if (wBusinessType === 'NURSERY') {
            titleEl.textContent = "5단계: 묘목 연차";
            iconEl.innerHTML = `<i data-lucide="sprout" class="w-10 h-10"></i>`;
            instructionEl.textContent = "몇 년차 묘목장인가요?";
            displayEl.textContent = wStage;
          } else {
            titleEl.textContent = "5단계: 생육 단계";
            iconEl.innerHTML = `<i data-lucide="activity" class="w-10 h-10"></i>`;
            instructionEl.textContent = "현재 유자나무의 생육 상태는?";
            displayEl.textContent = wStage;
          }
          subDisplayEl.textContent = "";

          leftText.textContent = "이전 단계";
          centerText.textContent = "단계 선택 완료";
          rightText.textContent = "다음 단계";
          break;

        case 5: // Task Category
          titleEl.textContent = "6단계: 작업 카테고리";
          const taskInfo = TASK_CATEGORIES.find(t => t.id === wTaskCategory);
          iconEl.innerHTML = `<i data-lucide="${taskInfo.icon}" class="w-10 h-10"></i>`;
          instructionEl.textContent = "오늘 하신 농작업은?";
          displayEl.textContent = taskInfo.name;
          subDisplayEl.textContent = `코드: ${taskInfo.id}`;

          leftText.textContent = "이전 작업";
          centerText.textContent = "작업 선택 완료";
          rightText.textContent = "다음 작업";
          break;

        case 6: // Materials Used
          titleEl.textContent = "7단계: 친환경 투입 자재";
          iconEl.innerHTML = `<i data-lucide="package" class="w-10 h-10"></i>`;
          instructionEl.textContent = "사용한 자재를 골라주세요";
          displayEl.textContent = wMaterials ? wMaterials : "자재 투입 없음";
          subDisplayEl.textContent = "";

          leftText.textContent = "이전 자재";
          centerText.textContent = "자재 선택 완료";
          rightText.textContent = "다음 자재";
          break;

        case 7: // Input Amount
          titleEl.textContent = "8단계: 자재 투입량";
          iconEl.innerHTML = `<i data-lucide="scaling" class="w-10 h-10"></i>`;
          instructionEl.textContent = `[${wMaterials}]의 투입량은 얼마입니까?`;
          displayEl.textContent = wAmount;
          subDisplayEl.textContent = "";

          leftText.textContent = "양 줄이기";
          centerText.textContent = "투입량 확정";
          rightText.textContent = "양 늘리기";
          break;

        case 8: // Labor Count
          titleEl.textContent = "9단계: 투입 노동력";
          iconEl.innerHTML = `<i data-lucide="users" class="w-10 h-10"></i>`;
          instructionEl.textContent = "몇 명이서 함께 작업하셨습니까?";
          displayEl.textContent = `${wLabor} 명`;
          subDisplayEl.textContent = "";

          leftText.textContent = "1명 빼기";
          centerText.textContent = "인원 선택 완료";
          rightText.textContent = "1명 더하기";
          break;

        case 9: // Weather
          titleEl.textContent = "10단계: 오늘 날씨";
          iconEl.innerHTML = `<i data-lucide="cloud-sun" class="w-10 h-10"></i>`;
          instructionEl.textContent = "오늘 하늘의 날씨는 어떤가요?";
          displayEl.textContent = wWeather;
          subDisplayEl.textContent = "";

          leftText.textContent = "다른 날씨";
          centerText.textContent = "날씨 완료";
          rightText.textContent = "다른 날씨";
          break;

        case 10: // Pest & Disease Tags (Interactive multiple selector step)
          titleEl.textContent = "11단계: 병해충 감지";
          const currentPest = PEST_DISEASE_TAGS[currentPestNavIndex];
          const isDetected = wPestTags.includes(currentPest.id);
          iconEl.innerHTML = `<i data-lucide="bug" class="w-10 h-10 text-rose-400"></i>`;
          instructionEl.textContent = `[${currentPestNavIndex + 1} / 6] 감지 여부를 알려주세요`;
          displayEl.textContent = `${currentPest.name} (${currentPest.id})`;
          
          subDisplayEl.innerHTML = isDetected 
            ? `<span class="px-3 py-1 bg-rose-500/10 text-rose-400 rounded-full font-bold border border-rose-500/20">🚨 발견됨</span>`
            : `<span class="px-3 py-1 bg-slate-800 text-slate-400 rounded-full">정상 (발견 안 됨)</span>`;

          leftText.textContent = "다른 병해충";
          centerText.textContent = isDetected ? "발견 취소 🔄" : "발견 등록 🔄";
          rightText.textContent = "다음 (완료) ▶";
          break;

        case 11: // Image Upload
          titleEl.textContent = "12단계: 현장 사진 첨부";
          iconEl.innerHTML = `<i data-lucide="camera" class="w-10 h-10"></i>`;
          instructionEl.textContent = "스마트폰 카메라로 사진을 찍어보세요";
          displayEl.textContent = `추가된 사진: ${wImages.length}장`;
          subDisplayEl.textContent = "가운데 버튼을 누르면 사진이 추가됩니다";

          // Render uploaded images in extra container
          extraEl.classList.remove('hidden');
          if (wImages.length > 0) {
            let imgGridHtml = `<div class="grid grid-cols-4 gap-1.5 mt-2">`;
            wImages.forEach((img, idx) => {
              imgGridHtml += `
                <div class="relative aspect-square rounded-xl overflow-hidden border border-slate-700">
                  <img src="${img}" class="w-full h-full object-cover">
                  <button type="button" onclick="removeWizardImage(${idx})" class="absolute top-0.5 right-0.5 w-4 h-4 bg-slate-950/80 rounded-full flex items-center justify-center text-rose-400 border border-slate-800">
                    <i data-lucide="x" class="w-2.5 h-2.5"></i>
                  </button>
                </div>`;
            });
            imgGridHtml += `</div>`;
            extraEl.innerHTML = imgGridHtml;
          }

          leftText.textContent = "이전 단계";
          centerText.textContent = "📷 사진 촬영/추가";
          rightText.textContent = "다음 단계 ▶";
          break;

        case 12: // STT Voice & Final Submit
          titleEl.textContent = "최종 단계: 목소리 영농일지 기록";
          iconEl.innerHTML = `<i data-lucide="mic" class="w-10 h-10"></i>`;
          instructionEl.textContent = "마이크를 누르거나 음성 기록을 요청하세요";
          displayEl.textContent = wTaskDetail ? "일지 요약 완료" : "음성 녹음 대기";
          
          subDisplayEl.innerHTML = `<span class="text-[10px] text-slate-500 max-w-xs block line-clamp-2 px-4">${wTaskDetail ? wTaskDetail : "눌러서 오늘 한 일 요약을 말씀해 보세요"}</span>`;

          // Add a custom waveform simulator overlay if recording
          extraEl.classList.remove('hidden');
          extraEl.innerHTML = `
            <div id="stt-wave-overlay-wizard" class="bg-slate-950/80 border border-amber-500/30 rounded-2xl p-3 flex items-center justify-center space-x-1.5 hidden mt-2">
              <div class="w-1 h-5 bg-brand-yellow rounded-full wave-bar"></div>
              <div class="w-1 h-5 bg-brand-yellow rounded-full wave-bar"></div>
              <div class="w-1 h-5 bg-brand-yellow rounded-full wave-bar"></div>
              <div class="w-1 h-5 bg-brand-yellow rounded-full wave-bar"></div>
              <span class="text-[11px] text-brand-yellow font-bold ml-1">음성을 인식하는 중...</span>
            </div>`;

          leftText.textContent = "이전 단계";
          centerText.textContent = "🎙️ 말씀하기 (STT)";
          rightText.textContent = "💾 일지 최종 전송";
          
          // Style Center and Right uniquely to make it stand out
          centerBtn.className = "py-3.5 bg-amber-500/20 border border-amber-500/30 text-brand-yellow rounded-2xl text-[11px] font-bold hover:bg-amber-500/30 transition active:scale-95 flex flex-col items-center justify-center";
          rightBtn.className = "py-3.5 bg-gradient-to-tr from-emerald-500 to-teal-600 text-white rounded-2xl text-[11px] font-black hover:opacity-90 transition active:scale-95 flex flex-col items-center justify-center shadow-lg shadow-emerald-500/10";
          break;
      }

      // Re-apply standard layout styles for buttons on steps other than final submit
      if (currentStep !== 12) {
        centerBtn.className = "py-3.5 bg-gradient-to-tr from-brand-yellow to-amber-500 text-slate-950 rounded-2xl text-[11px] font-black hover:opacity-90 transition active:scale-95 flex flex-col items-center justify-center shadow-lg shadow-amber-500/10";
        rightBtn.className = "py-3.5 bg-slate-950 border border-slate-800 text-slate-300 rounded-2xl text-[11px] font-bold hover:bg-slate-850 transition active:scale-95 flex flex-col items-center justify-center";
      }

      lucide.createIcons();
    }"""

new_wizard_js = """    function updateWizardUI() {
      const titleEl = document.getElementById('wizard-step-title');
      const fractionEl = document.getElementById('wizard-step-fraction');
      const barEl = document.getElementById('wizard-progress-bar');
      const instructionEl = document.getElementById('wizard-instruction');
      const displayEl = document.getElementById('wizard-value-display');
      const subDisplayEl = document.getElementById('wizard-sub-display');
      const iconEl = document.getElementById('wizard-icon-container');
      const extraEl = document.getElementById('wizard-extra-container');
      
      const leftBtn = document.getElementById('btn-wizard-left');
      const leftText = document.getElementById('btn-wizard-left-text');
      const centerBtn = document.getElementById('btn-wizard-center');
      const centerText = document.getElementById('btn-wizard-center-text');
      const rightBtn = document.getElementById('btn-wizard-right');
      const rightText = document.getElementById('btn-wizard-right-text');

      // ----------------------------------------------------
      // Left Steps List Generation
      // ----------------------------------------------------
      const stepsListEl = document.getElementById('wizard-steps-list-container');
      const stepNames = [
        "1. 작업 일자", "2. 사업 부문", "3. 작물 품목", "4. 작물 품종",
        "5. 생육 단계", "6. 작업 유형", "7. 투입 자재", "8. 자재 투입량",
        "9. 투입 인원", "10. 오늘 날씨", "11. 병해충 감지", "12. 현장 사진", "13. 목소리 일지"
      ];
      if (wBusinessType === 'NURSERY') {
        stepNames[4] = "5. 묘목 연차";
      }

      stepsListEl.innerHTML = '';
      stepNames.forEach((name, idx) => {
        const isActive = currentStep === idx;
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.onclick = () => jumpToStep(idx);
        
        let statusStyle = "text-[#4E5968] hover:text-[#191F28] hover:bg-[#F2F4F6] border-transparent";
        if (isActive) {
          statusStyle = "bg-[#E8F3FF] text-[#3182F6] font-bold border-[#3182F6]/10 shadow-sm";
        }
        
        btn.className = `w-full text-left py-2.5 px-3 rounded-xl border text-[10px] transition-all flex items-center justify-between focus:outline-none ${statusStyle}`;
        
        let checkIcon = '';
        if (idx < currentStep) {
          checkIcon = `<i data-lucide="check" class="w-3.5 h-3.5 text-[#3182F6] stroke-[3]"></i>`;
        }
        
        btn.innerHTML = `<span class="truncate pr-1">${name}</span>${checkIcon}`;
        stepsListEl.appendChild(btn);
      });
      
      // Auto Scroll active step
      const activeBtn = stepsListEl.children[currentStep];
      if (activeBtn) {
        stepsListEl.scrollTo({
          top: activeBtn.offsetTop - stepsListEl.offsetTop - 50,
          behavior: 'smooth'
        });
      }

      // ----------------------------------------------------
      // Horizontal Scroll Options view (Upper Carousel)
      // ----------------------------------------------------
      const horizontalContainer = document.getElementById('wizard-horizontal-items-container');
      const scrollInstructionEl = document.getElementById('wizard-scroll-instruction');
      horizontalContainer.innerHTML = '';
      
      let options = [];
      let currentVal = '';
      let onSelectOption = null;

      switch (currentStep) {
        case 0: // Date list centering on wDate
          const centerDate = new Date(wDate);
          for (let i = -3; i <= 3; i++) {
            const d = new Date(centerDate);
            d.setDate(d.getDate() + i);
            const dStr = d.toISOString().split('T')[0];
            options.push({ id: dStr, name: dStr === new Date().toISOString().split('T')[0] ? '오늘' : dStr.substring(5) });
          }
          currentVal = wDate;
          onSelectOption = (val) => { wDate = val; };
          break;
        case 1: // Business Type
          options = BUSINESS_OPTIONS.map(o => ({ id: o.id, name: o.name }));
          currentVal = wBusinessType;
          onSelectOption = (val) => { 
            wBusinessType = val;
            wCropName = '유자';
            updateVarietiesOptions();
            wStage = wBusinessType === 'NURSERY' ? NURSERY_STAGE_OPTIONS[0] : GROWTH_STAGE_OPTIONS[2];
          };
          break;
        case 2: // Crop Name
          options = CROP_OPTIONS.map(c => ({ id: c, name: c }));
          currentVal = wCropName;
          onSelectOption = (val) => {
            wCropName = val;
            updateVarietiesOptions();
          };
          break;
        case 3: // Crop Variety
          options = (MOCK_CROPS_VARIETY[wCropName] || []).map(v => ({ id: v, name: v }));
          currentVal = wCropVariety;
          onSelectOption = (val) => { wCropVariety = val; };
          break;
        case 4: // Stage
          const stageList = wBusinessType === 'NURSERY' ? NURSERY_STAGE_OPTIONS : GROWTH_STAGE_OPTIONS;
          options = stageList.map(s => ({ id: s, name: s }));
          currentVal = wStage;
          onSelectOption = (val) => { wStage = val; };
          break;
        case 5: // Task Category
          options = TASK_CATEGORIES.map(t => ({ id: t.id, name: t.name }));
          currentVal = wTaskCategory;
          onSelectOption = (val) => { wTaskCategory = val; };
          break;
        case 6: // Materials
          options = MATERIALS_OPTIONS.map(m => ({ id: m === '자재 없음' ? '' : m, name: m }));
          currentVal = wMaterials;
          onSelectOption = (val) => {
            wMaterials = val;
            wAmount = wMaterials ? AMOUNT_OPTIONS[2] : '자재 없음';
          };
          break;
        case 7: // Amount
          options = AMOUNT_OPTIONS.map(a => ({ id: a, name: a }));
          currentVal = wAmount;
          onSelectOption = (val) => { wAmount = val; };
          break;
        case 8: // Labor
          options = Array.from({ length: 8 }, (_, i) => ({ id: i + 1, name: `${i + 1}명` }));
          currentVal = wLabor;
          onSelectOption = (val) => { wLabor = parseInt(val); };
          break;
        case 9: // Weather
          options = WEATHER_OPTIONS.map(w => ({ id: w, name: w }));
          currentVal = wWeather;
          onSelectOption = (val) => { wWeather = val; };
          break;
        case 10: // Pest
          options = PEST_DISEASE_TAGS.map(p => ({ id: p.id, name: p.name, isMulti: true }));
          break;
      }

      if (currentStep >= 11) {
        horizontalContainer.parentElement.classList.add('hidden');
      } else {
        horizontalContainer.parentElement.classList.remove('hidden');
        scrollInstructionEl.textContent = currentStep === 10 
          ? "병해충 감지 상태를 지정하세요 (다중선택)"
          : "세부 옵션을 슬라이드하여 선택하세요";

        options.forEach(opt => {
          const isSelected = opt.isMulti 
            ? wPestTags.includes(opt.id)
            : opt.id === currentVal;

          const pill = document.createElement('button');
          pill.type = 'button';
          pill.onclick = () => {
            if (opt.isMulti) {
              const index = wPestTags.indexOf(opt.id);
              if (index > -1) {
                wPestTags.splice(index, 1);
              } else {
                wPestTags.push(opt.id);
              }
            } else {
              onSelectOption(opt.id);
            }
            updateWizardUI();
          };

          let activeStyle = "bg-[#F2F4F6] text-[#4E5968] border-none hover:bg-[#E5E8EB] hover:text-[#191F28]";
          if (isSelected) {
            activeStyle = opt.isMulti
              ? "bg-rose-55 text-rose-500 font-extrabold border border-rose-200"
              : "bg-[#3182F6] text-white font-extrabold border-none shadow-[0_4px_12px_rgba(49,130,246,0.15)]";
          }

          pill.className = `px-4.5 py-2.5 rounded-[14px] text-xs transition-all focus:outline-none ${activeStyle}`;
          pill.textContent = opt.name;
          horizontalContainer.appendChild(pill);
        });

        // Focus selected option scroll
        const activePillIndex = currentStep === 10
          ? currentPestNavIndex
          : options.findIndex(o => o.id === currentVal);
        
        if (activePillIndex > -1) {
          const activePill = horizontalContainer.children[activePillIndex];
          if (activePill) {
            horizontalContainer.scrollTo({
              left: activePill.offsetLeft - horizontalContainer.offsetLeft - 30,
              behavior: 'smooth'
            });
          }
        }
      }

      // Set progress bar width
      const progressPercent = ((currentStep + 1) / TOTAL_STEPS) * 100;
      barEl.style.width = `${progressPercent}%`;
      fractionEl.textContent = `${currentStep + 1} / ${TOTAL_STEPS}`;

      // Reset extra container
      extraEl.innerHTML = '';
      extraEl.classList.add('hidden');

      switch (currentStep) {
        case 0: // Date Select
          titleEl.textContent = "1단계: 작업 일자";
          iconEl.innerHTML = `<i data-lucide="calendar" class="w-10 h-10"></i>`;
          instructionEl.textContent = "오늘의 작업 날짜가 맞나요?";
          displayEl.textContent = wDate;
          subDisplayEl.textContent = "좌우 버튼으로 날짜를 변경하세요";
          
          leftText.textContent = "하루 전";
          centerText.textContent = "날짜 선택 완료";
          rightText.textContent = "하루 뒤";
          break;

        case 1: // Business Type
          titleEl.textContent = "2단계: 사업 부문";
          const currentBType = BUSINESS_OPTIONS.find(o => o.id === wBusinessType);
          iconEl.innerHTML = `<i data-lucide="${currentBType.icon}" class="w-10 h-10"></i>`;
          instructionEl.textContent = "어느 사업 일지인가요?";
          displayEl.textContent = currentBType.name;
          subDisplayEl.textContent = "";
          
          leftText.textContent = "묘목 부문";
          centerText.textContent = "부문 확정";
          rightText.textContent = "유기농 유자";
          break;

        case 2: // Crop Name
          titleEl.textContent = "3단계: 작물 품목";
          iconEl.innerHTML = `<i data-lucide="leaf" class="w-10 h-10"></i>`;
          instructionEl.textContent = "대상 품목을 선택하십시오";
          displayEl.textContent = wCropName;
          subDisplayEl.textContent = "";

          leftText.textContent = "이전 품목";
          centerText.textContent = "품목 선택 완료";
          rightText.textContent = "다음 품목";
          break;

        case 3: // Crop Variety
          titleEl.textContent = "4단계: 작물 품종";
          iconEl.innerHTML = `<i data-lucide="citrus" class="w-10 h-10"></i>`;
          instructionEl.textContent = `[${wCropName}]의 세부 품종을 골라주세요`;
          displayEl.textContent = wCropVariety;
          subDisplayEl.textContent = "";

          leftText.textContent = "이전 품종";
          centerText.textContent = "품종 선택 완료";
          rightText.textContent = "다음 품종";
          break;

        case 4: // Growth Stage / Nursery Stage
          if (wBusinessType === 'NURSERY') {
            titleEl.textContent = "5단계: 묘목 연차";
            iconEl.innerHTML = `<i data-lucide="sprout" class="w-10 h-10"></i>`;
            instructionEl.textContent = "몇 년차 묘목장인가요?";
            displayEl.textContent = wStage;
          } else {
            titleEl.textContent = "5단계: 생육 단계";
            iconEl.innerHTML = `<i data-lucide="activity" class="w-10 h-10"></i>`;
            instructionEl.textContent = "현재 유자나무의 생육 상태는?";
            displayEl.textContent = wStage;
          }
          subDisplayEl.textContent = "";

          leftText.textContent = "이전 단계";
          centerText.textContent = "단계 선택 완료";
          rightText.textContent = "다음 단계";
          break;

        case 5: // Task Category
          titleEl.textContent = "6단계: 작업 카테고리";
          const taskInfo = TASK_CATEGORIES.find(t => t.id === wTaskCategory);
          iconEl.innerHTML = `<i data-lucide="${taskInfo.icon}" class="w-10 h-10"></i>`;
          instructionEl.textContent = "오늘 하신 농작업은?";
          displayEl.textContent = taskInfo.name;
          subDisplayEl.textContent = `코드: ${taskInfo.id}`;

          leftText.textContent = "이전 작업";
          centerText.textContent = "작업 선택 완료";
          rightText.textContent = "다음 작업";
          break;

        case 6: // Materials Used
          titleEl.textContent = "7단계: 친환경 투입 자재";
          iconEl.innerHTML = `<i data-lucide="package" class="w-10 h-10"></i>`;
          instructionEl.textContent = "사용한 자재를 골라주세요";
          displayEl.textContent = wMaterials ? wMaterials : "자재 투입 없음";
          subDisplayEl.textContent = "";

          leftText.textContent = "이전 자재";
          centerText.textContent = "자재 선택 완료";
          rightText.textContent = "다음 자재";
          break;

        case 7: // Input Amount
          titleEl.textContent = "8단계: 자재 투입량";
          iconEl.innerHTML = `<i data-lucide="scaling" class="w-10 h-10"></i>`;
          instructionEl.textContent = `[${wMaterials}]의 투입량은 얼마입니까?`;
          displayEl.textContent = wAmount;
          subDisplayEl.textContent = "";

          leftText.textContent = "양 줄이기";
          centerText.textContent = "투입량 확정";
          rightText.textContent = "양 늘리기";
          break;

        case 8: // Labor Count
          titleEl.textContent = "9단계: 투입 노동력";
          iconEl.innerHTML = `<i data-lucide="users" class="w-10 h-10"></i>`;
          instructionEl.textContent = "몇 명이서 함께 작업하셨습니까?";
          displayEl.textContent = `${wLabor} 명`;
          subDisplayEl.textContent = "";

          leftText.textContent = "1명 빼기";
          centerText.textContent = "인원 선택 완료";
          rightText.textContent = "1명 더하기";
          break;

        case 9: // Weather
          titleEl.textContent = "10단계: 오늘 날씨";
          iconEl.innerHTML = `<i data-lucide="cloud-sun" class="w-10 h-10"></i>`;
          instructionEl.textContent = "오늘 하늘의 날씨는 어떤가요?";
          displayEl.textContent = wWeather;
          subDisplayEl.textContent = "";

          leftText.textContent = "다른 날씨";
          centerText.textContent = "날씨 완료";
          rightText.textContent = "다른 날씨";
          break;

        case 10: // Pest & Disease Tags (Interactive multiple selector step)
          titleEl.textContent = "11단계: 병해충 감지";
          const currentPest = PEST_DISEASE_TAGS[currentPestNavIndex];
          const isDetected = wPestTags.includes(currentPest.id);
          iconEl.innerHTML = `<i data-lucide="bug" class="w-10 h-10 text-rose-500"></i>`;
          instructionEl.textContent = `[${currentPestNavIndex + 1} / 6] 감지 여부를 알려주세요`;
          displayEl.textContent = `${currentPest.name} (${currentPest.id})`;
          
          subDisplayEl.innerHTML = isDetected 
            ? `<span class="px-4 py-1.5 bg-rose-50 text-rose-500 rounded-full font-bold border border-rose-200">🚨 발견됨</span>`
            : `<span class="px-4 py-1.5 bg-[#F2F4F6] text-[#8B95A1] rounded-full font-semibold">정상 (발견 안 됨)</span>`;

          leftText.textContent = "다른 병해충";
          centerText.textContent = isDetected ? "발견 취소 🔄" : "발견 등록 🔄";
          rightText.textContent = "다음 (완료) ▶";
          break;

        case 11: // Image Upload
          titleEl.textContent = "12단계: 현장 사진 첨부";
          iconEl.innerHTML = `<i data-lucide="camera" class="w-10 h-10"></i>`;
          instructionEl.textContent = "스마트폰 카메라로 사진을 찍어보세요";
          displayEl.textContent = `추가된 사진: ${wImages.length}장`;
          subDisplayEl.textContent = "가운데 버튼을 누르면 사진이 추가됩니다";

          // Render uploaded images in extra container
          extraEl.classList.remove('hidden');
          if (wImages.length > 0) {
            let imgGridHtml = `<div class="grid grid-cols-4 gap-1.5 mt-2">`;
            wImages.forEach((img, idx) => {
              imgGridHtml += `
                <div class="relative aspect-square rounded-xl overflow-hidden border border-[#E5E8EB]">
                  <img src="${img}" class="w-full h-full object-cover">
                  <button type="button" onclick="removeWizardImage(${idx})" class="absolute top-1 right-1 w-5 h-5 bg-[#191F28]/80 rounded-full flex items-center justify-center text-white border-none">
                    <i data-lucide="x" class="w-3.5 h-3.5"></i>
                  </button>
                </div>`;
            });
            imgGridHtml += `</div>`;
            extraEl.innerHTML = imgGridHtml;
          }

          leftText.textContent = "이전 단계";
          centerText.textContent = "📷 사진 촬영/추가";
          rightText.textContent = "다음 단계 ▶";
          break;

        case 12: // STT Voice & Final Submit
          titleEl.textContent = "최종 단계: 목소리 영농일지 기록";
          iconEl.innerHTML = `<i data-lucide="mic" class="w-10 h-10"></i>`;
          instructionEl.textContent = "마이크를 누르거나 음성 기록을 요청하세요";
          displayEl.textContent = wTaskDetail ? "일지 요약 완료" : "음성 녹음 대기";
          
          subDisplayEl.innerHTML = `<span class="text-xs text-[#4E5968] max-w-xs block line-clamp-2 px-4 font-medium">${wTaskDetail ? wTaskDetail : "눌러서 오늘 한 일 요약을 말씀해 보세요"}</span>`;

          // Add a custom waveform simulator overlay if recording
          extraEl.classList.remove('hidden');
          extraEl.innerHTML = `
            <div id="stt-wave-overlay-wizard" class="bg-[#E8F3FF] border border-[#3182F6]/10 rounded-2xl p-4 flex items-center justify-center space-x-1.5 hidden mt-2">
              <div class="w-1.5 h-5 bg-[#3182F6] rounded-full wave-bar"></div>
              <div class="w-1.5 h-5 bg-[#3182F6] rounded-full wave-bar"></div>
              <div class="w-1.5 h-5 bg-[#3182F6] rounded-full wave-bar"></div>
              <div class="w-1.5 h-5 bg-[#3182F6] rounded-full wave-bar"></div>
              <span class="text-xs text-[#3182F6] font-bold ml-1.5">음성을 인식하는 중...</span>
            </div>`;

          leftText.textContent = "이전 단계";
          centerText.textContent = "🎙️ 말씀하기 (STT)";
          rightText.textContent = "💾 일지 최종 전송";
          
          // Style Center and Right uniquely to make it stand out
          centerBtn.className = "py-4 bg-[#E8F3FF] text-[#3182F6] rounded-[20px] text-xs font-extrabold hover:bg-[#D0E6FF] transition active:scale-95 flex flex-col items-center justify-center border-none";
          rightBtn.className = "py-4 bg-[#3182F6] text-white rounded-[20px] text-xs font-black hover:bg-[#1B64DA] transition active:scale-95 flex flex-col items-center justify-center shadow-[0_8px_16px_rgba(49,130,246,0.15)] border-none";
          break;
      }

      // Re-apply standard layout styles for buttons on steps other than final submit
      if (currentStep !== 12) {
        centerBtn.className = "py-4 bg-[#3182F6] text-white rounded-[20px] text-xs font-black hover:bg-[#1B64DA] transition active:scale-95 flex flex-col items-center justify-center shadow-[0_8px_16px_rgba(49,130,246,0.15)] border-none";
        rightBtn.className = "py-4 bg-[#F2F4F6] text-[#4E5968] rounded-[20px] text-xs font-extrabold hover:bg-[#E5E8EB] transition active:scale-95 flex flex-col items-center justify-center border-none";
      }

      lucide.createIcons();
    }"""

content = content.replace(old_wizard_js, new_wizard_js)

# 2. Update renderLogs in index.html to follow Toss Light theme (remove darkmode classes inside the template literal)
old_render_logs = """    function renderLogs() {
      const filter = document.getElementById('filter-business-type').value;
      const tbody = document.getElementById('log-table-body');
      const noData = document.getElementById('no-data-alert');
      tbody.innerHTML = '';

      const filteredLogs = farmingLogs.filter(log => {
        if (filter === 'ALL') return true;
        return log.business_type === filter;
      });

      if (filteredLogs.length === 0) {
        noData.classList.remove('hidden');
        return;
      }
      noData.classList.add('hidden');

      filteredLogs.forEach(log => {
        const tr = document.createElement('tr');
        tr.className = "hover:bg-slate-900/60 transition-colors border-b border-slate-800/40";
        
        const taskInfo = TASK_CATEGORIES.find(t => t.id === log.task_category) || { name: log.task_category };
        
        // Render Pest and Machine logs
        let tagsHtml = '';
        if (log.pest_disease_tags && log.pest_disease_tags.length > 0) {
          log.pest_disease_tags.forEach(tId => {
            const pObj = PEST_DISEASE_TAGS.find(p => p.id === tId);
            const name = pObj ? pObj.name : tId;
            tagsHtml += `<span class="inline-block px-2 py-0.5 bg-rose-500/10 text-rose-400 border border-rose-500/20 rounded text-[9px] mr-1">${name}</span>`;
          });
        }
        if (log.machinery_log && log.machinery_log.mower_hours) {
          tagsHtml += `<span class="inline-block px-2 py-0.5 bg-sky-500/10 text-sky-400 border border-sky-500/20 rounded text-[9px] mr-1">⚙️ 예초기 ${log.machinery_log.mower_hours}h</span>`;
        }
        if (!tagsHtml) tagsHtml = '<span class="text-slate-500">-</span>';

        // Images preview in table cell
        let imgHtml = '';
        if (log.images && log.images.length > 0) {
          log.images.forEach(img => {
            imgHtml += `<img src="${img}" class="w-8 h-8 object-cover rounded border border-slate-700 hover:scale-110 cursor-zoom-in transition" onclick="viewImageFullscreen('${img}')">`;
          });
        } else {
          imgHtml = '<span class="text-slate-500">-</span>';
        }

        const bTypeLabel = log.business_type === 'ORGANIC_YUJA' 
          ? `<span class="px-2 py-0.5 bg-amber-500/10 text-brand-yellow rounded-full font-semibold border border-brand-yellow/20">유자</span>`
          : `<span class="px-2 py-0.5 bg-emerald-500/10 text-emerald-400 rounded-full font-semibold border border-emerald-400/20">묘목</span>`;

        tr.innerHTML = `
          <td class="px-4 py-3 whitespace-nowrap font-medium text-white">${log.date}</td>
          <td class="px-4 py-3 whitespace-nowrap">${bTypeLabel}</td>
          <td class="px-4 py-3 whitespace-nowrap">
            <div class="font-semibold text-slate-100">${log.crop_name}</div>
            <div class="text-[10px] text-slate-400">${log.crop_variety || '-'}</div>
          </td>
          <td class="px-4 py-3">
            <div class="flex items-center space-x-1">
              <span class="px-2 py-0.5 bg-slate-800 text-white rounded font-medium border border-slate-700">${taskInfo.name}</span>
              <span class="text-[10px] text-slate-400">${log.growth_stage || ''} ${log.nursery_stage ? `(${log.nursery_stage})` : ''}</span>
            </div>
            <div class="text-[10px] text-slate-400 mt-1 line-clamp-1 max-w-[200px]" title="${log.task_detail || ''}">${log.task_detail || '-'}</div>
          </td>
          <td class="px-4 py-3 whitespace-nowrap">
            <div class="font-medium text-slate-200">${log.materials_used || '-'}</div>
            <div class="text-[10px] text-brand-yellow">${log.input_amount || '-'}</div>
          </td>
          <td class="px-4 py-3 whitespace-nowrap">
            <div>${log.labor_count} 명</div>
            <div class="text-[10px] text-slate-400 flex items-center">
              <i data-lucide="cloud-sun" class="w-3 h-3 mr-0.5"></i> ${log.weather || '-'}
            </div>
          </td>
          <td class="px-4 py-3 whitespace-nowrap">${tagsHtml}</td>
          <td class="px-4 py-3 whitespace-nowrap"><div class="flex space-x-1">${imgHtml}</div></td>
        `;
        tbody.appendChild(tr);
      });
      lucide.createIcons();
    }"""

new_render_logs = """    function renderLogs() {
      const filter = document.getElementById('filter-business-type').value;
      const tbody = document.getElementById('log-table-body');
      const noData = document.getElementById('no-data-alert');
      tbody.innerHTML = '';

      const filteredLogs = farmingLogs.filter(log => {
        if (filter === 'ALL') return true;
        return log.business_type === filter;
      });

      if (filteredLogs.length === 0) {
        noData.classList.remove('hidden');
        return;
      }
      noData.classList.add('hidden');

      filteredLogs.forEach(log => {
        const tr = document.createElement('tr');
        tr.className = "hover:bg-[#F9FAFB] transition-colors border-b border-[#E5E8EB]";
        
        const taskInfo = TASK_CATEGORIES.find(t => t.id === log.task_category) || { name: log.task_category };
        
        // Render Pest and Machine logs
        let tagsHtml = '';
        if (log.pest_disease_tags && log.pest_disease_tags.length > 0) {
          log.pest_disease_tags.forEach(tId => {
            const pObj = PEST_DISEASE_TAGS.find(p => p.id === tId);
            const name = pObj ? pObj.name : tId;
            tagsHtml += `<span class="inline-block px-2 py-0.5 bg-rose-50 text-rose-500 border border-rose-200 rounded text-[9px] mr-1 font-bold">${name}</span>`;
          });
        }
        if (log.machinery_log && log.machinery_log.mower_hours) {
          tagsHtml += `<span class="inline-block px-2 py-0.5 bg-[#E8F3FF] text-[#3182F6] border border-[#3182F6]/10 rounded text-[9px] mr-1 font-bold">⚙️ 예초기 ${log.machinery_log.mower_hours}h</span>`;
        }
        if (!tagsHtml) tagsHtml = '<span class="text-[#8B95A1]">-</span>';

        // Images preview in table cell
        let imgHtml = '';
        if (log.images && log.images.length > 0) {
          log.images.forEach(img => {
            imgHtml += `<img src="${img}" class="w-8 h-8 object-cover rounded border border-[#E5E8EB] hover:scale-110 cursor-zoom-in transition" onclick="viewImageFullscreen('${img}')">`;
          });
        } else {
          imgHtml = '<span class="text-[#8B95A1]">-</span>';
        }

        const bTypeLabel = log.business_type === 'ORGANIC_YUJA' 
          ? `<span class="px-2 py-0.5 bg-[#FFF9E6] text-amber-600 rounded-full font-bold border border-amber-500/10">유자</span>`
          : `<span class="px-2 py-0.5 bg-emerald-50 text-emerald-600 rounded-full font-bold border border-emerald-500/10">묘목</span>`;

        tr.innerHTML = `
          <td class="px-4 py-3.5 whitespace-nowrap font-bold text-[#191F28]">${log.date}</td>
          <td class="px-4 py-3.5 whitespace-nowrap">${bTypeLabel}</td>
          <td class="px-4 py-3.5 whitespace-nowrap">
            <div class="font-bold text-[#191F28]">${log.crop_name}</div>
            <div class="text-[10px] text-[#8B95A1] font-semibold">${log.crop_variety || '-'}</div>
          </td>
          <td class="px-4 py-3.5">
            <div class="flex items-center space-x-1.5">
              <span class="px-2 py-0.5 bg-[#F2F4F6] text-[#4E5968] rounded font-bold border-none">${taskInfo.name}</span>
              <span class="text-[10px] text-[#8B95A1] font-bold">${log.growth_stage || ''} ${log.nursery_stage ? `(${log.nursery_stage})` : ''}</span>
            </div>
            <div class="text-[10px] text-[#4E5968] mt-1 line-clamp-1 max-w-[200px] font-medium" title="${log.task_detail || ''}">${log.task_detail || '-'}</div>
          </td>
          <td class="px-4 py-3.5 whitespace-nowrap">
            <div class="font-bold text-[#191F28]">${log.materials_used || '-'}</div>
            <div class="text-[10px] text-[#3182F6] font-bold">${log.input_amount || '-'}</div>
          </td>
          <td class="px-4 py-3.5 whitespace-nowrap">
            <div class="font-bold text-[#4E5968]">${log.labor_count} 명</div>
            <div class="text-[10px] text-[#8B95A1] flex items-center font-semibold">
              <i data-lucide="cloud-sun" class="w-3 h-3 mr-0.5"></i> ${log.weather || '-'}
            </div>
          </td>
          <td class="px-4 py-3.5 whitespace-nowrap">${tagsHtml}</td>
          <td class="px-4 py-3.5 whitespace-nowrap"><div class="flex space-x-1">${imgHtml}</div></td>
        `;
        tbody.appendChild(tr);
      });
      lucide.createIcons();
    }"""

content = content.replace(old_render_logs, new_render_logs)

# 3. Update Chart configs inside setupCharts to reflect Toss Light theme colors (grids, font labels, colors)
old_setup_charts = """    function setupCharts() {
      // 1. Labor Trend Chart (Bar Chart)
      const ctxLabor = document.getElementById('chart-labor').getContext('2d');
      laborChart = new Chart(ctxLabor, {
        type: 'bar',
        data: {
          labels: ['1월', '2월', '3월', '4월', '5월', '6월', '7월', '8월', '9월', '10월', '11월', '12월'],
          datasets: [{
            label: '유기농 유자 (M-M)',
            data: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], // dynamic
            backgroundColor: 'rgba(252, 211, 77, 0.85)',
            borderColor: '#FCD34D',
            borderWidth: 1.5,
            borderRadius: 6,
          }, {
            label: '유자 묘목 (M-M)',
            data: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], // dynamic
            backgroundColor: 'rgba(16, 185, 129, 0.85)',
            borderColor: '#10B981',
            borderWidth: 1.5,
            borderRadius: 6,
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: {
              labels: { color: '#94A3B8', font: { size: 10, family: 'Outfit' } }
            }
          },
          scales: {
            x: {
              grid: { display: false },
              ticks: { color: '#94A3B8', font: { family: 'Outfit' } }
            },
            y: {
              grid: { color: 'rgba(255, 255, 255, 0.05)' },
              ticks: { color: '#94A3B8', font: { family: 'Outfit' }, stepSize: 1 }
            }
          }
        }
      });

      // 2. Realtime Telemetry Sensor Chart (Line Chart)
      const ctxSensor = document.getElementById('chart-sensor').getContext('2d');
      sensorChart = new Chart(ctxSensor, {
        type: 'line',
        data: {
          labels: [],
          datasets: [{
            label: '온도 (°C)',
            data: [],
            borderColor: '#F97316',
            backgroundColor: 'rgba(249, 115, 22, 0.05)',
            borderWidth: 2,
            tension: 0.3,
            fill: true,
            pointRadius: 0
          }, {
            label: '습도 (%)',
            data: [],
            borderColor: '#38BDF8',
            backgroundColor: 'rgba(56, 189, 248, 0.05)',
            borderWidth: 2,
            tension: 0.3,
            fill: true,
            pointRadius: 0
          }, {
            label: '토양수분 (%)',
            data: [],
            borderColor: '#10B981',
            backgroundColor: 'rgba(16, 185, 129, 0.05)',
            borderWidth: 2,
            tension: 0.3,
            fill: true,
            pointRadius: 0
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: { display: false }
          },
          scales: {
            x: { grid: { display: false }, ticks: { display: false } },
            y: {
              grid: { color: 'rgba(255, 255, 255, 0.05)' },
              ticks: { color: '#64748B', font: { size: 9, family: 'Outfit' } }
            }
          }
        }
      });
    }"""

new_setup_charts = """    function setupCharts() {
      // 1. Labor Trend Chart (Bar Chart)
      const ctxLabor = document.getElementById('chart-labor').getContext('2d');
      laborChart = new Chart(ctxLabor, {
        type: 'bar',
        data: {
          labels: ['1월', '2월', '3월', '4월', '5월', '6월', '7월', '8월', '9월', '10월', '11월', '12월'],
          datasets: [{
            label: '유기농 유자 (M-M)',
            data: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], // dynamic
            backgroundColor: '#3182F6',
            borderColor: '#3182F6',
            borderWidth: 1.5,
            borderRadius: 8,
          }, {
            label: '유자 묘목 (M-M)',
            data: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], // dynamic
            backgroundColor: '#D0D6DD',
            borderColor: '#D0D6DD',
            borderWidth: 1.5,
            borderRadius: 8,
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: {
              labels: { color: '#4E5968', font: { size: 11, weight: 'bold', family: 'Outfit' } }
            }
          },
          scales: {
            x: {
              grid: { display: false },
              ticks: { color: '#8B95A1', font: { weight: 'bold', family: 'Outfit' } }
            },
            y: {
              grid: { color: '#F2F4F6' },
              ticks: { color: '#8B95A1', font: { weight: 'bold', family: 'Outfit' }, stepSize: 1 }
            }
          }
        }
      });

      // 2. Realtime Telemetry Sensor Chart (Line Chart)
      const ctxSensor = document.getElementById('chart-sensor').getContext('2d');
      sensorChart = new Chart(ctxSensor, {
        type: 'line',
        data: {
          labels: [],
          datasets: [{
            label: '온도 (°C)',
            data: [],
            borderColor: '#F97316',
            backgroundColor: 'rgba(249, 115, 22, 0.05)',
            borderWidth: 2.5,
            tension: 0.3,
            fill: true,
            pointRadius: 0
          }, {
            label: '습도 (%)',
            data: [],
            borderColor: '#3182F6',
            backgroundColor: 'rgba(49, 130, 246, 0.05)',
            borderWidth: 2.5,
            tension: 0.3,
            fill: true,
            pointRadius: 0
          }, {
            label: '토양수분 (%)',
            data: [],
            borderColor: '#10B981',
            backgroundColor: 'rgba(16, 185, 129, 0.05)',
            borderWidth: 2.5,
            tension: 0.3,
            fill: true,
            pointRadius: 0
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: { display: false }
          },
          scales: {
            x: { grid: { display: false }, ticks: { display: false } },
            y: {
              grid: { color: '#F2F4F6' },
              ticks: { color: '#8B95A1', font: { size: 9, weight: 'bold', family: 'Outfit' } }
            }
          }
        }
      });
    }"""

content = content.replace(old_setup_charts, new_setup_charts)

# 4. Correct other header navigation styles when switching views
old_switch_view = """      if (view === 'worker') {
        viewWorker.classList.remove('hidden');
        viewAdmin.classList.add('hidden');
        
        btnToWorker.className = "px-4 py-2 rounded-lg text-xs font-semibold flex items-center space-x-1.5 transition-all duration-300 bg-brand-yellow text-slate-950 shadow-md shadow-brand-yellow/10";
        btnToAdmin.className = "px-4 py-2 rounded-lg text-xs font-semibold flex items-center space-x-1.5 transition-all duration-300 text-slate-400 hover:text-white";
        updateWizardUI();
      } else {
        viewWorker.classList.add('hidden');
        viewAdmin.classList.remove('hidden');
        
        btnToWorker.className = "px-4 py-2 rounded-lg text-xs font-semibold flex items-center space-x-1.5 transition-all duration-300 text-slate-400 hover:text-white";
        btnToAdmin.className = "px-4 py-2 rounded-lg text-xs font-semibold flex items-center space-x-1.5 transition-all duration-300 bg-brand-yellow text-slate-950 shadow-md shadow-brand-yellow/10";"""

new_switch_view = """      if (view === 'worker') {
        viewWorker.classList.remove('hidden');
        viewAdmin.classList.add('hidden');
        
        btnToWorker.className = "px-4 py-2 rounded-[12px] text-xs font-extrabold flex items-center space-x-1.5 transition-all duration-300 bg-white text-[#3182F6] shadow-sm";
        btnToAdmin.className = "px-4 py-2 rounded-[12px] text-xs font-bold flex items-center space-x-1.5 transition-all duration-300 text-[#4E5968] hover:text-[#191F28]";
        updateWizardUI();
      } else {
        viewWorker.classList.add('hidden');
        viewAdmin.classList.remove('hidden');
        
        btnToWorker.className = "px-4 py-2 rounded-[12px] text-xs font-bold flex items-center space-x-1.5 transition-all duration-300 text-[#4E5968] hover:text-[#191F28]";
        btnToAdmin.className = "px-4 py-2 rounded-[12px] text-xs font-extrabold flex items-center space-x-1.5 transition-all duration-300 bg-white text-[#3182F6] shadow-sm";"""

content = content.replace(old_switch_view, new_switch_view)

# Write patched content back to index.html
with open(target_path, "w", encoding="utf-8") as f:
    f.write(content)

print("SUCCESS")
