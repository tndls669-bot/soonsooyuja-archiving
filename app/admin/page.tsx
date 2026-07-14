"use client";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import {
  Citrus,
  ChevronLeft,
  Activity,
  Package,
  Droplet,
  Users,
  Cog,
  RotateCcw,
  Download,
  AlertTriangle,
  DatabaseBackup,
  CloudSun,
  Settings,
  Sliders,
  Play,
  Square,
  Maximize2,
  Plus,
  Minus,
  RefreshCw,
  Eye,
  X,
  Check,
  ChevronRight
} from "lucide-react";
import { supabase } from "@/lib/supabase";
import { Database } from "@/types/database.types";

// Import Chart.js components
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  LineElement,
  PointElement,
  Title,
  Tooltip,
  Legend,
  Filler
} from "chart.js";
import { Bar, Line } from "react-chartjs-2";

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  LineElement,
  PointElement,
  Title,
  Tooltip,
  Legend,
  Filler
);

type FarmingLog = Database["public"]["Tables"]["farming_logs"]["Row"];
type Channel = Database["public"]["Tables"]["channels"]["Row"];

const TASK_NAMES: Record<string, string> = {
  T01: "전정",
  T02: "가지유인",
  T03: "시비 (비료)",
  T04: "방제 (약제)",
  T05: "제초 (잡초)",
  T06: "수형 관리",
  T07: "결실 조절",
  T08: "수확"
};

const PEST_NAMES: Record<string, string> = {
  D01: "더뎅이병",
  D02: "검은무늬병",
  D03: "탄저병",
  P01: "깍지벌레",
  P02: "응애",
  P03: "진딧물"
};

const INITIAL_MOCK_LOGS = [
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
    machinery_log: null,
    images: [],
    created_at: new Date().toISOString()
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
    machinery_log: null,
    images: [],
    created_at: new Date().toISOString()
  }
];

// Interactive CCTV Simulator Component
interface CCTVProps {
  camId: string;
  camName: string;
  streamUrl: string;
  fanStatus: string;
  waterStatus: string;
  onCapture: (camId: string, base64: string) => void;
  captureTrigger: number;
}

function CCTVPlayer({ camId, camName, streamUrl, fanStatus, waterStatus, onCapture, captureTrigger }: CCTVProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [panX, setPanX] = useState(0);
  const [panY, setPanY] = useState(0);
  const [zoom, setZoom] = useState(1.0);
  const [isNoise, setIsNoise] = useState(true);
  const [isNightVision, setIsNightVision] = useState(true);
  const fanAngleRef = useRef(0);
  const waterOffsetRef = useRef(0);
  const [imgSrc, setImgSrc] = useState(streamUrl || "");

  // Auto-refresh snapshot image streams
  useEffect(() => {
    setImgSrc(streamUrl || "");
    if (!streamUrl) return;

    const isGDrive = streamUrl.startsWith("gdrive://");
    const isLocal = streamUrl.startsWith("local://");
    const isImage = streamUrl.endsWith(".jpg") || streamUrl.endsWith(".jpeg") || streamUrl.endsWith(".png") || streamUrl.includes("snap") || streamUrl.includes("auto.jpg") || streamUrl.includes("getpic") || streamUrl.includes("/api/cctv/local");

    if (isGDrive) {
      const filename = streamUrl.replace("gdrive://", "");
      const fetchLatest = async () => {
        try {
          const res = await fetch(`/api/cctv/latest?filename=${encodeURIComponent(filename)}`);
          const data = await res.json();
          if (data.success && data.url) {
            setImgSrc(data.url);
          }
        } catch (e) {
          console.warn("Failed to fetch latest gdrive CCTV snapshot:", e);
        }
      };

      fetchLatest();
      const interval = setInterval(fetchLatest, 10000); // 10s interval for cloud snapshot check
      return () => clearInterval(interval);
    } else if (isLocal) {
      const filename = streamUrl.replace("local://", "");
      const localUrl = `/api/cctv/local?filename=${encodeURIComponent(filename)}`;
      setImgSrc(localUrl);

      const interval = setInterval(() => {
        setImgSrc(`${localUrl}&t=${Date.now()}`);
      }, 2000); // 2s interval for local file check

      return () => clearInterval(interval);
    } else if (isImage) {
      const interval = setInterval(() => {
        const separator = streamUrl.includes("?") ? "&" : "?";
        setImgSrc(`${streamUrl}${separator}t=${Date.now()}`);
      }, 2000);

      return () => clearInterval(interval);
    }
  }, [streamUrl]);

  // Trigger base64 capture when parent increments captureTrigger
  useEffect(() => {
    if (captureTrigger > 0) {
      try {
        if (canvasRef.current && (!streamUrl || streamUrl === "")) {
          const dataUrl = canvasRef.current.toDataURL("image/jpeg", 0.85);
          onCapture(camId, dataUrl);
        } else {
          console.log("CCTV stream capture skipped or handled elsewhere.");
        }
      } catch (e) {
        console.warn("Canvas capture error (CORS):", e);
      }
    }
  }, [captureTrigger]);

  // Canvas drawing loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || streamUrl) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animFrameId: number;

    const draw = () => {
      const w = canvas.width;
      const h = canvas.height;

      // 1. Draw Background (Farm Greenhouse Scene)
      ctx.save();
      // Apply pan and zoom relative to center
      ctx.translate(w / 2, h / 2);
      ctx.scale(zoom, zoom);
      ctx.translate(-w / 2 + panX, -h / 2 + panY);

      // Sky
      ctx.fillStyle = isNightVision ? "#081C15" : "#E8F3FF";
      ctx.fillRect(0, 0, w, h);

      // Mountains in back
      ctx.fillStyle = isNightVision ? "#0F281E" : "#D0E1D4";
      ctx.beginPath();
      ctx.moveTo(0, h * 0.6);
      ctx.lineTo(w * 0.3, h * 0.4);
      ctx.lineTo(w * 0.7, h * 0.55);
      ctx.lineTo(w, h * 0.35);
      ctx.lineTo(w, h * 0.75);
      ctx.lineTo(0, h * 0.75);
      ctx.fill();

      // Greenhouse Frame (Back arches)
      ctx.strokeStyle = isNightVision ? "#2D6A4F" : "#A3B18A";
      ctx.lineWidth = 3;
      for (let i = 0; i < 5; i++) {
        const archX = w * 0.1 + i * (w * 0.2);
        ctx.beginPath();
        ctx.arc(archX, h * 0.65, 80, Math.PI, 2 * Math.PI);
        ctx.stroke();
      }

      // Ground (Farming field rows)
      ctx.fillStyle = isNightVision ? "#1B4332" : "#52796F";
      ctx.fillRect(0, h * 0.65, w, h * 0.35);

      // Rows of Yuja Trees
      const drawTree = (tx: number, ty: number, scale: number) => {
        ctx.fillStyle = isNightVision ? "#0F281E" : "#3F5E4D";
        ctx.beginPath();
        ctx.arc(tx, ty - 20 * scale, 15 * scale, 0, 2 * Math.PI);
        ctx.fill();
        ctx.fillStyle = isNightVision ? "#1E2914" : "#582F0E";
        ctx.fillRect(tx - 2 * scale, ty - 8 * scale, 4 * scale, 10 * scale);

        // Orange/Yellow Yuja Fruits
        ctx.fillStyle = isNightVision ? "#52B788" : "#F9C74F";
        ctx.beginPath();
        ctx.arc(tx - 5 * scale, ty - 22 * scale, 2.5 * scale, 0, 2 * Math.PI);
        ctx.arc(tx + 6 * scale, ty - 16 * scale, 2.5 * scale, 0, 2 * Math.PI);
        ctx.arc(tx, ty - 26 * scale, 2.5 * scale, 0, 2 * Math.PI);
        ctx.fill();
      };

      for (let r = 0; r < 3; r++) {
        const rowY = h * 0.68 + r * 28;
        const rowScale = 0.7 + r * 0.25;
        const step = 80 + r * 20;
        for (let tx = 40; tx < w; tx += step) {
          drawTree(tx + (r * 20), rowY, rowScale);
        }
      }

      // Ventilation Fan on Wall (Rotates if Fan is ON)
      if (fanStatus === "ON") {
        fanAngleRef.current += 0.15;
      }
      ctx.save();
      ctx.translate(w * 0.82, h * 0.45);
      ctx.strokeStyle = isNightVision ? "#52B788" : "#2E3A59";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 18, 0, 2 * Math.PI);
      ctx.stroke();

      ctx.rotate(fanAngleRef.current);
      for (let i = 0; i < 4; i++) {
        ctx.rotate(Math.PI / 2);
        ctx.fillStyle = isNightVision ? "#40916C" : "#8D99AE";
        ctx.beginPath();
        ctx.ellipse(0, 0, 4, 15, 0, 0, 2 * Math.PI);
        ctx.fill();
      }
      ctx.restore();

      // Sprinkler system (Draws water drops if pump is ON)
      if (waterStatus === "ON") {
        waterOffsetRef.current += 1.2;
        ctx.fillStyle = isNightVision ? "#74C69D" : "#4EA8DE";
        for (let k = 0; k < 6; k++) {
          const sx = w * 0.15 + k * (w * 0.15);
          const sy = h * 0.6;
          for (let drop = 0; drop < 3; drop++) {
            const dy = sy + ((waterOffsetRef.current + drop * 20) % 40);
            const dx = sx + Math.sin(dy / 8) * 8;
            ctx.beginPath();
            ctx.arc(dx, dy, 2, 0, 2 * Math.PI);
            ctx.fill();
          }
        }
      }

      ctx.restore(); // Restore background transforms

      // 2. Scanline overlay effect
      ctx.fillStyle = "rgba(18, 18, 18, 0.04)";
      for (let i = 0; i < h; i += 4) {
        ctx.fillRect(0, i, w, 2);
      }

      // Moving horizontal radar grid line
      const radarY = (Date.now() / 25) % h;
      ctx.fillStyle = isNightVision ? "rgba(82, 183, 136, 0.06)" : "rgba(49, 130, 246, 0.05)";
      ctx.fillRect(0, radarY - 10, w, 20);
      ctx.strokeStyle = isNightVision ? "rgba(82, 183, 136, 0.18)" : "rgba(49, 130, 246, 0.15)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, radarY);
      ctx.lineTo(w, radarY);
      ctx.stroke();

      // 3. Draw OSD text overlay (Security Camera HUD)
      ctx.fillStyle = isNightVision ? "#52B788" : "#3182F6";
      ctx.font = "bold 11px monospace";

      // Live Dot
      if (Math.floor(Date.now() / 600) % 2 === 0) {
        ctx.fillStyle = "#EF4444";
        ctx.beginPath();
        ctx.arc(20, 22, 4.5, 0, 2 * Math.PI);
        ctx.fill();
      }
      ctx.fillStyle = isNightVision ? "#52B788" : "#191F28";
      ctx.fillText("● LIVE", 30, 26);
      ctx.fillText("REC 00:00:24", w - 95, 26);

      // Camera Details
      ctx.fillText(`${camId} - ${camName}`, 20, h - 35);
      const timeString = new Date().toISOString().replace("T", " ").substring(0, 19);
      ctx.fillText(timeString, 20, h - 20);

      // Status
      ctx.fillText(`FPS: 29.97 [STABLE]`, w - 140, h - 35);
      ctx.fillText(`PTZ: X:${panX} Y:${panY} Z:${zoom.toFixed(1)}x`, w - 170, h - 20);

      // 4. Monochrome Night Vision Green Filter or Grayscale
      if (isNightVision) {
        ctx.fillStyle = "rgba(82, 183, 136, 0.08)";
        ctx.fillRect(0, 0, w, h);
      }

      // 5. Simulated Static Noise Filter
      if (isNoise) {
        const noiseData = ctx.createImageData(w, h);
        const buffer = new Uint32Array(noiseData.data.buffer);
        const len = buffer.length;
        for (let i = 0; i < len; i++) {
          if (Math.random() > 0.985) {
            buffer[i] = isNightVision ? 0x2252B788 : 0x228B95A1; // dynamic noise colored
          }
        }
        ctx.putImageData(noiseData, 0, 0);
      }

      animFrameId = requestAnimationFrame(draw);
    };

    draw();

    return () => {
      cancelAnimationFrame(animFrameId);
    };
  }, [panX, panY, zoom, isNoise, isNightVision, fanStatus, waterStatus, streamUrl]);

  return (
    <div className="bg-slate-950 rounded-2xl overflow-hidden relative border border-[#E5E8EB] flex flex-col">
      {/* CCTV Monitor Panel */}
      <div className="relative aspect-video w-full">
        {streamUrl && (streamUrl.endsWith(".mp4") || streamUrl.includes("http") || streamUrl.includes(".m3u8") || streamUrl.startsWith("gdrive://") || streamUrl.startsWith("local://")) ? (
          streamUrl.endsWith(".jpg") || streamUrl.endsWith(".jpeg") || streamUrl.endsWith(".png") || streamUrl.includes("snap") || streamUrl.includes("auto.jpg") || streamUrl.includes("getpic") || streamUrl.startsWith("gdrive://") || streamUrl.startsWith("local://") ? (
            <img
              src={imgSrc}
              className="w-full h-full object-cover"
              alt={`${camId} stream`}
              onError={(e) => {
                console.warn("CCTV image stream load error");
              }}
            />
          ) : (
            <video
              src={streamUrl}
              autoPlay
              loop
              muted
              playsInline
              className="w-full h-full object-cover"
            />
          )
        ) : (
          <canvas
            ref={canvasRef}
            width={480}
            height={270}
            className={`w-full h-full object-contain ${isNightVision ? "" : "brightness-105 contrast-95"}`}
          />
        )}

        {/* Video Overlay controls (Night Vision, Noise Toggle) */}
        <div className="absolute bottom-3 left-3 flex space-x-1.5 z-10">
          <button
            onClick={() => setIsNightVision(prev => !prev)}
            className={`px-2 py-1 rounded-[6px] text-[9px] font-bold border-none active:scale-95 transition-all ${
              isNightVision ? "bg-emerald-600 text-white" : "bg-slate-800 text-slate-300"
            }`}
          >
            야간 모드
          </button>
          <button
            onClick={() => setIsNoise(prev => !prev)}
            className={`px-2 py-1 rounded-[6px] text-[9px] font-bold border-none active:scale-95 transition-all ${
              isNoise ? "bg-blue-600 text-white" : "bg-slate-800 text-slate-300"
            }`}
          >
            노이즈
          </button>
        </div>

        {/* Direction Indicator */}
        <div className="absolute top-3 right-3 bg-slate-900/70 text-emerald-400 font-mono text-[8px] px-2 py-1 rounded-[6px]">
          CAM CH {camId === "CAM 01" ? "1" : "2"}
        </div>
      </div>

      {/* PTZ Controller Panel */}
      <div className="p-3 bg-slate-900 flex justify-between items-center text-xs">
        <div className="flex items-center space-x-1">
          <span className="font-bold text-slate-400 mr-2 text-[10px]">PTZ 제어</span>
          <button
            onClick={() => setPanX(p => p - 10)}
            className="p-1.5 bg-slate-800 text-slate-300 hover:text-white rounded-[6px] border-none"
            title="좌"
          >
            ◀
          </button>
          <div className="flex flex-col space-y-0.5">
            <button
              onClick={() => setPanY(p => p - 10)}
              className="p-1 bg-slate-800 text-slate-300 hover:text-white rounded-[4px] border-none text-[8px]"
              title="상"
            >
              ▲
            </button>
            <button
              onClick={() => setPanY(p => p + 10)}
              className="p-1 bg-slate-800 text-slate-300 hover:text-white rounded-[4px] border-none text-[8px]"
              title="하"
            >
              ▼
            </button>
          </div>
          <button
            onClick={() => setPanX(p => p + 10)}
            className="p-1.5 bg-slate-800 text-slate-300 hover:text-white rounded-[6px] border-none"
            title="우"
          >
            ▶
          </button>
        </div>

        <div className="flex space-x-1 items-center">
          <button
            onClick={() => setZoom(z => Math.max(1.0, z - 0.2))}
            className="p-1.5 bg-slate-800 text-slate-300 hover:text-white rounded-[6px] border-none flex items-center justify-center"
            title="축소"
          >
            <Minus className="w-3 h-3" />
          </button>
          <span className="font-mono text-slate-400 px-1 text-[10px]">{zoom.toFixed(1)}x</span>
          <button
            onClick={() => setZoom(z => Math.min(3.0, z + 0.2))}
            className="p-1.5 bg-slate-800 text-slate-300 hover:text-white rounded-[6px] border-none flex items-center justify-center"
            title="확대"
          >
            <Plus className="w-3 h-3" />
          </button>

          <button
            onClick={() => {
              setPanX(0);
              setPanY(0);
              setZoom(1.0);
            }}
            className="ml-1.5 p-1.5 bg-slate-800 text-slate-400 hover:text-white rounded-[6px] border-none"
            title="위치 초기화"
          >
            <RefreshCw className="w-3 h-3" />
          </button>
        </div>
      </div>
    </div>
  );
}

export default function AdminPage() {
  const [logs, setLogs] = useState<FarmingLog[]>([]);
  const [filterType, setFilterType] = useState<string>("ALL");

  // Dynamic Settings (Variables stored in Supabase 'settings' table)
  const [cctvUrl1, setCctvUrl1] = useState("");
  const [cctvUrl2, setCctvUrl2] = useState("");
  const [cctvInterval, setCctvInterval] = useState(10); // minutes
  const [controlUrl, setControlUrl] = useState("/api/mock-iot");
  const [sheetId, setSheetId] = useState("");
  const [driveFolderId, setDriveFolderId] = useState("1ByacOWbHAVF3ltbyqhZbzIN6__CU50Tm");
  
  // Woosung Hitech API Integration Variables
  const [farmsysEnabled, setFarmsysEnabled] = useState(true);
  const [farmsysUserId, setFarmsysUserId] = useState("farmax001");
  const [farmsysUserPwd, setFarmsysUserPwd] = useState("1q2w3e4r5t");

  // 온실1 채널 제어 (20채널: 1~10 개폐/정역, 11~20 관수/on-off)
  const [channels, setChannels] = useState<Channel[]>([]);
  const [editingLabelId, setEditingLabelId] = useState<number | null>(null);
  const [labelDraft, setLabelDraft] = useState("");

  // Modals & Triggers
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [isSavingSettings, setIsSavingSettings] = useState(false);
  const [showMowerModal, setShowMowerModal] = useState(false);
  const [fullscreenImage, setFullscreenImage] = useState<string | null>(null);
  const [isBackingUp, setIsBackingUp] = useState(false);
  const [captureTrigger, setCaptureTrigger] = useState(0);

  // KPIs
  const [kpiFertilizer, setKpiFertilizer] = useState(0);
  const [kpiPestControl, setKpiPestControl] = useState(0);
  const [kpiTotalLabor, setKpiTotalLabor] = useState(0);
  const [mowerWear, setMowerWear] = useState(92);
  const [mowerHours, setMowerHours] = useState(38);

  // Environmental Telemetry Data
  const [sensorTemp, setSensorTemp] = useState(24.5);
  const [sensorHumi, setSensorHumi] = useState(62.0);
  const [sensorSoil, setSensorSoil] = useState(35.0);
  const [sensorCo2, setSensorCo2] = useState(480);
  const [sensorSolar, setSensorSolar] = useState(120.0);

  const [sensorLabels, setSensorLabels] = useState<string[]>([]);
  const [sensorTempArr, setSensorTempArr] = useState<number[]>([]);
  const [sensorHumiArr, setSensorHumiArr] = useState<number[]>([]);
  const [sensorSoilArr, setSensorSoilArr] = useState<number[]>([]);

  const [toast, setToast] = useState<{ show: boolean; title: string; message: string }>({
    show: false,
    title: "",
    message: ""
  });

  const triggerToast = (title: string, message: string) => {
    setToast({ show: true, title, message });
    setTimeout(() => {
      setToast(prev => ({ ...prev, show: false }));
    }, 3000);
  };

  // Load Database Data & Variables
  useEffect(() => {
    loadData();
    loadSettings();
    loadChannels();
  }, []);

  const loadData = async () => {
    try {
      const { data, error } = await supabase
        .from("farming_logs")
        .select("*")
        .order("date", { ascending: false });

      if (error) throw error;

      if (data && data.length > 0) {
        setLogs(data as FarmingLog[]);
        calculateKPIs(data as FarmingLog[]);
      } else {
        throw new Error("No data");
      }
    } catch (err) {
      console.warn("Supabase fetch failed, falling back to LocalStorage.");
      if (!localStorage.getItem("farming_logs")) {
        localStorage.setItem("farming_logs", JSON.stringify(INITIAL_MOCK_LOGS));
      }
      const localLogs = JSON.parse(localStorage.getItem("farming_logs") || "[]");
      setLogs(localLogs);
      calculateKPIs(localLogs);
    }
  };

  const loadSettings = async () => {
    try {
      const { data, error } = await supabase.from('settings' as any).select('*');
      if (error) throw error;
      if (data) {
        (data as any[]).forEach(item => {
          if (item.key === 'cctv_url_1') setCctvUrl1(item.value);
          if (item.key === 'cctv_url_2') setCctvUrl2(item.value);
          if (item.key === 'cctv_capture_interval') setCctvInterval(parseInt(item.value) || 10);
          if (item.key === 'greenhouse_control_url') setControlUrl(item.value);
          if (item.key === 'google_sheet_id') setSheetId(item.value);
          if (item.key === 'google_drive_folder_id') setDriveFolderId(item.value);
          if (item.key === 'farmsys_api_enabled') setFarmsysEnabled(item.value === 'true');
          if (item.key === 'farmsys_user_id') setFarmsysUserId(item.value);
          if (item.key === 'farmsys_user_pwd') setFarmsysUserPwd(item.value);
        });
      }
    } catch (err) {
      console.warn("Failed to load settings:", err);
    }
  };

  const calculateKPIs = (dataList: FarmingLog[]) => {
    let fertSum = 0;
    let pestSum = 0;
    let laborSum = 0;

    dataList.forEach(log => {
      laborSum += log.labor_count || 1;

      if (log.task_category === "T03" && log.input_amount) {
        const match = log.input_amount.match(/(\d+)\s*(kg|g|t|포)?/i);
        if (match) {
          let val = parseFloat(match[1]);
          if (match[2] && match[2].toLowerCase() === "g") val /= 1000;
          fertSum += val;
        }
      }

      if (log.task_category === "T04" && log.input_amount) {
        const match = log.input_amount.match(/(\d+)\s*(l|ml|병)?/i);
        if (match) {
          let val = parseFloat(match[1]);
          if (match[2] && match[2].toLowerCase() === "ml") val /= 1000;
          pestSum += val;
        }
      }
    });

    setKpiFertilizer(fertSum);
    setKpiPestControl(pestSum);
    setKpiTotalLabor(laborSum);
  };

  // Save Settings to Supabase
  const handleSaveSettings = async () => {
    setIsSavingSettings(true);
    try {
      const updates = [
        { key: 'cctv_url_1', value: cctvUrl1 },
        { key: 'cctv_url_2', value: cctvUrl2 },
        { key: 'cctv_capture_interval', value: String(cctvInterval) },
        { key: 'greenhouse_control_url', value: controlUrl },
        { key: 'google_sheet_id', value: sheetId },
        { key: 'google_drive_folder_id', value: driveFolderId },
        { key: 'farmsys_api_enabled', value: String(farmsysEnabled) },
        { key: 'farmsys_user_id', value: farmsysUserId },
        { key: 'farmsys_user_pwd', value: farmsysUserPwd }
      ];

      for (const item of updates) {
        await supabase.from('settings' as any).upsert({
          key: item.key,
          value: item.value,
          updated_at: new Date().toISOString()
        } as any);
      }

      triggerToast("설정 저장 완료", "DB 및 시스템 설정 변수들이 성공적으로 변경되었습니다.");
      setShowSettingsModal(false);
    } catch (err: any) {
      console.error("Save settings error:", err);
      triggerToast("저장 실패", err.message || "설정 변경을 저장하지 못했습니다.");
    } finally {
      setIsSavingSettings(false);
    }
  };

  // Google Sheets Manual CSV Backup
  const backupToGoogleDrive = async () => {
    setIsBackingUp(true);
    triggerToast("백업 시작", "구글 드라이브에 농관원 영농일지를 백업하는 중입니다...");

    try {
      const response = await fetch('/api/gdrive', { method: 'POST' });
      const result = await response.json();
      if (!response.ok) {
        throw new Error(result.error || "백업 실패");
      }
      triggerToast("백업 완료", "구글 드라이브에 CSV 백업 파일이 생성되었습니다!");
    } catch (err: any) {
      console.error("Google Drive backup failed:", err);
      triggerToast("백업 실패", err.message || "네트워크 오류 발생");
    } finally {
      setIsBackingUp(false);
    }
  };

  // Reset Logs
  const resetLocalLogs = () => {
    if (confirm("정말로 모든 영농 데이터를 리셋하시겠습니까?\n(기본 모의 데이터로 복구됩니다.)")) {
      localStorage.removeItem("farming_logs");
      localStorage.setItem("farming_logs", JSON.stringify(INITIAL_MOCK_LOGS));
      loadData();
    }
  };

  // 온실1 채널 목록 로드
  const loadChannels = async () => {
    try {
      const res = await fetch('/api/channels?site_id=greenhouse1');
      const data = await res.json();
      if (Array.isArray(data)) setChannels(data);
    } catch (err) {
      console.warn('Failed to load channels:', err);
    }
  };

  // 채널 상태/라벨/고장 플래그 업데이트 (배선 전이라 DB 상태만 갱신 - 추후 Sonoff 실제 API 호출로 교체 예정)
  const updateChannel = async (id: number, updates: Partial<Pick<Channel, "label" | "status" | "is_faulty">>) => {
    setChannels(prev => prev.map(ch => (ch.id === id ? { ...ch, ...updates } : ch)));
    try {
      const res = await fetch('/api/channels', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, ...updates })
      });
      if (!res.ok) throw new Error('채널 업데이트 실패');
    } catch (err) {
      console.error(err);
      triggerToast('업데이트 실패', '채널 상태를 저장하지 못했습니다.');
      loadChannels();
    }
  };

  const toggleChannelStatus = (ch: Channel) => {
    if (ch.channel_type === 'VALVE') {
      updateChannel(ch.id, { status: ch.status === 'ON' ? 'OFF' : 'ON' });
    } else {
      updateChannel(ch.id, { status: ch.status === 'OPEN' ? 'CLOSED' : 'OPEN' });
    }
  };

  const toggleChannelFault = (ch: Channel) => {
    updateChannel(ch.id, { is_faulty: !ch.is_faulty });
  };

  const startEditLabel = (ch: Channel) => {
    setEditingLabelId(ch.id);
    setLabelDraft(ch.label);
  };

  const saveChannelLabel = (ch: Channel) => {
    setEditingLabelId(null);
    if (labelDraft.trim() && labelDraft !== ch.label) {
      updateChannel(ch.id, { label: labelDraft.trim() });
    }
  };

  // Periodic CCTV Snapshot Auto-Upload to Google Drive
  const handleCCTVCapture = async (camId: string, base64: string) => {
    try {
      const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
      const filename = `${camId.replace(" ", "")}_${timestamp}.jpg`;
      
      const response = await fetch('/api/cctv/capture', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ imageBase64: base64, filename })
      });

      if (response.ok) {
        console.log(`[Auto CCTV Backup] Successfully uploaded ${camId} to Drive.`);
      }
    } catch (e) {
      console.error('CCTV auto capture upload error:', e);
    }
  };

  // Trigger background capture based on interval settings
  useEffect(() => {
    const seconds = cctvInterval * 60;
    const interval = setInterval(() => {
      setCaptureTrigger(prev => prev + 1);
    }, seconds * 1000);

    return () => clearInterval(interval);
  }, [cctvInterval]);

  // Fetch real environmental telemetry from API
  const fetchSensors = async () => {
    try {
      const res = await fetch("/api/sensors?greenhouse_id=A%EB%8F%99%20%EC%9C%A0%EC%9E%90%EC%9B%90&limit=12");
      const data = await res.json();
      if (Array.isArray(data) && data.length > 0) {
        const temps = data.map(d => d.temperature);
        const humis = data.map(d => d.humidity);
        const soils = data.map(d => d.soil_moisture);
        const labels = data.map(d => {
          const dt = new Date(d.created_at);
          return dt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        });

        setSensorTempArr(temps);
        setSensorHumiArr(humis);
        setSensorSoilArr(soils);
        setSensorLabels(labels);

        // Get latest record
        const latest = data[data.length - 1];
        setSensorTemp(latest.temperature);
        setSensorHumi(latest.humidity);
        setSensorSoil(latest.soil_moisture);
        setSensorCo2(latest.co2_level);
        setSensorSolar(latest.solar_radiation);
      }
    } catch (e) {
      console.warn("Failed to fetch sensor data:", e);
    }
  };

  // Poll backend sensor API every 15 seconds to fetch latest real values
  useEffect(() => {
    fetchSensors();
    const interval = setInterval(fetchSensors, 15000);
    return () => clearInterval(interval);
  }, []);

  // Poll channels every 15 seconds so the panel reflects greenhouse-controller.js pilot moves in near real-time
  useEffect(() => {
    const interval = setInterval(loadChannels, 15000);
    return () => clearInterval(interval);
  }, []);

  const getSensorChartData = () => {
    return {
      labels: sensorLabels,
      datasets: [
        {
          label: "온도 (°C)",
          data: sensorTempArr,
          borderColor: "#F97316",
          backgroundColor: "rgba(249, 115, 22, 0.02)",
          borderWidth: 2.5,
          tension: 0.35,
          fill: true,
          pointRadius: 0
        },
        {
          label: "습도 (%)",
          data: sensorHumiArr,
          borderColor: "#3182F6",
          backgroundColor: "rgba(49, 130, 246, 0.02)",
          borderWidth: 2.5,
          tension: 0.35,
          fill: true,
          pointRadius: 0
        },
        {
          label: "토양수분 (%)",
          data: sensorSoilArr,
          borderColor: "#10B981",
          backgroundColor: "rgba(16, 185, 129, 0.02)",
          borderWidth: 2.5,
          tension: 0.35,
          fill: true,
          pointRadius: 0
        }
      ]
    };
  };

  const downloadCSV = () => {
    const headers = ["작업일자", "사업구분", "품목", "품종", "생육단계/연차", "작업구분", "작업내용", "투입자재명", "투입자재량", "작업인원(명)", "날씨", "발견병해충"];
    let csvContent = "\uFEFF";
    csvContent += headers.join(",") + "\n";

    logs.forEach(log => {
      const taskName = TASK_NAMES[log.task_category] || log.task_category;
      const row = [
        log.date,
        log.business_type === "ORGANIC_YUJA" ? "유기농 유자" : "유자 묘목",
        log.crop_name,
        log.crop_variety || "",
        log.nursery_stage ? `${log.growth_stage}(${log.nursery_stage})` : log.growth_stage,
        taskName,
        `"${(log.task_detail || "").replace(/"/g, '""')}"`,
        log.materials_used || "",
        log.input_amount || "",
        log.labor_count,
        log.weather || "",
        (log.pest_disease_tags || []).map(t => PEST_NAMES[t] || t).join(";")
      ];
      csvContent += row.join(",") + "\n";
    });

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);
    link.setAttribute("href", url);
    link.setAttribute("download", `친환경_영농일지_제출용_${new Date().toISOString().split("T")[0]}.csv`);
    link.style.visibility = "hidden";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const getLaborChartData = () => {
    const yujaMonthly = Array(12).fill(0);
    const nurseryMonthly = Array(12).fill(0);

    logs.forEach(log => {
      const d = new Date(log.date);
      const m = d.getMonth();
      const yr = d.getFullYear();
      if (yr === 2026) {
        const labor = log.labor_count || 1;
        if (log.business_type === "ORGANIC_YUJA") {
          yujaMonthly[m] += labor;
        } else {
          nurseryMonthly[m] += labor;
        }
      }
    });

    return {
      labels: ["1월", "2월", "3월", "4월", "5월", "6월", "7월", "8월", "9월", "10월", "11월", "12월"],
      datasets: [
        {
          label: "유기농 유자 (M-M)",
          data: yujaMonthly,
          backgroundColor: "#3182F6",
          borderRadius: 6
        },
        {
          label: "유자 묘목 (M-M)",
          data: nurseryMonthly,
          backgroundColor: "#D0D6DD",
          borderRadius: 6
        }
      ]
    };
  };

  const resetMowerBlade = () => {
    setMowerWear(0);
    setMowerHours(0);
    setShowMowerModal(false);
    triggerToast("정비 완료", "예초기 날 정비 마모도가 리셋되었습니다.");
  };

  // CCTV 시뮬레이터 애니메이션용 파생 상태 (실제 채널 동작 여부 기반)
  const derivedFanStatus = channels.some(ch => ch.status === 'OPENING' || ch.status === 'CLOSING') ? 'ON' : 'OFF';
  const derivedWaterStatus = channels.some(ch => ch.channel_type === 'VALVE' && ch.status === 'ON') ? 'ON' : 'OFF';

  const filteredLogs = logs.filter(log => {
    if (filterType === "ALL") return true;
    return log.business_type === filterType;
  });

  return (
    <div className="flex-1 flex flex-col space-y-6 py-6 px-4 bg-[#F2F4F6] min-h-screen text-[#191F28] font-sans antialiased">
      {/* Toast Alert */}
      {toast.show && (
        <div className="fixed bottom-6 right-6 z-50 bg-[#191F28] text-white px-5 py-4 rounded-[24px] flex items-center space-x-3 shadow-[0_12px_40px_rgba(0,0,0,0.15)] transition-all animate-bounce">
          <div className="w-6 h-6 bg-[#3182F6] rounded-full flex items-center justify-center text-white">
            <Check className="w-4 h-4 stroke-[3]" />
          </div>
          <div>
            <h4 className="text-xs font-bold text-white">{toast.title}</h4>
            <p className="text-[10px] text-slate-400">{toast.message}</p>
          </div>
        </div>
      )}

      {/* Header Panel */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between space-y-4 md:space-y-0">
        <div className="flex items-center space-x-3.5">
          <Link href="/" className="p-2.5 bg-white border border-[#E5E8EB] rounded-[16px] hover:bg-[#F2F4F6] transition text-[#4E5968] hover:text-[#191F28] shadow-sm active:scale-95">
            <ChevronLeft className="w-5 h-5" />
          </Link>
          <div>
            <h2 className="text-2xl font-black tracking-tight text-[#191F28] flex items-center">
              실시간 영농 관제 대시보드
              <span className="ml-3 px-2.5 py-0.5 text-[10px] font-bold bg-[#E8F3FF] text-[#3182F6] rounded-full flex items-center border border-[#3182F6]/10">
                <span className="w-1.5 h-1.5 bg-[#3182F6] rounded-full animate-ping mr-1.5"></span>
                관제연결 (Live)
              </span>
            </h2>
            <p className="text-xs text-[#4E5968] font-semibold mt-0.5">구글 스프레드시트 실시간 동기화 상태</p>
          </div>
        </div>
        
        <div className="flex items-center space-x-2">
          {/* Settings Trigger Icon */}
          <button
            onClick={() => setShowSettingsModal(true)}
            className="p-2.5 bg-white border border-[#E5E8EB] hover:bg-slate-50 text-[#4E5968] rounded-[16px] transition active:scale-95 shadow-sm"
            title="연동 설정"
          >
            <Settings className="w-5 h-5" />
          </button>

          <button
            onClick={backupToGoogleDrive}
            disabled={isBackingUp}
            className={`px-4.5 py-2.5 rounded-[18px] text-xs font-bold flex items-center space-x-1.5 shadow-sm active:scale-95 transition border-none ${
              isBackingUp ? "bg-slate-300 text-slate-500 cursor-not-allowed" : "bg-[#3182F6] hover:bg-[#1B64DA] text-white"
            }`}
          >
            <DatabaseBackup className="w-3.5 h-3.5" />
            <span>수동 CSV 백업</span>
          </button>

          <button
            onClick={resetLocalLogs}
            className="px-4.5 py-2.5 bg-white border border-[#E5E8EB] rounded-[18px] text-xs font-bold hover:bg-rose-50 hover:border-rose-200 text-rose-500 flex items-center space-x-1.5 shadow-sm active:scale-95 transition"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>로컬 데이터 리셋</span>
          </button>
        </div>
      </div>

      {/* 2-Channel CCTV Streams Monitor */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bg-white rounded-[28px] border border-[#E5E8EB] p-5 shadow-[0_8px_24px_rgba(0,0,0,0.015)]">
          <div className="flex justify-between items-center mb-3">
            <h3 className="font-extrabold text-[#191F28] text-sm flex items-center">
              <Eye className="w-4 h-4 text-emerald-500 mr-2" />
              실시간 CCTV 채널 1
            </h3>
            <span className="text-[10px] text-slate-400 font-semibold">{cctvUrl1 ? "IP 스트리밍 재생" : "시뮬레이터 모드"}</span>
          </div>
          <CCTVPlayer
            camId="CAM 01"
            camName="A동 유자원"
            streamUrl={cctvUrl1}
            fanStatus={derivedFanStatus}
            waterStatus={derivedWaterStatus}
            onCapture={handleCCTVCapture}
            captureTrigger={captureTrigger}
          />
        </div>

        <div className="bg-white rounded-[28px] border border-[#E5E8EB] p-5 shadow-[0_8px_24px_rgba(0,0,0,0.015)]">
          <div className="flex justify-between items-center mb-3">
            <h3 className="font-extrabold text-[#191F28] text-sm flex items-center">
              <Eye className="w-4 h-4 text-blue-500 mr-2" />
              실시간 CCTV 채널 2
            </h3>
            <span className="text-[10px] text-slate-400 font-semibold">{cctvUrl2 ? "IP 스트리밍 재생" : "시뮬레이터 모드"}</span>
          </div>
          <CCTVPlayer
            camId="CAM 02"
            camName="B동 묘목장"
            streamUrl={cctvUrl2}
            fanStatus={derivedFanStatus}
            waterStatus={derivedWaterStatus}
            onCapture={handleCCTVCapture}
            captureTrigger={captureTrigger}
          />
        </div>
      </div>

      {/* 온실1 채널 제어반 (20채널: 1~10 개폐/정역, 11~20 관수/on-off) */}
      <div className="bg-white rounded-[28px] border border-[#E5E8EB] p-6 shadow-[0_8px_24px_rgba(0,0,0,0.01)] space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between space-y-1.5 sm:space-y-0">
          <div>
            <h3 className="font-black text-[#191F28] text-base flex items-center">
              <Sliders className="w-4.5 h-4.5 text-[#3182F6] mr-2" />
              온실1 채널 제어반 (20채널)
            </h3>
            <p className="text-[11px] text-[#8B95A1] font-semibold mt-1">
              라벨을 눌러 실측된 배선 이름으로 수정하고, 상태 배지를 눌러 개폐/관수 상태를 전환하세요.
            </p>
          </div>
          <div className="text-[10px] text-[#4E5968] font-bold flex items-center space-x-1.5">
            <span className="w-1.5 h-1.5 bg-amber-400 rounded-full"></span>
            <span>하드웨어 연동 대기 (배선 매핑 전 · DB 상태만 반영)</span>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-5 gap-3">
          {channels.map(ch => {
            const isActive = ch.status === "ON" || ch.status === "OPEN";
            return (
              <div
                key={ch.id}
                className={`p-3.5 rounded-[18px] border flex flex-col justify-between h-28 transition-all ${
                  ch.is_faulty
                    ? "bg-rose-50 border-rose-200"
                    : isActive
                    ? "bg-emerald-50 border-emerald-200"
                    : "bg-slate-50 border-slate-100"
                }`}
              >
                <div className="flex justify-between items-start">
                  <span className="text-[10px] font-black text-slate-500">CH{ch.channel_no}</span>
                  <span className="text-[9px] font-bold text-slate-400">{ch.channel_type === "SHUTTER" ? "개폐" : "관수"}</span>
                </div>

                {editingLabelId === ch.id ? (
                  <input
                    autoFocus
                    value={labelDraft}
                    onChange={(e) => setLabelDraft(e.target.value)}
                    onBlur={() => saveChannelLabel(ch)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") saveChannelLabel(ch);
                      if (e.key === "Escape") setEditingLabelId(null);
                    }}
                    className="text-[11px] font-bold bg-white border border-[#3182F6] rounded-[6px] px-1.5 py-1 w-full focus:outline-none"
                  />
                ) : (
                  <button
                    onClick={() => startEditLabel(ch)}
                    title="라벨 수정"
                    className="text-[11px] font-bold text-slate-700 text-left truncate bg-transparent border-none p-0 cursor-text hover:text-[#3182F6]"
                  >
                    {ch.label}
                  </button>
                )}

                <div className="flex items-center justify-between">
                  <button
                    onClick={() => toggleChannelStatus(ch)}
                    className={`text-[10px] font-black px-2 py-1 rounded-full border-none cursor-pointer active:scale-95 transition ${
                      isActive ? "bg-emerald-500 text-white" : "bg-slate-300 text-slate-600"
                    }`}
                  >
                    {ch.status}
                  </button>
                  <button
                    onClick={() => toggleChannelFault(ch)}
                    title="고장 의심 표시 전환"
                    className={`p-1 rounded-full border-none bg-transparent cursor-pointer ${ch.is_faulty ? "text-rose-500" : "text-slate-300"}`}
                  >
                    <AlertTriangle className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}

          {channels.length === 0 && (
            <div className="col-span-full text-center py-10 text-[#8B95A1]">
              <span className="text-xs font-semibold">채널 정보를 불러오지 못했습니다. 잠시 후 다시 시도하거나 네트워크 연결을 확인해 주세요.</span>
            </div>
          )}
        </div>
      </div>

      {/* Environmental Sensors & Live Chart */}
      <div className="bg-white rounded-[28px] border border-[#E5E8EB] p-6 space-y-4 shadow-[0_8px_24px_rgba(0,0,0,0.01)] flex flex-col">
          <div className="flex justify-between items-center">
            <div>
              <h3 className="font-extrabold text-[#191F28] text-base flex items-center">
                <Activity className="w-4.5 h-4.5 text-rose-500 mr-2" />
                실시간 환경 센서 텔레메트리
              </h3>
              <p className="text-xs text-[#8B95A1] font-semibold">각 센서 데이터의 실시간 변동 폭 그래프</p>
            </div>
            <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-ping"></span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-center">
            <div className="bg-[#F2F4F6] rounded-[16px] p-3">
              <span className="text-[10px] text-[#4E5968] font-bold block">대기 온도</span>
              <span className="text-base font-black text-orange-500 mt-1 block">{sensorTemp} °C</span>
            </div>
            <div className="bg-[#F2F4F6] rounded-[16px] p-3">
              <span className="text-[10px] text-[#4E5968] font-bold block">대기 습도</span>
              <span className="text-base font-black text-[#3182F6] mt-1 block">{sensorHumi} %</span>
            </div>
            <div className="bg-[#F2F4F6] rounded-[16px] p-3">
              <span className="text-[10px] text-[#4E5968] font-bold block">토양 수분</span>
              <span className="text-base font-black text-emerald-500 mt-1 block">{sensorSoil} %</span>
            </div>
            <div className="bg-[#F2F4F6] rounded-[16px] p-3">
              <span className="text-[10px] text-[#4E5968] font-bold block">CO2 농도</span>
              <span className="text-base font-black text-purple-600 mt-1 block">{sensorCo2} ppm</span>
            </div>
            <div className="bg-[#F2F4F6] rounded-[16px] p-3">
              <span className="text-[10px] text-[#4E5968] font-bold block">일사량</span>
              <span className="text-base font-black text-yellow-600 mt-1 block">{sensorSolar} W/㎡</span>
            </div>
          </div>

          <div className="relative flex-1 min-h-[160px]">
            <Line
              data={getSensorChartData()}
              options={{
                responsive: true,
                maintainAspectRatio: false,
                plugins: { legend: { display: false } },
                scales: {
                  x: { display: false },
                  y: { ticks: { color: "#8B95A1", font: { size: 9 } }, grid: { color: "#F2F4F6" } }
                }
              }}
            />
          </div>
      </div>

      {/* KPI Cards (Fertilizer, Pest Control, Labor, Mower Wear) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* KPI 1 */}
        <div className="bg-white rounded-[24px] border border-[#E5E8EB] p-6 flex flex-col justify-between h-32 shadow-[0_8px_24px_rgba(0,0,0,0.01)]">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-[11px] font-bold text-[#8B95A1] uppercase tracking-wider">친환경 유박 자재량</p>
              <h3 className="text-2xl font-black text-[#191F28] mt-1.5">{kpiFertilizer.toLocaleString()} kg</h3>
            </div>
            <span className="p-3 bg-[#FFF9E6] rounded-[18px] text-amber-500">
              <Package className="w-5 h-5" />
            </span>
          </div>
          <div className="text-[10px] text-[#4E5968] font-bold">
            <span className="text-[#3182F6] mr-1.5">T03(시비)</span>
            <span>올해 친환경 비료 투입 누계</span>
          </div>
        </div>

        {/* KPI 2 */}
        <div className="bg-white rounded-[24px] border border-[#E5E8EB] p-6 flex flex-col justify-between h-32 shadow-[0_8px_24px_rgba(0,0,0,0.01)]">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-[11px] font-bold text-[#8B95A1] uppercase tracking-wider">친환경 약제 방제량</p>
              <h3 className="text-2xl font-black text-[#3182F6] mt-1.5">{kpiPestControl.toLocaleString()} L</h3>
            </div>
            <span className="p-3 bg-[#E8F3FF] rounded-[18px] text-[#3182F6]">
              <Droplet className="w-5 h-5" />
            </span>
          </div>
          <div className="text-[10px] text-[#4E5968] font-bold">
            <span className="text-[#3182F6] mr-1.5">T04(방제)</span>
            <span>황토유황 & 기계유제 합산</span>
          </div>
        </div>

        {/* KPI 3 */}
        <div className="bg-white rounded-[24px] border border-[#E5E8EB] p-6 flex flex-col justify-between h-32 shadow-[0_8px_24px_rgba(0,0,0,0.01)]">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-[11px] font-bold text-[#8B95A1] uppercase tracking-wider">누적 노동력 (Man-Day)</p>
              <h3 className="text-2xl font-black text-[#191F28] mt-1.5">{kpiTotalLabor} MD</h3>
            </div>
            <span className="p-3 bg-blue-50 text-blue-500 rounded-[18px]">
              <Users className="w-5 h-5" />
            </span>
          </div>
          <div className="text-[10px] text-[#4E5968] font-bold">
            <span className="text-[#3182F6] mr-1.5">+{(kpiTotalLabor - 8) >= 0 ? `+${kpiTotalLabor - 8}` : kpiTotalLabor - 8} MD</span>
            <span>전월 대비 누적 증감</span>
          </div>
        </div>

        {/* KPI 4 */}
        <div
          onClick={() => setShowMowerModal(true)}
          className="bg-white rounded-[24px] border border-[#E5E8EB] p-6 flex flex-col justify-between h-32 shadow-[0_8px_24px_rgba(0,0,0,0.01)] cursor-pointer hover:border-rose-300 transition-all duration-300 active:scale-[0.98]"
        >
          <div className="flex justify-between items-start">
            <div>
              <p className="text-[11px] font-bold text-[#8B95A1] uppercase tracking-wider">예초기 날 마모도</p>
              <div className="flex items-baseline space-x-2 mt-1.5">
                <h3 className={`text-2xl font-black ${mowerWear >= 90 ? "text-rose-500" : "text-[#191F28]"}`}>{mowerWear}%</h3>
                {mowerWear >= 90 && (
                  <span className="text-[9px] text-rose-500 font-extrabold animate-pulse">⚠️ 교체요망</span>
                )}
              </div>
            </div>
            <span className={`p-3 rounded-[18px] ${mowerWear >= 90 ? "bg-rose-50 text-rose-500" : "bg-[#F2F4F6] text-[#8B95A1]"}`}>
              <Cog className="w-5 h-5" />
            </span>
          </div>
          <div>
            <div className="w-full bg-[#F2F4F6] rounded-full h-1.5 mb-1.5 overflow-hidden">
              <div className={`h-full rounded-full transition-all duration-500 ${mowerWear >= 90 ? "bg-rose-500" : "bg-amber-400"}`} style={{ width: `${mowerWear}%` }}></div>
            </div>
            <p className="text-[9px] text-[#4E5968] font-bold flex justify-between">
              <span>작동 시간: {mowerHours}h</span>
              <span className="text-rose-500">{mowerWear >= 90 ? "정비 권장" : "양호"}</span>
            </p>
          </div>
        </div>
      </div>

      {/* Labor Chart */}
      <div className="bg-white rounded-[28px] border border-[#E5E8EB] p-6 space-y-4 shadow-[0_8px_24px_rgba(0,0,0,0.015)]">
        <div>
          <h3 className="font-extrabold text-[#191F28] text-base">노동력 투입 추이 (M-M)</h3>
          <p className="text-xs text-[#8B95A1] font-semibold mt-0.5">2026년 월별 노동력(공수) 투입 통계</p>
        </div>
        <div className="relative h-60 w-full">
          <Bar
            data={getLaborChartData()}
            options={{
              responsive: true,
              maintainAspectRatio: false,
              plugins: { legend: { labels: { color: "#4E5968", font: { size: 11, weight: "bold" } } } },
              scales: {
                x: { ticks: { color: "#8B95A1", font: { weight: "bold" } }, grid: { display: false } },
                y: { ticks: { color: "#8B95A1" }, grid: { color: "#F2F4F6" } }
              }
            }}
          />
        </div>
      </div>

      {/* Archives Table */}
      <div className="bg-white rounded-[28px] border border-[#E5E8EB] p-6 space-y-5 shadow-[0_8px_24px_rgba(0,0,0,0.015)]">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between space-y-3 sm:space-y-0">
          <div>
            <h3 className="font-extrabold text-[#191F28] text-base">친환경 영농 아카이브 대장</h3>
            <p className="text-xs text-[#8B95A1] font-semibold mt-0.5">국립농산물품질관리원 제출 규격의 대장 관리 목록</p>
          </div>
          
          <div className="flex items-center space-x-2.5">
            <select
              value={filterType}
              onChange={(e) => setFilterType(e.target.value)}
              className="bg-[#F2F4F6] rounded-[14px] px-3.5 py-2.5 text-xs font-bold text-[#4E5968] focus:outline-none border-none cursor-pointer"
            >
              <option value="ALL">전체 보기</option>
              <option value="ORGANIC_YUJA">유기농 유자</option>
              <option value="NURSERY">유자 묘목</option>
            </select>
            
            <button
              onClick={downloadCSV}
              className="px-4.5 py-2.5 bg-[#10B981] hover:bg-[#0D9A6A] text-white rounded-[18px] text-xs font-bold transition flex items-center space-x-1.5 shadow-[0_8px_16px_rgba(16,185,129,0.15)] border-none active:scale-95"
            >
              <Download className="w-4 h-4" />
              <span>농관원 규격 CSV 다운로드</span>
            </button>
          </div>
        </div>

        <div className="overflow-x-auto border border-[#E5E8EB] rounded-[20px] bg-white">
          <table className="min-w-full divide-y divide-[#E5E8EB] text-xs text-left">
            <thead className="bg-[#F9FAFB] text-[#4E5968] font-bold uppercase tracking-wider">
              <tr>
                <th className="px-4 py-3.5">일자</th>
                <th className="px-4 py-3.5">구분</th>
                <th className="px-4 py-3.5">작물 / 품종</th>
                <th className="px-4 py-3.5">작업 단계 / 카테고리</th>
                <th className="px-4 py-3.5">사용 자재 및 투입량</th>
                <th className="px-4 py-3.5">노동인원 / 날씨</th>
                <th className="px-4 py-3.5">병해충/기계 로그</th>
                <th className="px-4 py-3.5">현장 사진</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E8EB] text-[#4E5968]">
              {filteredLogs.length > 0 ? (
                filteredLogs.map(log => {
                  const bTypeLabel = log.business_type === "ORGANIC_YUJA" 
                    ? <span className="px-2.5 py-0.5 bg-[#FFF9E6] text-amber-500 rounded-full font-bold text-[10px] border border-amber-500/10">유자</span>
                    : <span className="px-2.5 py-0.5 bg-[#E8F3FF] text-[#3182F6] rounded-full font-bold text-[10px] border border-[#3182F6]/10">묘목</span>;

                  return (
                    <tr key={log.id} className="hover:bg-[#F2F4F6]/50 transition-colors">
                      <td className="px-4 py-4 whitespace-nowrap font-bold text-[#191F28]">{log.date}</td>
                      <td className="px-4 py-4 whitespace-nowrap">{bTypeLabel}</td>
                      <td className="px-4 py-4 whitespace-nowrap">
                        <div className="font-extrabold text-[#191F28]">{log.crop_name}</div>
                        <div className="text-[10px] text-[#8B95A1] font-semibold mt-0.5">{log.crop_variety || "-"}</div>
                      </td>
                      <td className="px-4 py-4">
                        <div className="flex items-center space-x-1.5">
                          <span className="px-2 py-0.5 bg-[#F2F4F6] text-[#191F28] rounded-[6px] font-bold">
                            {TASK_NAMES[log.task_category] || log.task_category}
                          </span>
                          <span className="text-[10px] text-[#8B95A1] font-semibold">
                            {log.growth_stage} {log.nursery_stage ? `(${log.nursery_stage})` : ""}
                          </span>
                        </div>
                        <div className="text-[10px] text-[#8B95A1] font-medium mt-1.5 line-clamp-1 max-w-[200px]" title={log.task_detail || ""}>
                          {log.task_detail || "-"}
                        </div>
                      </td>
                      <td className="px-4 py-4 whitespace-nowrap">
                        <div className="font-bold text-[#191F28]">{log.materials_used || "-"}</div>
                        <div className="text-[10px] text-[#3182F6] font-semibold mt-0.5">{log.input_amount || "-"}</div>
                      </td>
                      <td className="px-4 py-4 whitespace-nowrap">
                        <div className="font-bold text-[#191F28]">{log.labor_count} 명</div>
                        <div className="text-[10px] text-[#8B95A1] flex items-center mt-1 font-semibold">
                          <CloudSun className="w-3 h-3 mr-0.5 text-amber-500" /> {log.weather || "-"}
                        </div>
                      </td>
                      <td className="px-4 py-4">
                        <div className="flex flex-wrap gap-1">
                          {log.pest_disease_tags && log.pest_disease_tags.map(t => (
                            <span key={t} className="px-2 py-0.5 bg-rose-50 text-rose-500 border border-rose-100 rounded-[6px] text-[9px] font-bold">
                              {PEST_NAMES[t] || t}
                            </span>
                          ))}
                          {log.machinery_log && (log.machinery_log as any).mower_hours && (
                            <span className="px-2 py-0.5 bg-sky-50 text-sky-500 border border-sky-100 rounded-[6px] text-[9px] font-bold">
                              ⚙️ 예초기 {(log.machinery_log as any).mower_hours}h
                            </span>
                          )}
                          {!log.pest_disease_tags && !log.machinery_log && <span className="text-[#8B95A1]">-</span>}
                        </div>
                      </td>
                      <td className="px-4 py-4 whitespace-nowrap">
                        <div className="flex space-x-1">
                          {log.images && log.images.map((img, i) => (
                            <img
                              key={i}
                              src={img}
                              onClick={() => setFullscreenImage(img)}
                              className="w-8 h-8 object-cover rounded-[8px] border border-[#E5E8EB] hover:scale-110 cursor-zoom-in transition"
                              alt="log field"
                            />
                          ))}
                          {!log.images && <span className="text-[#8B95A1]">-</span>}
                        </div>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={8} className="text-center py-12 text-[#8B95A1]">
                    <div className="flex flex-col items-center justify-center space-y-1.5">
                      <DatabaseBackup className="w-9 h-9 text-[#D0D6DD] mb-1" />
                      <span className="font-bold text-sm">기록이 없습니다.</span>
                      <span className="text-[11px]">작업자 페이지에서 첫 일지를 작성해 보세요.</span>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Settings Modal Panel (톱니바퀴 모달) */}
      {showSettingsModal && (
        <div className="fixed inset-0 bg-[#191F28]/50 backdrop-blur-sm z-50 flex items-center justify-center transition-all duration-300">
          <div className="bg-white max-w-lg w-full mx-4 rounded-[32px] p-7 border border-[#E5E8EB] relative space-y-5 shadow-[0_24px_60px_rgba(0,0,0,0.12)]">
            <div className="flex justify-between items-center pb-2 border-b border-slate-100">
              <div className="flex items-center space-x-2">
                <Settings className="w-5 h-5 text-[#3182F6]" />
                <h3 className="font-black text-[#191F28] text-lg">시스템 연동 및 변수 제어</h3>
              </div>
              <button
                onClick={() => setShowSettingsModal(false)}
                className="p-1 text-[#8B95A1] hover:text-[#191F28] transition border-none bg-transparent cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4 text-xs font-bold text-slate-700 max-h-[60vh] overflow-y-auto pr-1">
              {/* CCTV 1 */}
              <div className="flex flex-col space-y-1.5">
                <label className="text-slate-800">CCTV 1 스트리밍 URL (비어있을 시 가상 화면)</label>
                <input
                  type="text"
                  value={cctvUrl1}
                  onChange={(e) => setCctvUrl1(e.target.value)}
                  placeholder="예: http://my-cam/stream.m3u8"
                  className="px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-[#3182F6] font-medium"
                />
              </div>

              {/* CCTV 2 */}
              <div className="flex flex-col space-y-1.5">
                <label className="text-slate-800">CCTV 2 스트리밍 URL (비어있을 시 가상 화면)</label>
                <input
                  type="text"
                  value={cctvUrl2}
                  onChange={(e) => setCctvUrl2(e.target.value)}
                  placeholder="예: http://my-cam-2/stream.m3u8"
                  className="px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-[#3182F6] font-medium"
                />
              </div>

              {/* CCTV Capture Interval */}
              <div className="flex flex-col space-y-1.5">
                <label className="text-slate-800">CCTV 드라이브 정기 자동 캡처 주기 (분)</label>
                <input
                  type="number"
                  value={cctvInterval}
                  onChange={(e) => setCctvInterval(parseInt(e.target.value) || 10)}
                  placeholder="예: 10"
                  className="px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-[#3182F6]"
                />
              </div>

              {/* Control URL */}
              <div className="flex flex-col space-y-1.5">
                <label className="text-slate-800">스마트 하우스 제어 연동 API URL</label>
                <input
                  type="text"
                  value={controlUrl}
                  onChange={(e) => setControlUrl(e.target.value)}
                  placeholder="예: /api/mock-iot"
                  className="px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-[#3182F6] font-medium"
                />
              </div>

              {/* Google Sheets ID */}
              <div className="flex flex-col space-y-1.5">
                <label className="text-slate-800">연동 구글 스프레드시트 파일 ID (비어있을 시 자동 생성)</label>
                <input
                  type="text"
                  value={sheetId}
                  onChange={(e) => setSheetId(e.target.value)}
                  placeholder="스프레드시트 URL의 고유 ID값"
                  className="px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-[#3182F6] font-mono font-medium"
                />
              </div>

              {/* Google Drive Folder ID */}
              <div className="flex flex-col space-y-1.5">
                <label className="text-slate-800">백업 대상 구글 드라이브 폴더 ID</label>
                <input
                  type="text"
                  value={driveFolderId}
                  onChange={(e) => setDriveFolderId(e.target.value)}
                  placeholder="드라이브 폴더 URL의 고유 ID값"
                  className="px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-[#3182F6] font-mono font-medium"
                />
              </div>

              {/* Farmsys API Settings */}
              <div className="pt-3 border-t border-slate-100 space-y-3.5">
                <div className="flex items-center justify-between">
                  <span className="text-slate-800">우성하이텍 (farmsys.kr) 실시간 센서 연동 활성화</span>
                  <input
                    type="checkbox"
                    checked={farmsysEnabled}
                    onChange={(e) => setFarmsysEnabled(e.target.checked)}
                    className="w-4 h-4 text-[#3182F6] border-slate-300 rounded focus:ring-[#3182F6]"
                  />
                </div>

                {farmsysEnabled && (
                  <>
                    <div className="flex flex-col space-y-1.5">
                      <label className="text-slate-800">우성하이텍 연동 아이디</label>
                      <input
                        type="text"
                        value={farmsysUserId}
                        onChange={(e) => setFarmsysUserId(e.target.value)}
                        placeholder="아이디"
                        className="px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-[#3182F6] font-medium"
                      />
                    </div>
                    <div className="flex flex-col space-y-1.5">
                      <label className="text-slate-800">우성하이텍 연동 비밀번호</label>
                      <input
                        type="password"
                        value={farmsysUserPwd}
                        onChange={(e) => setFarmsysUserPwd(e.target.value)}
                        placeholder="비밀번호"
                        className="px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-[#3182F6] font-medium"
                      />
                    </div>
                  </>
                )}
              </div>
            </div>

            <div className="flex space-x-2.5 pt-3 border-t border-slate-100">
              <button
                onClick={handleSaveSettings}
                disabled={isSavingSettings}
                className="flex-1 py-3 bg-[#3182F6] hover:bg-[#1B64DA] text-white rounded-2xl text-xs font-bold transition active:scale-95 border-none cursor-pointer"
              >
                {isSavingSettings ? "설정 저장 중..." : "설정 변수 저장"}
              </button>
              <button
                onClick={() => setShowSettingsModal(false)}
                className="px-5 py-3 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-2xl text-xs font-bold transition border-none cursor-pointer"
              >
                닫기
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Mower Warning Modal */}
      {showMowerModal && (
        <div className="fixed inset-0 bg-[#191F28]/45 backdrop-blur-sm z-50 flex items-center justify-center transition-all duration-300">
          <div className="bg-white max-w-sm w-full mx-4 rounded-[32px] p-6 border border-[#E5E8EB] relative space-y-4 shadow-[0_20px_50px_rgba(0,0,0,0.1)]">
            <div className="flex items-center space-x-3 text-rose-500">
              <div className="p-3 bg-rose-50 rounded-[18px] border border-rose-100">
                <AlertTriangle className="w-6 h-6" />
              </div>
              <div>
                <h3 className="font-black text-[#191F28] text-base">예초기 예방정비 경고</h3>
                <p className="text-xs text-rose-500 font-semibold">날 교체 주기 초과 알림</p>
              </div>
            </div>
            <p className="text-xs text-[#4E5968] leading-relaxed">
              현재 예초기 작동 시간이 <strong>{mowerHours}시간</strong>에 도달하여 마모도가 <strong>{mowerWear}%</strong>로 관측되었습니다. 회전 날 무딤으로 인한 사고 및 유자나무 가지 손상을 막기 위해 즉시 예초기 날을 교체해 주십시오.
            </p>
            <div className="bg-[#F2F4F6] p-3.5 rounded-[16px] text-[10px] text-[#4E5968] space-y-1.5 font-bold">
              <div className="flex justify-between"><span>최근 날 정비:</span><span>2026-05-12</span></div>
              <div className="flex justify-between"><span>권장 교체 주기:</span><span>30시간</span></div>
            </div>
            <div className="flex space-x-2 pt-2">
              <button
                onClick={resetMowerBlade}
                className="flex-1 py-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition border-none cursor-pointer"
              >
                예초기 날 교체 완료 (초기화)
              </button>
              <button
                onClick={() => setShowMowerModal(false)}
                className="px-4 py-3 bg-slate-900 hover:bg-slate-800 text-slate-400 rounded-xl text-xs font-bold transition border-none cursor-pointer"
              >
                닫기
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Fullscreen Image Lightbox */}
      {fullscreenImage && (
        <div
          onClick={() => setFullscreenImage(null)}
          className="fixed inset-0 bg-slate-950/90 backdrop-blur-md z-50 flex items-center justify-center cursor-zoom-out transition-all duration-300"
        >
          <div className="max-w-3xl w-full p-4 flex flex-col items-center">
            <img src={fullscreenImage} className="max-h-[80vh] object-contain rounded-2xl border border-slate-800 shadow-2xl" alt="fullscreen" />
            <p className="text-xs text-slate-400 mt-3">클릭 시 닫기</p>
          </div>
        </div>
      )}
    </div>
  );
}
