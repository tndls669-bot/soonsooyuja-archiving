import os

file_path = "index.html"
with open(file_path, "r", encoding="utf-8") as f:
    content = f.read()

# Normalize line endings to avoid CRLF mismatch in Python string replace
content = content.replace("\r\n", "\n")

target_segment = """          <div class="relative h-64 w-full">
              <span class="text-xs font-extrabold text-orange-500 mt-0.5 block" id="tele-temp">24.5 °C</span>
            </div>
          if (laborChart) laborChart.update();
          if (sensorChart) sensorChart.update();
        }, 100);
        return;
      }
      currentStep = stepIdx;
      updateWizardUI();
      if (sidebarOpen) {
        toggleSidebar();
      }
    }"""

replacement_segment = """          <div class="relative h-64 w-full">
            <canvas id="chart-labor"></canvas>
          </div>
        </div>

        {/* Live Environmental Telemetry (1 col) */}
        <div class="glass-card rounded-[28px] p-6 space-y-4 flex flex-col shadow-none bg-white border-[#E5E8EB]">
          <div class="flex justify-between items-center">
            <div>
              <h3 class="font-extrabold text-[#191F28] text-base flex items-center">
                <i data-lucide="activity" class="w-4.5 h-4.5 text-[#3182F6] mr-1.5"></i>
                실시간 환경 센서 관제
              </h3>
              <p class="text-xs text-[#8B95A1] font-medium mt-0.5">영농 비닐하우스 내 가상 환경 데이터 시계열</p>
            </div>
            <span class="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-ping"></span>
          </div>
          <!-- Live Indicators -->
          <div class="grid grid-cols-3 gap-2 text-center py-1">
            <div class="bg-[#F2F4F6] rounded-[14px] p-2.5">
              <span class="text-[9px] text-[#4E5968] font-bold block">온도</span>
              <span class="text-xs font-extrabold text-orange-500 mt-0.5 block" id="tele-temp">24.5 °C</span>
            </div>
            <div class="bg-[#F2F4F6] rounded-[14px] p-2.5">
              <span class="text-[9px] text-[#4E5968] font-bold block">습도</span>
              <span class="text-xs font-extrabold text-[#3182F6] mt-0.5 block" id="tele-humi">62 %</span>
            </div>
            <div class="bg-[#F2F4F6] rounded-[14px] p-2.5">
              <span class="text-[9px] text-[#4E5968] font-bold block">토양 수분</span>
              <span class="text-xs font-extrabold text-emerald-500 mt-0.5 block" id="tele-soil">35 %</span>
            </div>
          </div>
          <!-- Line Chart -->
          <div class="relative flex-1 min-h-[160px]">
            <canvas id="chart-sensor"></canvas>
          </div>
        </div>
      </div>

      <!-- 3. RECORD TABLE -->
      <div class="glass-card rounded-[28px] p-6 space-y-5 shadow-none bg-white border-[#E5E8EB]">
        <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between space-y-3 sm:space-y-0">
          <div>
            <h3 class="font-extrabold text-[#191F28] text-base">친환경 영농 아카이브 대장</h3>
            <p class="text-xs text-[#8B95A1] font-medium mt-0.5">국립농산물품질관리원 제출용 규격 영농일지 기록 관리 목록</p>
          </div>
          
          <div class="flex items-center space-x-2.5">
            <!-- Filter Option -->
            <select id="filter-business-type" onchange="renderLogs()" class="bg-[#F2F4F6] text-[#4E5968] font-bold border-none rounded-[14px] px-3.5 py-2.5 cursor-pointer focus:outline-none">
              <option value="ALL">전체 보기</option>
              <option value="ORGANIC_YUJA">유기농 유자</option>
              <option value="NURSERY">유자 묘목</option>
            </select>
            <!-- CSV Download -->
            <button onclick="downloadCSV()" class="px-4.5 py-2.5 bg-[#10B981] hover:bg-[#0D9A6A] text-white rounded-[16px] text-xs font-bold transition flex items-center space-x-1.5 shadow-[0_8px_16px_rgba(16,185,129,0.15)] border-none active:scale-95">
              <i data-lucide="download" class="w-3.5 h-3.5"></i>
              <span>농관원 규격 CSV 다운로드</span>
            </button>
          </div>
        </div>

        <!-- Table Container -->
        <div class="overflow-x-auto border border-[#E5E8EB] rounded-[20px] bg-white">
          <table class="min-w-full divide-y divide-[#E5E8EB] text-xs text-left">
            <thead class="bg-[#F9FAFB] text-[#4E5968] font-bold uppercase tracking-wider">
              <tr>
                <th class="px-4 py-3.5">일자</th>
                <th class="px-4 py-3.5">구분</th>
                <th class="px-4 py-3.5">작물 / 품종</th>
                <th class="px-4 py-3.5">작업 단계 / 카테고리</th>
                <th class="px-4 py-3.5">사용 자재 및 투입량</th>
                <th class="px-4 py-3.5">노동인원 / 날씨</th>
                <th class="px-4 py-3.5">병해충/장비 로그</th>
                <th class="px-4 py-3.5">현장 사진</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-[#E5E8EB] text-[#4E5968]" id="log-table-body">
              <!-- Rendered by JS -->
            </tbody>
          </table>
          <div id="no-data-alert" class="text-center py-12 text-[#8B95A1] hidden">
            <i data-lucide="database-backup" class="w-9 h-9 mx-auto mb-2 text-[#D0D6DD]"></i>
            <span class="font-bold text-sm">등록된 영농 기록이 없습니다.</span>
          </div>
        </div>
      </div>
    </section>
  </main>

  <!-- Global Footer -->
  <footer class="w-full border-t border-[#E5E8EB] bg-[#F2F4F6] py-6 text-center text-[11px] text-[#8B95A1]">
    <p>&copy; 2026 순수유자 영농조합. All Rights Reserved. 개발자 자격 MVP 프로토타입</p>
  </footer>

  <!-- Notification Toast -->
  <div id="toast" class="fixed bottom-6 right-6 z-50 bg-[#191F28]/95 text-white px-6 py-4 rounded-[20px] flex items-center space-x-3.5 shadow-[0_12px_36px_rgba(0,0,0,0.15)] translate-y-20 opacity-0 transition-all duration-300 pointer-events-none">
    <div class="w-6 h-6 bg-[#3182F6] rounded-full flex items-center justify-center text-white">
      <i data-lucide="check" class="w-4 h-4 stroke-[3]"></i>
    </div>
    <div>
      <h4 class="text-xs font-extrabold text-white" id="toast-title">성공</h4>
      <p class="text-[11px] text-[#D0D6DD]" id="toast-message">작업 일지가 저장되었습니다.</p>
    </div>
  </div>

  <!-- Dialog / Modal: Mower Blade Maintenance -->
  <div id="mower-modal" class="fixed inset-0 bg-[#191F28]/35 backdrop-blur-[2px] z-50 flex items-center justify-center opacity-0 pointer-events-none transition-all duration-300">
    <div class="bg-white max-w-sm w-full mx-4 rounded-[28px] p-6 border border-[#E5E8EB] shadow-[0_12px_40px_rgba(0,0,0,0.08)] relative space-y-4">
      <div class="flex items-center space-x-3 text-rose-500">
        <div class="p-3 bg-rose-50 rounded-2xl">
          <i data-lucide="alert-triangle" class="w-6 h-6"></i>
        </div>
        <div>
          <h3 class="font-extrabold text-[#191F28] text-base">예초기 예방정비 경고</h3>
          <p class="text-xs text-rose-500 font-bold">날 교체 주기 초과 알림</p>
        </div>
      </div>
      <p class="text-xs text-[#4E5968] leading-relaxed">
        현재 예초기 작동 시간이 <strong>38시간</strong>에 도달하여 마모도가 <strong>92%</strong>로 관측되었습니다. 회전 날 무딤으로 인한 사고 및 유자나무 가지 손상을 막기 위해 즉시 예초기 날을 교체해 주십시오.
      </p>
      <div class="bg-[#F2F4F6] p-4 rounded-2xl text-[11px] text-[#4E5968] space-y-1.5 border-none">
        <div class="flex justify-between"><span>최근 날 정비:</span><span class="font-bold">2026-05-12</span></div>
        <div class="flex justify-between"><span>권장 교체 주기:</span><span class="font-bold">30시간</span></div>
      </div>
      <div class="flex space-x-2 pt-2">
        <button onclick="resetMowerBlade()" class="flex-1 py-3 bg-[#3182F6] hover:bg-[#1B64DA] text-white rounded-[16px] text-xs font-extrabold transition shadow-sm active:scale-95 border-none">
          예초기 날 교체 완료 (초기화)
        </button>
        <button onclick="hideMowerModal()" class="px-5 py-3 bg-[#F2F4F6] hover:bg-[#E5E8EB] text-[#4E5968] rounded-[16px] text-xs font-bold transition active:scale-95 border-none">
          닫기
        </button>
      </div>
    </div>
  </div>

  <!-- Image Viewer Lightbox Modal -->
  <div id="image-modal" class="fixed inset-0 bg-[#191F28]/80 backdrop-blur-md z-50 flex items-center justify-center opacity-0 pointer-events-none transition-all duration-300" onclick="hideImageModal()">
    <div class="max-w-3xl w-full p-4 flex flex-col items-center">
      <img id="modal-image-preview" src="" class="max-h-[80vh] object-contain rounded-2xl border border-[#E5E8EB] shadow-2xl">
      <p class="text-xs text-[#8B95A1] mt-3 font-semibold">클릭 시 닫기</p>
    </div>
  </div>

  <!-- ============================================== -->
  <!-- JAVASCRIPT LOGIC                               -->
  <!-- ============================================== -->
  <script>
    // ----------------------------------------------------
    // Mock DB: LocalStorage & Defaults
    // ----------------------------------------------------
    // Setter functions for roulette clicks
    window.selectDate = function(val) { wDate = val; updateWizardUI(); };
    window.selectBusinessType = function(val) {
      wBusinessType = val;
      wCropName = '유자';
      updateVarietiesOptions();
      wStage = wBusinessType === 'NURSERY' ? NURSERY_STAGE_OPTIONS[0] : GROWTH_STAGE_OPTIONS[2];
      updateWizardUI();
    };
    window.selectCropName = function(val) { wCropName = val; updateVarietiesOptions(); updateWizardUI(); };
    window.selectCropVariety = function(val) { wCropVariety = val; updateWizardUI(); };
    window.selectStage = function(val) { wStage = val; updateWizardUI(); };
    window.selectTaskCategory = function(val) { wTaskCategory = val; updateWizardUI(); };
    window.selectMaterials = function(val) {
      wMaterials = val;
      wAmount = wMaterials ? AMOUNT_OPTIONS[2] : '자재 없음';
      updateWizardUI();
    };
    window.selectAmount = function(val) { wAmount = val; updateWizardUI(); };
    window.selectLabor = function(val) { wLabor = parseInt(val); updateWizardUI(); };
    window.selectWeather = function(val) { wWeather = val; updateWizardUI(); };
    window.selectPest = function(val) {
      const idx = wPestTags.indexOf(val);
      if (idx > -1) { wPestTags.splice(idx, 1); } else { wPestTags.push(val); }
      updateWizardUI();
    };

    // Generic Roulette Renderer
    function renderVerticalRoulette(optionsList, selectedValue, onSelectMethod, iconName, iconColor, instructionText, selectedDisplayVal, guideText, isMulti, multiList) {
      let rouletteHtml = '<div class="flex flex-col space-y-3 text-left w-[45%] border-r border-[#E5E8EB] pr-4 select-none justify-center h-full overflow-y-auto no-scrollbar max-h-[220px] py-1">';
      optionsList.forEach(opt => {
        const isSelected = isMulti ? (multiList || []).includes(opt.id) : opt.id === selectedValue;
        let fontStyle = 'font-bold text-slate-400 text-sm opacity-60 hover:text-slate-600 cursor-pointer transition-all duration-200';
        if (isSelected) {
          fontStyle = isMulti
            ? 'font-black text-rose-500 text-base scale-105 transition-all duration-200'
            : 'font-black text-slate-900 text-lg scale-110 transition-all duration-300';
        }
        rouletteHtml += '<div class="' + fontStyle + ' py-0.5" onclick="window.' + onSelectMethod + '(\'' + opt.id + '\')">' + opt.name + '</div>';
      });
      rouletteHtml += '</div>';

      const rightHtml = '<div class="flex flex-col items-center justify-center text-center w-[55%] pl-4 space-y-3.5">' +
        '<div class="w-16 h-16 rounded-[22px] bg-[#E8F3FF] flex items-center justify-center text-[#3182F6] shadow-sm mb-1">' +
          '<i data-lucide="' + iconName + '" class="w-8 h-8 stroke-[2.5] ' + (iconColor || '') + '"></i>' +
        '</div>' +
        '<div class="space-y-1">' +
          '<p class="text-[11px] text-[#8B95A1] font-bold">' + instructionText + '</p>' +
          '<h2 class="text-2xl font-black text-[#191F28] tracking-tight leading-snug">' + selectedDisplayVal + '</h2>' +
          '<p class="text-[10px] text-[#3182F6] font-bold">' + guideText + '</p>' +
        '</div>' +
      '</div>';
      return rouletteHtml + rightHtml;
    }

    const MOCK_CROPS_VARIETY = {
      "유자": ["일반유자", "다원", "재래종"],
      "미래향": ["조생종", "중생종"],
      "탱자(대목)": ["실생탱자", "비룡탱자"]
    };

    const TASK_CATEGORIES = [
      { id: "T01", name: "전정", icon: "scissors", color: "from-amber-400 to-amber-600" },
      { id: "T02", name: "가지유인", icon: "git-branch", color: "from-yellow-400 to-amber-500" },
      { id: "T03", name: "시비 (비료)", icon: "leaf", color: "from-emerald-400 to-emerald-600" },
      { id: "T04", name: "방제 (약제)", icon: "droplet", color: "from-teal-400 to-cyan-500" },
      { id: "T05", name: "제초 (잡초)", icon: "shovel", color: "from-lime-500 to-emerald-600" },
      { id: "T06", name: "수형 관리", icon: "vector", color: "from-amber-500 to-emerald-700" },
      { id: "T07", name: "결실 조절", icon: "citrus", color: "from-amber-300 to-yellow-500" },
      { id: "T08", name: "수확", icon: "package-open", color: "from-orange-500 to-red-600" }
    ];

    const PEST_DISEASE_TAGS = [
      { id: "D01", name: "더뎅이병", type: "disease" },
      { id: "D02", name: "검은무늬병", type: "disease" },
      { id: "D03", name: "탄저병", type: "disease" },
      { id: "P01", name: "깍지벌레", type: "pest" },
      { id: "P02", name: "응애", type: "pest" },
      { id: "P03", name: "진딧물", type: "pest" }
    ];

    // Seed Data
    const INITIAL_LOGS = [
      {
        id: 1,
        date: "2026-06-10",
        business_type: "ORGANIC_YUJA",
        crop_name: "유자",
        crop_variety: "다원",
        growth_stage: "과실비대기",
        nursery_stage: "",
        task_category: "T03",
        task_detail: "유기농 유자 구역에 친환경 비료 시비 작업 완료. 진성골드 유박 살포하여 생육 영양분 보충.",
        materials_used: "진성골드(유박)",
        input_amount: "500kg",
        labor_count: 2,
        weather: "맑음",
        pest_disease_tags: [],
        greenhouse_id: "A동 유자원",
        machinery_log: { mower_hours: 0 },
        created_at: new Date().toISOString(),
        images: ["data:image/svg+xml;charset=utf-8,%3Csvg%20xmlns%3D%27http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%27%20width%3D%27300%27%20height%3D%27200%27%20viewBox%3D%270%200%20300%20200%27%3E%3Crect%20fill%3D%27%23065F46%27%20width%3D%27300%27%20height%3D%27200%27%2F%3E%3Ctext%20fill%3D%27%23FCD34D%27%20font-family%3D%27sans-serif%27%20font-size%3D%2714%27%20font-weight%3D%27bold%27%20x%3D%2720%27%20y%3D%27110%27%3E%EC%8B%9C%EB%B9%84%20%EC%9E%91%EC%97%85%20%ED%98%84%EC%9E%A5%20%EC%82%AC%EC%A7%84%3C%2Ftext%3E%3C%2Fsvg%3E"]
      },
      {
        id: 2,
        date: "2026-06-12",
        business_type: "ORGANIC_YUJA",
        crop_name: "유자",
        crop_variety: "일반유자",
        growth_stage: "과실비대기",
        nursery_stage: "",
        task_category: "T04",
        task_detail: "장마철 대비 깍지벌레 예방 목적 황토유황 친환경 약제 방제 진행.",
        materials_used: "황토유황",
        input_amount: "40L",
        labor_count: 1,
        weather: "흐림",
        pest_disease_tags: ["P01"],
        greenhouse_id: "B동 유자원",
        machinery_log: { mower_hours: 2 },
        created_at: new Date().toISOString(),
        images: ["data:image/svg+xml;charset=utf-8,%3Csvg%20xmlns%3D%27http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%27%20width%3D%27300%27%20height%3D%27200%27%20viewBox%3D%270%200%20300%20200%27%3E%3Crect%20fill%3D%27%231E293B%27%20width%3D%27300%27%20height%3D%27200%27%2F%3E%3Ctext%20fill%3D%27%2338BDF8%27%20font-family%3D%27sans-serif%27%20font-size%3D%2714%27%20font-weight%3D%27bold%27%20x%3D%2720%27%20y%3D%27110%27%3E%EB%B0%A9%EC%A0%9C%20%EC%9E%91%EC%97%85%20%EB%B0%8F%20%EA%B0%9C%EB%B0%9C%20%EB%AA%A8%EB%8D%B8%3C%2Ftext%3E%3C%2Fsvg%3E"]
      },
      {
        id: 3,
        date: "2026-06-15",
        business_type: "NURSERY",
        crop_name: "탱자(대목)",
        crop_variety: "실생탱자",
        growth_stage: "",
        nursery_stage: "2년차",
        task_category: "T01",
        task_detail: "묘목장 2년차 탱자나무 전정 작업 진행 및 묘목 생육 상태 점검.",
        materials_used: "",
        input_amount: "",
        labor_count: 1,
        weather: "맑음",
        pest_disease_tags: [],
        greenhouse_id: "제2 묘목장",
        machinery_log: { mower_hours: 0 },
        created_at: new Date().toISOString(),
        images: ["data:image/svg+xml;charset=utf-8,%3Csvg%20xmlns%3D%27http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%27%20width%3D%27300%27%20height%3D%27200%27%20viewBox%3D%270%200%20300%20200%27%3E%3Crect%20fill%3D%27%23065F46%27%20width%3D%27300%27%20height%3D%27200%27%2F%3E%3Ctext%20fill%3D%27%23FCD34D%27%20font-family%3D%27sans-serif%27%20font-size%3D%2714%27%20font-weight%3D%27bold%27%20x%3D%2720%27%20y%3D%27110%27%3E%EB%AC%98%EB%AA%A9%20%EC%A0%84%EC%A0%95%20%ED%98%84%EC%9E%A5%3C%2Ftext%3E%3C%2Fsvg%3E"]
      }
    ];

    // Local Storage logic
    let farmingLogs = [];
    try {
      const stored = localStorage.getItem('farming_logs');
      if (stored) {
        farmingLogs = JSON.parse(stored);
      } else {
        farmingLogs = [...INITIAL_LOGS];
        localStorage.setItem('farming_logs', JSON.stringify(farmingLogs));
      }
    } catch (e) {
      console.error("Local storage error:", e);
      farmingLogs = [...INITIAL_LOGS];
    }

    // Wizard states
    let currentStep = 0;
    const TOTAL_STEPS = 13;
    let sidebarOpen = false;

    // Form temporary states for worker wizard
    let wDate = new Date().toISOString().split('T')[0];
    let wBusinessType = "ORGANIC_YUJA";
    let wCropName = "유자";
    let wCropVariety = "일반유자";
    let wStage = "과실비대기";
    let wTaskCategory = "T01";
    let wMaterials = "";
    let wAmount = "자재 없음";
    let wLabor = 1;
    let wWeather = "맑음";
    let wPestTags = [];
    let wImages = [];
    let wTaskDetail = "";

    // Pest wizard navigations
    let currentPestNavIndex = 0;
    let isRecording = false;

    // Charts references
    let laborChart = null;
    let sensorChart = null;
    const sensorData = { labels: [], temp: [], humi: [], soil: [] };

    // Function to switch view
    function switchView(view) {
      const viewWorker = document.getElementById('view-worker');
      const viewAdmin = document.getElementById('view-admin');
      const btnToWorker = document.getElementById('btn-to-worker');
      const btnToAdmin = document.getElementById('btn-to-admin');

      if (view === 'worker') {
        viewWorker.classList.remove('hidden');
        viewAdmin.classList.add('hidden');
        
        btnToWorker.className = "px-4 py-2 rounded-[12px] text-xs font-extrabold flex items-center space-x-1.5 transition-all duration-300 bg-white text-[#3182F6] shadow-sm";
        btnToAdmin.className = "px-4 py-2 rounded-[12px] text-xs font-bold flex items-center space-x-1.5 transition-all duration-300 text-[#4E5968] hover:text-[#191F28]";
        updateWizardUI();
      } else {
        viewWorker.classList.add('hidden');
        viewAdmin.classList.remove('hidden');
        
        btnToWorker.className = "px-4 py-2 rounded-[12px] text-xs font-bold flex items-center space-x-1.5 transition-all duration-300 text-[#4E5968] hover:text-[#191F28]";
        btnToAdmin.className = "px-4 py-2 rounded-[12px] text-xs font-extrabold flex items-center space-x-1.5 transition-all duration-300 bg-white text-[#3182F6] shadow-sm";
        
        // Refresh charts on switch
        setTimeout(() => {
          if (laborChart) laborChart.update();
          if (sensorChart) sensorChart.update();
        }, 100);
      }
    }

    function jumpToStep(stepIdx) {
      if (stepIdx === 7 && !wMaterials) {
        showToast("자재 선택 필요", "투입 자재가 '자재 없음'인 경우 수량을 선택할 수 없습니다.");
        return;
      }
      currentStep = stepIdx;
      updateWizardUI();
      if (sidebarOpen) {
        toggleSidebar();
      }
    }

    function test() {
      // Dummy to prevent syntax break
    }"""

if target_segment in content:
    content = content.replace(target_segment, replacement_segment)
    with open(file_path, "w", encoding="utf-8") as f:
        f.write(content)
    print("SUCCESS")
else:
    # Try with raw string split in case spacing is slightly different
    print("TARGET NOT FOUND DIRECTLY")
    # Let's do a backup replace
    lines = content.split("\\n")
    found_idx = -1
    for idx, line in enumerate(lines):
        if 'tele-temp' in line and '24.5' in line and found_idx == -1:
            found_idx = idx
            break
    
    if found_idx != -1:
        print(f"FOUND MATCH AT LINE: {found_idx}")
        # Re-verify lines from found_idx - 2 up to found_idx + 13
        # Remove those lines and insert replacement_segment
        start_del = found_idx - 4
        end_del = found_idx + 13
        # Ensure indices bounds
        start_del = max(0, start_del)
        end_del = min(len(lines), end_del)
        
        del lines[start_del:end_del]
        lines.insert(start_del, replacement_segment)
        content = "\\n".join(lines)
        with open(file_path, "w", encoding="utf-8") as f:
            f.write(content)
        print("FALLBACK RECOVERY SUCCESS")
    else:
        print("FAIL TO LOCATE")
