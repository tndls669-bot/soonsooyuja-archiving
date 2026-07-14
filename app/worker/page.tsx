"use client";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Citrus,
  Calendar,
  Sprout,
  Scissors,
  GitBranch,
  Leaf,
  Droplet,
  Shovel,
  Compass,
  PackageOpen,
  CloudSun,
  Camera,
  Mic,
  Send,
  X,
  ChevronLeft,
  Check,
  ChevronRight,
  Package,
  Bug,
  Activity,
  Scaling,
  Users,
  Menu
} from "lucide-react";
import { supabase } from "@/lib/supabase";

const MOCK_CROPS_VARIETY: Record<string, string[]> = {
  "유자": ["일반유자", "다원", "재래종"],
  "미래향": ["조생종", "중생종"],
  "탱자(대목)": ["실생탱자", "비룡탱자"]
};

const TASK_CATEGORIES = [
  { id: "T01", name: "전정", icon: Scissors },
  { id: "T02", name: "가지유인", icon: GitBranch },
  { id: "T03", name: "시비 (비료)", icon: Leaf },
  { id: "T04", name: "방제 (약제)", icon: Droplet },
  { id: "T05", name: "제초 (잡초)", icon: Shovel },
  { id: "T06", name: "수형 관리", icon: Compass },
  { id: "T07", name: "결실 조절", icon: Citrus },
  { id: "T08", name: "수확", icon: PackageOpen }
] as const;

const PEST_DISEASE_TAGS = [
  { id: "D01", name: "더뎅이병" },
  { id: "D02", name: "검은무늬병" },
  { id: "D03", name: "탄저병" },
  { id: "P01", name: "깍지벌레" },
  { id: "P02", name: "응애" },
  { id: "P03", name: "진딧물" }
] as const;

const CROP_OPTIONS = ['유자', '미래향', '탱자(대목)'];
const GROWTH_STAGE_OPTIONS = ['발아기', '개화기', '과실비대기', '수확기', '휴면기'];
const NURSERY_STAGE_OPTIONS = ['1년차', '2년차', '3년차'];
const MATERIALS_OPTIONS = ['자재 없음', '진성골드(유박)', '황토유황', '기계유제', '유기퇴비'];
const AMOUNT_OPTIONS = ['자재 없음', '10L', '20L', '30L', '40L', '50L', '100kg', '200kg', '500kg', '700kg'];
const WEATHER_OPTIONS = ['맑음', '흐림', '비', '바람'];

export default function WorkerPage() {
  const router = useRouter();

  // Wizard Step & Layout States
  const [currentStep, setCurrentStep] = useState(0);
  const TOTAL_STEPS = 14;
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Form Data States
  const [date, setDate] = useState("");
  const [businessType, setBusinessType] = useState<"ORGANIC_YUJA" | "NURSERY">("ORGANIC_YUJA");
  const [cropName, setCropName] = useState("유자");
  const [cropVariety, setCropVariety] = useState("일반유자");
  const [stage, setStage] = useState("과실비대기"); // growth_stage or nursery_stage
  const [taskCategory, setTaskCategory] = useState<string>("T01");
  const [materialsUsed, setMaterialsUsed] = useState("");
  const [inputAmount, setInputAmount] = useState("자재 없음");
  const [laborCount, setLaborCount] = useState(1);
  const [weather, setWeather] = useState("맑음");
  const [selectedPests, setSelectedPests] = useState<string[]>([]);
  const [images, setImages] = useState<string[]>([]);
  const [taskDetail, setTaskDetail] = useState("");

  // Navigation states
  const [pestNavIndex, setPestNavIndex] = useState(0);
  const [timeStr, setTimeStr] = useState("11:30");
  const [isRecording, setIsRecording] = useState(false);
  const [toast, setToast] = useState<{ show: boolean; title: string; message: string }>({
    show: false,
    title: "",
    message: ""
  });

  const fileInputRef = useRef<HTMLInputElement>(null);
  const stepsListRef = useRef<HTMLDivElement>(null);
  const horizontalScrollRef = useRef<HTMLDivElement>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);

  useEffect(() => {
    const today = new Date().toISOString().split("T")[0];
    setDate(today);
    setTimeStr(new Date().toTimeString().substring(0, 5));
  }, []);

  // Sync stage and varieties options when business or crop changes
  useEffect(() => {
    if (businessType === "NURSERY") {
      setStage("1년차");
    } else {
      setStage("과실비대기");
    }
  }, [businessType]);

  useEffect(() => {
    const varieties = MOCK_CROPS_VARIETY[cropName] || [];
    if (varieties.length > 0) {
      setCropVariety(varieties[0]);
    }
  }, [cropName]);

  // Auto Scroll active step item on Left panel
  useEffect(() => {
    if (stepsListRef.current) {
      const activeEl = stepsListRef.current.children[currentStep] as HTMLElement;
      if (activeEl) {
        stepsListRef.current.scrollTo({
          top: activeEl.offsetTop - stepsListRef.current.offsetTop - 50,
          behavior: "smooth"
        });
      }
    }
  }, [currentStep]);

  // Auto Scroll focus option on Horizontal Carousel
  useEffect(() => {
    if (horizontalScrollRef.current) {
      const activeIdx = getActiveCarouselIndex();
      if (activeIdx > -1) {
        const activeEl = horizontalScrollRef.current.children[activeIdx] as HTMLElement;
        if (activeEl) {
          horizontalScrollRef.current.scrollTo({
            left: activeEl.offsetLeft - horizontalScrollRef.current.offsetLeft - 30,
            behavior: "smooth"
          });
        }
      }
    }
  }, [currentStep, date, businessType, cropName, cropVariety, stage, taskCategory, materialsUsed, inputAmount, laborCount, weather, pestNavIndex]);

  const triggerToast = (title: string, message: string) => {
    setToast({ show: true, title, message });
    setTimeout(() => {
      setToast(prev => ({ ...prev, show: false }));
    }, 3000);
  };

  const jumpToStep = (stepIdx: number) => {
    if (stepIdx === 7 && !materialsUsed) {
      triggerToast("자재 선택 필요", "투입 자재가 '자재 없음'인 경우 수량을 선택할 수 없습니다.");
      return;
    }
    setCurrentStep(stepIdx);
    setSidebarOpen(false);
  };

  // Image Upload handler
  // Browser-side Image Compression
  const compressImage = (file: File, maxWidth = 2048, maxHeight = 2048, quality = 0.85): Promise<Blob> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = (event) => {
        const img = new Image();
        img.src = event.target?.result as string;
        img.onload = () => {
          const canvas = document.createElement('canvas');
          let width = img.width;
          let height = img.height;

          if (width > height) {
            if (width > maxWidth) {
              height = Math.round((height * maxWidth) / width);
              width = maxWidth;
            }
          } else {
            if (height > maxHeight) {
              width = Math.round((width * maxHeight) / height);
              height = maxHeight;
            }
          }

          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            reject(new Error('Canvas context not available'));
            return;
          }

          ctx.drawImage(img, 0, 0, width, height);
          canvas.toBlob(
            (blob) => {
              if (blob) {
                resolve(blob);
              } else {
                reject(new Error('Canvas compression failed'));
              }
            },
            'image/jpeg',
            quality
          );
        };
        img.onerror = (err) => reject(err);
      };
      reader.onerror = (err) => reject(err);
    });
  };

  // Image Upload handler using Google Drive + compression
  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;

    const fileList = Array.from(files);
    for (const file of fileList) {
      triggerToast("사진 압축 중...", "고화질 세부 디테일을 유지하며 이미지를 최적화하고 있습니다.");
      
      try {
        // 1. Compress Image client-side (keeps 2048px high quality but saves 90% space)
        const compressedBlob = await compressImage(file);
        
        // 2. Prepare Form Data
        const formData = new FormData();
        formData.append('image', compressedBlob, file.name);

        triggerToast("사진 전송 중...", "최적화된 이미지를 구글 드라이브에 안전하게 보관 중입니다.");

        // 3. Post to Google Drive upload API
        const response = await fetch('/api/gdrive/upload-image', {
          method: 'POST',
          body: formData,
        });

        if (!response.ok) {
          const resErr = await response.json();
          throw new Error(resErr.error || '드라이브 업로드 실패');
        }

        const result = await response.json();
        setImages(prev => [...prev, result.url]);
        triggerToast("드라이브 저장 성공", "현장 사진이 구글 드라이브에 원본 수준 화질로 연동되었습니다.");
      } catch (error: any) {
        console.error("Error uploading image to Google Drive:", error);
        triggerToast("사진 업로드 실패", "구글 드라이브 업로드에 실패하여 로컬 임시 저장합니다.");
        
        // Fallback: Read as base64 for offline/temporary storage if needed
        const reader = new FileReader();
        reader.onload = (event) => {
          if (event.target?.result) {
            setImages(prev => [...prev, event.target!.result as string]);
          }
        };
        reader.readAsDataURL(file);
      }
    }
  };

  const removeImage = (index: number) => {
    setImages(prev => prev.filter((_, i) => i !== index));
  };

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream, { mimeType: 'audio/webm' });
      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = async () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        stream.getTracks().forEach(track => track.stop()); // release mic access
        await uploadAndAnalyzeAudio(audioBlob);
      };

      mediaRecorder.start();
      setIsRecording(true);
      triggerToast("녹음 시작", "오늘 하신 작업을 말씀해 주세요. (다시 누르면 중지됩니다)");
    } catch (err: any) {
      console.error("Microphone access failed:", err);
      triggerToast("녹음 오류", "마이크 연결을 확인하십시오: " + (err.message || err.name));
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      triggerToast("녹음 종료", "음성 데이터를 분석하는 중입니다...");
    }
  };

  const uploadAndAnalyzeAudio = async (blob: Blob) => {
    const formData = new FormData();
    formData.append('audio', blob, 'recording.webm');

    try {
      const response = await fetch('/api/stt', {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) throw new Error("STT 서버 응답에 실패했습니다.");

      const result = await response.json();
      if (result.error) throw new Error(result.error);

      // Extract transcription and structured data
      const transcription = result.transcription || "";
      const data = result.structured_data || {};

      // Fill in fields automatically
      if (data.business_type) {
        setBusinessType(data.business_type);
      }
      if (data.crop_name) {
        setCropName(data.crop_name);
      }
      if (data.crop_variety) {
        setCropVariety(data.crop_variety);
      }
      if (data.business_type === "NURSERY" && data.nursery_stage) {
        setStage(data.nursery_stage);
      } else if (data.business_type === "ORGANIC_YUJA" && data.growth_stage) {
        setStage(data.growth_stage);
      }
      if (data.task_category) {
        setTaskCategory(data.task_category);
      }
      if (data.materials_used !== undefined) {
        setMaterialsUsed(data.materials_used || "");
      }
      if (data.input_amount) {
        setInputAmount(data.input_amount);
      }
      if (data.labor_count) {
        setLaborCount(data.labor_count);
      }
      if (data.weather) {
        setWeather(data.weather);
      }
      if (data.pest_disease_tags) {
        setSelectedPests(data.pest_disease_tags);
      }
      if (data.task_detail) {
        setTaskDetail(data.task_detail);
      } else {
        setTaskDetail(transcription);
      }

      triggerToast("분석 완료", "음성 내용을 바탕으로 일지 필드가 자동 완성되었습니다!");
    } catch (err: any) {
      console.error("STT analysis failed:", err);
      triggerToast("분석 실패", err.message || "음성 인식 처리 도중 오류가 발생했습니다.");
    }
  };

  // Toggle STT Trigger
  const triggerSTT = () => {
    if (isRecording) {
      stopRecording();
    } else {
      startRecording();
    }
  };

  // Submit Final Farming Log
  // Submit Final Farming Log
  const submitLog = async () => {
    const logData = {
      date,
      business_type: businessType,
      crop_name: cropName,
      crop_variety: cropVariety,
      growth_stage: businessType === "ORGANIC_YUJA" ? stage : null,
      nursery_stage: businessType === "NURSERY" ? stage : null,
      task_category: taskCategory as any,
      task_detail: taskDetail || `${cropName} ${TASK_CATEGORIES.find(t => t.id === taskCategory)?.name || ""} 작업을 수행함.`,
      materials_used: materialsUsed || null,
      input_amount: inputAmount !== "자재 없음" ? inputAmount : null,
      labor_count: laborCount,
      weather: weather || null,
      pest_disease_tags: selectedPests.length > 0 ? selectedPests : null,
      greenhouse_id: "A동 주경작지",
      machinery_log: taskCategory === "T05" ? { mower_hours: 3 } : null,
      images: images.length > 0 ? images : null,
    };

    try {
      const response = await fetch('/api/logs', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(logData),
      });

      if (!response.ok) {
        const resErr = await response.json();
        throw new Error(resErr.error || '서버 연동 실패');
      }

      const result = await response.json();
      if (result.warning) {
        triggerToast("일지 저장 성공 (주의)", result.warning);
      } else {
        triggerToast("일지 저장 성공", "데이터베이스 및 구글 시트에 실시간 기록되었습니다.");
      }
    } catch (err: any) {
      console.warn("Supabase insert error, falling back to LocalStorage.");
      const existing = localStorage.getItem("farming_logs");
      const currentLogs = existing ? JSON.parse(existing) : [];
      const localLog = {
        id: currentLogs.length > 0 ? Math.max(...currentLogs.map((l: any) => l.id)) + 1 : 1,
        ...logData,
        created_at: new Date().toISOString()
      };
      localStorage.setItem("farming_logs", JSON.stringify([localLog, ...currentLogs]));
      triggerToast("일지 임시 저장", "로컬 저장소에 안전하게 임시 보존되었습니다.");
    }

    // Reset Parameters & return to step 0
    setCurrentStep(0);
    setBusinessType("ORGANIC_YUJA");
    setCropName("유자");
    setCropVariety("일반유자");
    setStage("과실비대기");
    setTaskCategory("T01");
    setMaterialsUsed("");
    setInputAmount("자재 없음");
    setLaborCount(1);
    setWeather("맑음");
    setSelectedPests([]);
    setImages([]);
    setTaskDetail("");
    setPestNavIndex(0);
  };

  // 3-Button Wizard Routing Action
  const handleWizardLeft = () => {
    switch (currentStep) {
      case 0: // date minus 1
        const prev = new Date(date);
        prev.setDate(prev.getDate() - 1);
        setDate(prev.toISOString().split("T")[0]);
        break;

      case 1: // toggle business
        setBusinessType(prev => prev === "ORGANIC_YUJA" ? "NURSERY" : "ORGANIC_YUJA");
        break;

      case 2: // prev crop
        const prevCIdx = CROP_OPTIONS.indexOf(cropName);
        setCropName(CROP_OPTIONS[prevCIdx <= 0 ? CROP_OPTIONS.length - 1 : prevCIdx - 1]);
        break;

      case 3: // prev variety
        const varieties = MOCK_CROPS_VARIETY[cropName] || [];
        const prevVIdx = varieties.indexOf(cropVariety);
        setCropVariety(varieties[prevVIdx <= 0 ? varieties.length - 1 : prevVIdx - 1]);
        break;

      case 4: // prev stage
        const stages = businessType === "NURSERY" ? NURSERY_STAGE_OPTIONS : GROWTH_STAGE_OPTIONS;
        const prevSIdx = stages.indexOf(stage);
        setStage(stages[prevSIdx <= 0 ? stages.length - 1 : prevSIdx - 1]);
        break;

      case 5: // prev task
        const prevTIdx = TASK_CATEGORIES.findIndex(t => t.id === taskCategory);
        setTaskCategory(TASK_CATEGORIES[prevTIdx <= 0 ? TASK_CATEGORIES.length - 1 : prevTIdx - 1].id);
        break;

      case 6: // prev material
        const prevMIdx = MATERIALS_OPTIONS.indexOf(materialsUsed || "자재 없음");
        const nextMat = MATERIALS_OPTIONS[prevMIdx <= 0 ? MATERIALS_OPTIONS.length - 1 : prevMIdx - 1];
        setMaterialsUsed(nextMat === "자재 없음" ? "" : nextMat);
        setInputAmount(nextMat === "자재 없음" ? "자재 없음" : AMOUNT_OPTIONS[2]);
        break;

      case 7: // prev amount
        const prevAIdx = AMOUNT_OPTIONS.indexOf(inputAmount);
        setInputAmount(AMOUNT_OPTIONS[prevAIdx <= 0 ? AMOUNT_OPTIONS.length - 1 : prevAIdx - 1]);
        break;

      case 8: // sub labor
        setLaborCount(prev => prev <= 1 ? 10 : prev - 1);
        break;

      case 9: // prev weather
        const prevWeIdx = WEATHER_OPTIONS.indexOf(weather);
        setWeather(WEATHER_OPTIONS[prevWeIdx <= 0 ? WEATHER_OPTIONS.length - 1 : prevWeIdx - 1]);
        break;

      case 10: // prev pest item
        setPestNavIndex(prev => prev <= 0 ? PEST_DISEASE_TAGS.length - 1 : prev - 1);
        break;

      case 11: // back to pest
        setCurrentStep(10);
        break;

      case 12: // back to images
        setCurrentStep(11);
        break;

      case 13: // back to voice memo
        setCurrentStep(12);
        break;
    }
  };

  const handleWizardRight = () => {
    switch (currentStep) {
      case 0: // date plus 1
        const next = new Date(date);
        next.setDate(next.getDate() + 1);
        setDate(next.toISOString().split("T")[0]);
        break;

      case 1: // toggle business
        setBusinessType(prev => prev === "ORGANIC_YUJA" ? "NURSERY" : "ORGANIC_YUJA");
        break;

      case 2: // next crop
        const nextCIdx = CROP_OPTIONS.indexOf(cropName);
        setCropName(CROP_OPTIONS[nextCIdx >= CROP_OPTIONS.length - 1 ? 0 : nextCIdx + 1]);
        break;

      case 3: // next variety
        const varieties = MOCK_CROPS_VARIETY[cropName] || [];
        const nextVIdx = varieties.indexOf(cropVariety);
        setCropVariety(varieties[nextVIdx >= varieties.length - 1 ? 0 : nextVIdx + 1]);
        break;

      case 4: // next stage
        const stages = businessType === "NURSERY" ? NURSERY_STAGE_OPTIONS : GROWTH_STAGE_OPTIONS;
        const nextSIdx = stages.indexOf(stage);
        setStage(stages[nextSIdx >= stages.length - 1 ? 0 : nextSIdx + 1]);
        break;

      case 5: // next task
        const nextTIdx = TASK_CATEGORIES.findIndex(t => t.id === taskCategory);
        setTaskCategory(TASK_CATEGORIES[nextTIdx >= TASK_CATEGORIES.length - 1 ? 0 : nextTIdx + 1].id);
        break;

      case 6: // next material
        const nextMIdx = MATERIALS_OPTIONS.indexOf(materialsUsed || "자재 없음");
        const nextMat = MATERIALS_OPTIONS[nextMIdx >= MATERIALS_OPTIONS.length - 1 ? 0 : nextMIdx + 1];
        setMaterialsUsed(nextMat === "자재 없음" ? "" : nextMat);
        setInputAmount(nextMat === "자재 없음" ? "자재 없음" : AMOUNT_OPTIONS[2]);
        break;

      case 7: // next amount
        const nextAIdx = AMOUNT_OPTIONS.indexOf(inputAmount);
        setInputAmount(AMOUNT_OPTIONS[nextAIdx >= AMOUNT_OPTIONS.length - 1 ? 0 : nextAIdx + 1]);
        break;

      case 8: // add labor
        setLaborCount(prev => prev >= 10 ? 1 : prev + 1);
        break;

      case 9: // next weather
        const nextWeIdx = WEATHER_OPTIONS.indexOf(weather);
        setWeather(WEATHER_OPTIONS[nextWeIdx >= WEATHER_OPTIONS.length - 1 ? 0 : nextWeIdx + 1]);
        break;

      case 10: // next pest (navigate to images if on final item)
        if (pestNavIndex >= PEST_DISEASE_TAGS.length - 1) {
          setPestNavIndex(0);
          setCurrentStep(11);
        } else {
          setPestNavIndex(prev => prev + 1);
        }
        break;

      case 11: // next to stt
        setCurrentStep(12);
        break;

      case 12: // next to final review
        setCurrentStep(13);
        break;

      case 13: // final save
        submitLog();
        break;
    }
  };

  const handleWizardCenter = () => {
    if (currentStep === 10) {
      const pestId = PEST_DISEASE_TAGS[pestNavIndex].id;
      setSelectedPests(prev =>
        prev.includes(pestId) ? prev.filter(id => id !== pestId) : [...prev, pestId]
      );
    } else if (currentStep === 11) {
      fileInputRef.current?.click();
    } else if (currentStep === 12) {
      triggerSTT();
    } else if (currentStep === 13) {
      setSidebarOpen(true); // 수정하려면 목록에서 해당 단계로 바로 이동
    } else {
      if (currentStep === 6 && !materialsUsed) {
        setInputAmount("자재 없음");
        triggerToast("투입량 단계 건너뜀", "자재를 선택하지 않아 투입량 입력 없이 다음 단계로 이동합니다.");
        setCurrentStep(8);
      } else {
        setCurrentStep(prev => prev + 1);
      }
    }
  };

  // Pre-generate carousel lists based on step
  const getCarouselOptions = () => {
    switch (currentStep) {
      case 0:
        const centerDate = new Date(date || new Date());
        return Array.from({ length: 7 }, (_, i) => {
          const d = new Date(centerDate);
          d.setDate(d.getDate() + (i - 3));
          const dStr = d.toISOString().split("T")[0];
          return { id: dStr, name: dStr === new Date().toISOString().split("T")[0] ? "오늘" : dStr.substring(5) };
        });
      case 1:
        return [
          { id: "ORGANIC_YUJA", name: "유기농 유자" },
          { id: "NURSERY", name: "유자 묘목" }
        ];
      case 2:
        return CROP_OPTIONS.map(c => ({ id: c, name: c }));
      case 3:
        return (MOCK_CROPS_VARIETY[cropName] || []).map(v => ({ id: v, name: v }));
      case 4:
        const stageList = businessType === "NURSERY" ? NURSERY_STAGE_OPTIONS : GROWTH_STAGE_OPTIONS;
        return stageList.map(s => ({ id: s, name: s }));
      case 5:
        return TASK_CATEGORIES.map(t => ({ id: t.id, name: t.name }));
      case 6:
        return MATERIALS_OPTIONS.map(m => ({ id: m === "자재 없음" ? "" : m, name: m }));
      case 7:
        return AMOUNT_OPTIONS.map(a => ({ id: a, name: a }));
      case 8:
        return Array.from({ length: 8 }, (_, i) => ({ id: String(i + 1), name: `${i + 1}명` }));
      case 9:
        return WEATHER_OPTIONS.map(w => ({ id: w, name: w }));
      case 10:
        return PEST_DISEASE_TAGS.map(p => ({ id: p.id, name: p.name, isPest: true }));
      default:
        return [];
    }
  };

  // Find index of active pill in carousel to trigger automatic scrolling
  const getActiveCarouselIndex = () => {
    const list = getCarouselOptions();
    if (currentStep === 10) return pestNavIndex;
    if (currentStep === 0) return 3; // Center element (current date)
    if (currentStep === 8) return list.findIndex(o => o.id === String(laborCount));
    
    let activeVal = "";
    switch (currentStep) {
      case 1: activeVal = businessType; break;
      case 2: activeVal = cropName; break;
      case 3: activeVal = cropVariety; break;
      case 4: activeVal = stage; break;
      case 5: activeVal = taskCategory; break;
      case 6: activeVal = materialsUsed; break;
      case 7: activeVal = inputAmount; break;
      case 9: activeVal = weather; break;
    }
    return list.findIndex(o => o.id === activeVal);
  };

  const handleCarouselSelect = (val: string, isPest = false) => {
    if (isPest) {
      setSelectedPests(prev =>
        prev.includes(val) ? prev.filter(id => id !== val) : [...prev, val]
      );
      return;
    }

    switch (currentStep) {
      case 0: setDate(val); break;
      case 1:
        setBusinessType(val as any);
        setCropName("유자");
        break;
      case 2: setCropName(val); break;
      case 3: setCropVariety(val); break;
      case 4: setStage(val); break;
      case 5: setTaskCategory(val); break;
      case 6:
        setMaterialsUsed(val);
        setInputAmount(val ? AMOUNT_OPTIONS[2] : "자재 없음");
        break;
      case 7: setInputAmount(val); break;
      case 8: setLaborCount(parseInt(val) || 1); break;
      case 9: setWeather(val); break;
    }
  };

  // Helper config for central displaying
  const getStepConfig = () => {
    switch (currentStep) {
      case 0:
        return {
          title: "1단계: 작업 일자",
          instruction: "오늘의 작업 날짜가 맞나요?",
          display: date,
          sub: "좌우 버튼으로 날짜를 변경하세요",
          icon: Calendar,
          leftText: "하루 전",
          centerText: "날짜 선택 완료",
          rightText: "하루 뒤",
          iconColor: "text-brand-yellow"
        };
      case 1:
        return {
          title: "2단계: 사업 부문",
          instruction: "어느 사업 일지인가요?",
          display: businessType === "ORGANIC_YUJA" ? "유기농 유자" : "유자 묘목",
          sub: "",
          icon: businessType === "ORGANIC_YUJA" ? Citrus : Sprout,
          leftText: "묘목 부문",
          centerText: "부문 확정",
          rightText: "유기농 유자",
          iconColor: "text-emerald-400"
        };
      case 2:
        return {
          title: "3단계: 작물 품목",
          instruction: "대상 품목을 선택하십시오",
          display: cropName,
          sub: "",
          icon: Leaf,
          leftText: "이전 품목",
          centerText: "품목 선택 완료",
          rightText: "다음 품목",
          iconColor: "text-emerald-500"
        };
      case 3:
        return {
          title: "4단계: 작물 품종",
          instruction: `[${cropName}]의 세부 품종을 골라주세요`,
          display: cropVariety,
          sub: "",
          icon: Citrus,
          leftText: "이전 품종",
          centerText: "품종 선택 완료",
          rightText: "다음 품종",
          iconColor: "text-amber-400"
        };
      case 4:
        return {
          title: businessType === "NURSERY" ? "5단계: 묘목 연차" : "5단계: 생육 단계",
          instruction: businessType === "NURSERY" ? "몇 년차 묘목장인가요?" : "현재 유자나무의 생육 상태는?",
          display: stage,
          sub: "",
          icon: businessType === "NURSERY" ? Sprout : Activity,
          leftText: "이전 단계",
          centerText: "단계 선택 완료",
          rightText: "다음 단계",
          iconColor: "text-brand-yellow"
        };
      case 5:
        const tInfo = TASK_CATEGORIES.find(t => t.id === taskCategory)!;
        return {
          title: "6단계: 작업 카테고리",
          instruction: "오늘 하신 농작업은?",
          display: tInfo.name,
          sub: `코드: ${tInfo.id}`,
          icon: tInfo.icon,
          leftText: "이전 작업",
          centerText: "작업 선택 완료",
          rightText: "다음 작업",
          iconColor: "text-brand-yellow"
        };
      case 6:
        return {
          title: "7단계: 친환경 투입 자재",
          instruction: "사용한 자재를 골라주세요",
          display: materialsUsed ? materialsUsed : "자재 투입 없음",
          sub: "",
          icon: Package,
          leftText: "이전 자재",
          centerText: "자재 선택 완료",
          rightText: "다음 자재",
          iconColor: "text-emerald-400"
        };
      case 7:
        return {
          title: "8단계: 자재 투입량",
          instruction: `[${materialsUsed}]의 투입량은 얼마입니까?`,
          display: inputAmount,
          sub: "",
          icon: Scaling,
          leftText: "양 줄이기",
          centerText: "투입량 확정",
          rightText: "양 늘리기",
          iconColor: "text-amber-400"
        };
      case 8:
        return {
          title: "9단계: 투입 노동력",
          instruction: "몇 명이서 함께 작업하셨습니까?",
          display: `${laborCount} 명`,
          sub: "",
          icon: Users,
          leftText: "1명 빼기",
          centerText: "인원 선택 완료",
          rightText: "1명 더하기",
          iconColor: "text-blue-400"
        };
      case 9:
        return {
          title: "10단계: 오늘 날씨",
          instruction: "오늘 하늘의 날씨는 어떤가요?",
          display: weather,
          sub: "",
          icon: CloudSun,
          leftText: "다른 날씨",
          centerText: "날씨 완료",
          rightText: "다른 날씨",
          iconColor: "text-orange-400"
        };
      case 10:
        const currentPest = PEST_DISEASE_TAGS[pestNavIndex];
        const isDet = selectedPests.includes(currentPest.id);
        return {
          title: "11단계: 병해충 감지",
          instruction: `[${pestNavIndex + 1} / 6] 감지 여부를 알려주세요`,
          display: `${currentPest.name} (${currentPest.id})`,
          sub: isDet ? "🚨 발견됨" : "정상 (발견 안 됨)",
          icon: Bug,
          leftText: "다른 병해충",
          centerText: isDet ? "발견 취소 🔄" : "발견 등록 🔄",
          rightText: "다음 (완료) ▶",
          iconColor: "text-rose-500"
        };
      case 11:
        return {
          title: "12단계: 현장 사진 첨부",
          instruction: "스마트폰 카메라로 사진을 찍어보세요",
          display: `추가된 사진: ${images.length}장`,
          sub: "가운데 버튼을 누르면 사진이 추가됩니다",
          icon: Camera,
          leftText: "이전 단계",
          centerText: "📷 사진 추가",
          rightText: "다음 단계 ▶",
          iconColor: "text-blue-500"
        };
      case 12:
        return {
          title: "13단계: 목소리 영농일지 기록",
          instruction: "마이크를 누르거나 음성 기록을 요청하세요",
          display: taskDetail ? "일지 요약 완료" : "음성 녹음 대기",
          sub: taskDetail ? taskDetail : "눌러서 오늘 한 일 요약을 말씀해 보세요",
          icon: Mic,
          leftText: "이전 단계",
          centerText: "🎙️ 말씀하기 (STT)",
          rightText: "다음 (확인) ▶",
          iconColor: "text-[#3182F6]"
        };
      case 13:
        return {
          title: "최종 단계: 입력 내용 확인",
          instruction: "아래 요약을 확인하고 전송해 주세요",
          display: "제출 준비 완료",
          sub: "잘못된 항목이 있으면 가운데 버튼으로 단계 목록을 열어 수정하세요",
          icon: Check,
          leftText: "이전 단계",
          centerText: "✏️ 단계 수정",
          rightText: "💾 최종 전송",
          iconColor: "text-emerald-500"
        };
      default:
        return {
          title: "",
          instruction: "",
          display: "",
          sub: "",
          icon: Calendar,
          leftText: "",
          centerText: "",
          rightText: "",
          iconColor: ""
        };
    }
  };

  const config = getStepConfig();
  const IconComponent = config.icon;

  const stepNames = [
    "1. 작업 일자",
    "2. 사업 부문",
    "3. 작물 품목",
    "4. 작물 품종",
    "5. 생육 단계",
    "6. 작업 유형",
    "7. 투입 자재",
    "8. 자재 투입량",
    "9. 투입 인원",
    "10. 오늘 날씨",
    "11. 병해충 감지",
    "12. 현장 사진",
    "13. 목소리 일지",
    "14. 최종 확인"
  ];

  if (businessType === "NURSERY") {
    stepNames[4] = "5. 묘목 연차";
  }

  const carouselItems = getCarouselOptions();

  return (
    <div className="flex-1 flex justify-center py-6 px-4 bg-[#F2F4F6] min-h-screen">
      {/* Toast popup */}
      {toast.show && (
        <div className="fixed bottom-6 right-6 z-50 bg-[#191F28] border border-[#191F28]/10 text-white px-5 py-4 rounded-[24px] flex items-center space-x-3 shadow-[0_12px_40px_rgba(0,0,0,0.15)] transition-all">
          <div className="w-6 h-6 bg-[#3182F6] rounded-full flex items-center justify-center text-white">
            <Check className="w-4 h-4 stroke-[3]" />
          </div>
          <div>
            <h4 className="text-xs font-bold text-white">{toast.title}</h4>
            <p className="text-[10px] text-slate-400">{toast.message}</p>
          </div>
        </div>
      )}

      {/* Mobile Container Simulation Frame (White/Silver Premium Bezel) */}
      <div className="w-full max-w-md bg-[#F2F4F6] border border-[#E5E8EB] rounded-[3.5rem] shadow-[0_20px_50px_rgba(0,0,0,0.05)] p-4 relative overflow-hidden flex flex-col ring-8 ring-white">
        
        {/* Header Status Bar */}
        <div className="flex justify-between items-center px-6 py-2 text-[10px] text-[#4E5968] font-bold tracking-wider">
          <span>{timeStr}</span>
          <div className="w-20 h-4 bg-white rounded-full absolute left-1/2 -translate-x-1/2 top-2 border border-[#E5E8EB]/55"></div>
          <div className="flex items-center space-x-1.5">
            <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
            <span className="text-[8px] text-[#8B95A1]">PWA</span>
          </div>
        </div>

        {/* Action Header */}
        <div className="flex items-center justify-between px-4 pt-1.5 pb-2.5 border-b border-[#E5E8EB] bg-white rounded-t-[20px]">
          <button
            type="button"
            onClick={() => setSidebarOpen(prev => !prev)}
            className="px-2.5 py-1.5 bg-[#F2F4F6] border-none text-[#4E5968] hover:text-[#191F28] rounded-[12px] flex items-center text-[10px] font-bold active:scale-95 transition"
          >
            <Menu className="w-3.5 h-3.5 mr-1 text-[#3182F6]" />
            <span>{sidebarOpen ? "목록 닫기" : "목록 열기"}</span>
          </button>
          <span className="text-xs font-extrabold text-[#191F28] tracking-tight">현장 영농기록</span>
          <Citrus className="w-4 h-4 text-amber-500" />
        </div>

        {/* Scrollable Wizard Interface (Overlay Sidebar Wizard Style) */}
        <div className="flex-1 flex relative overflow-hidden bg-white rounded-b-[20px]" style={{ maxHeight: "680px", minHeight: "540px" }}>
          
          {/* Left Column Sidebar: Absolute Slide-over */}
          <div
            ref={stepsListRef}
            className={`absolute left-0 top-0 h-full w-[48%] bg-white border-r border-[#E5E8EB] overflow-y-auto no-scrollbar py-4 px-2.5 flex flex-col space-y-1 select-none z-30 transition-transform duration-300 transform shadow-[4px_0_24px_rgba(0,0,0,0.02)] ${
              sidebarOpen ? "translate-x-0" : "-translate-x-full"
            }`}
          >
            {stepNames.map((name, idx) => {
              const isActive = currentStep === idx;
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => jumpToStep(idx)}
                  className={`w-full text-left py-2.5 px-2.5 rounded-[12px] border text-[10px] transition-all flex items-center justify-between focus:outline-none ${
                    isActive
                      ? "bg-[#E8F3FF] text-[#3182F6] font-bold border-transparent"
                      : "text-[#4E5968] hover:text-[#191F28] hover:bg-[#F2F4F6] border-transparent"
                  }`}
                >
                  <span className="truncate pr-0.5">{name}</span>
                  {idx < currentStep && (
                    <Check className="w-2.5 h-2.5 text-[#3182F6] stroke-[3] flex-shrink-0" />
                  )}
                </button>
              );
            })}
          </div>

          {/* Dim Overlay Mask when sidebar is open */}
          <div
            onClick={() => setSidebarOpen(false)}
            className={`absolute inset-0 bg-[#191F28]/35 z-20 backdrop-blur-[2px] transition-opacity duration-300 ${
              sidebarOpen ? "block" : "hidden"
            }`}
          ></div>

          {/* Right Column: Control Card (Full width for overlay) */}
          <div className="flex-1 flex flex-col justify-between px-5 py-5 w-full z-10 bg-white">
            
            {/* Mini Progress Bar */}
            <div className="space-y-2">
              <div className="flex justify-between items-center text-xs text-[#4E5968] font-bold uppercase tracking-wider">
                <span className="text-[#191F28] font-extrabold">{config.title}</span>
                <span className="text-[#8B95A1] font-semibold">{currentStep + 1} / {TOTAL_STEPS}</span>
              </div>
              <div className="w-full bg-[#F2F4F6] h-2 rounded-full overflow-hidden">
                <div
                  className="bg-[#3182F6] h-full transition-all duration-300 rounded-full"
                  style={{ width: `${((currentStep + 1) / TOTAL_STEPS) * 100}%` }}
                ></div>
              </div>
            </div>

            {/* Horizontal Scroll view carousel for current step items */}
            {currentStep < 11 && currentStep !== 0 && (
              <div className="w-full mt-3">
                <p className="text-xs text-[#4E5968] font-semibold mb-1.5">
                  {currentStep === 10 ? "병해충 선택 (다중 터치)" : "세부 옵션을 선택하세요 (슬라이드 가능)"}
                </p>
                <div
                  ref={horizontalScrollRef}
                  className="w-full overflow-x-auto no-scrollbar flex space-x-2 py-2 px-1 whitespace-nowrap scroll-smooth"
                >
                  {carouselItems.map((opt: any, i) => {
                    const isSelected = opt.isPest
                      ? selectedPests.includes(opt.id)
                      : (currentStep === 8 ? opt.id === String(laborCount) : opt.id === (currentStep === 1 ? businessType : (currentStep === 2 ? cropName : (currentStep === 3 ? cropVariety : (currentStep === 4 ? stage : (currentStep === 5 ? taskCategory : (currentStep === 6 ? materialsUsed : (currentStep === 7 ? inputAmount : weather))))))));
                    
                    const activePillStyle = isSelected
                      ? "bg-[#3182F6] text-white border-none font-extrabold shadow-[0_4px_12px_rgba(49,130,246,0.15)]"
                      : "bg-[#F2F4F6] text-[#4E5968] border-none hover:bg-[#E5E8EB] font-semibold";

                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => handleCarouselSelect(opt.id, opt.isPest)}
                        className={`px-4 py-2 rounded-[12px] text-xs font-bold transition-all focus:outline-none ${activePillStyle}`}
                      >
                        {opt.name}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Central Values */}
            <div className={`flex-1 flex ${currentStep === 0 ? "flex-row items-center justify-between py-2 w-full min-h-[220px]" : "flex-col items-center justify-center text-center py-4 space-y-4"}`}>
              {currentStep === 0 ? (
                <>
                  {/* Left Column: Vertical Date Ruler */}
                  <div className="flex flex-col space-y-3.5 text-left w-[45%] border-r border-[#E5E8EB] pr-4 select-none justify-center h-full">
                    {(() => {
                      const datesList = [];
                      const centerDate = new Date(date || new Date());
                      for (let i = -3; i <= 3; i++) {
                        const d = new Date(centerDate);
                        d.setDate(d.getDate() + i);
                        datesList.push(d.toISOString().split("T")[0]);
                      }
                      return datesList.map(dStr => {
                        const isSelected = dStr === date;
                        return (
                          <div
                            key={dStr}
                            onClick={() => setDate(dStr)}
                            className={`py-0.5 transition-all duration-200 cursor-pointer ${
                              isSelected
                                ? "font-black text-slate-900 text-lg scale-110"
                                : "font-bold text-slate-400 text-sm opacity-60 hover:text-slate-600"
                            }`}
                          >
                            {dStr}
                          </div>
                        );
                      });
                    })()}
                  </div>

                  {/* Right Column: Calendar Card & Instructions */}
                  <div className="flex flex-col items-center justify-center text-center w-[55%] pl-4 space-y-3.5">
                    <div className="w-16 h-16 rounded-[22px] bg-[#E8F3FF] flex items-center justify-center text-[#3182F6] shadow-sm mb-1">
                      <Calendar className="w-8 h-8 stroke-[2.5] text-amber-500" />
                    </div>
                    <div className="space-y-1">
                      <p className="text-[11px] text-[#8B95A1] font-bold">오늘의 작업 날짜가 맞나요?</p>
                      <h2 className="text-2xl font-black text-[#191F28] tracking-tight leading-snug">{date}</h2>
                      <p className="text-[10px] text-[#3182F6] font-bold">좌우 버튼으로 날짜를 변경하세요</p>
                    </div>
                  </div>
                </>
              ) : (
                <>
                  <div className="w-16 h-16 rounded-[22px] bg-[#E8F3FF] flex items-center justify-center text-[#3182F6] shadow-sm mb-1">
                    <IconComponent className={`w-8 h-8 stroke-[2.5] ${config.iconColor}`} />
                  </div>

                  <div className="space-y-1.5">
                    <p className="text-sm text-[#8B95A1] font-bold tracking-tight">{config.instruction}</p>
                    <h2 className="text-3xl font-black text-[#191F28] tracking-tight leading-snug">{config.display}</h2>
                    {config.sub && (
                      <p className="text-xs text-[#3182F6] font-semibold max-w-[220px] block mx-auto">{config.sub}</p>
                    )}
                  </div>
                </>
              )}

              {/* Extra visual lists (Photos preview, STT waveform) */}
              {currentStep === 11 && images.length > 0 && (
                <div className="w-full max-w-[200px] grid grid-cols-4 gap-1.5 mt-2">
                  {images.map((img, idx) => (
                    <div key={idx} className="relative aspect-square rounded-[12px] overflow-hidden border border-[#E5E8EB]">
                      <img src={img} className="w-full h-full object-cover" alt="prev" />
                      <button
                        type="button"
                        onClick={() => removeImage(idx)}
                        className="absolute top-0.5 right-0.5 w-4 h-4 bg-slate-950/80 rounded-full flex items-center justify-center text-rose-400 border border-slate-800"
                      >
                        <X className="w-2.5 h-2.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {currentStep === 12 && isRecording && (
                <div className="bg-[#E8F3FF] border border-[#3182F6]/10 rounded-[16px] p-3 flex items-center justify-center space-x-1.5 mt-2 w-full max-w-[200px]">
                  <div className="w-1.5 h-5 bg-[#3182F6] rounded-full wave-bar"></div>
                  <div className="w-1.5 h-5 bg-[#3182F6] rounded-full wave-bar"></div>
                  <div className="w-1.5 h-5 bg-[#3182F6] rounded-full wave-bar"></div>
                  <span className="text-xs text-[#3182F6] font-bold ml-1">인식 중...</span>
                </div>
              )}

              {currentStep === 13 && (
                <div className="w-full max-w-[260px] text-left bg-[#F9FAFB] border border-[#E5E8EB] rounded-[16px] divide-y divide-[#E5E8EB] mt-1">
                  {[
                    { label: "일자", value: date },
                    { label: "구분", value: businessType === "ORGANIC_YUJA" ? "유기농 유자" : "유자 묘목" },
                    { label: "작물/품종", value: `${cropName} · ${cropVariety}` },
                    { label: businessType === "NURSERY" ? "묘목 연차" : "생육 단계", value: stage },
                    { label: "작업", value: TASK_CATEGORIES.find(t => t.id === taskCategory)?.name || taskCategory },
                    { label: "투입 자재", value: materialsUsed ? `${materialsUsed} (${inputAmount})` : "없음" },
                    { label: "인원 / 날씨", value: `${laborCount}명 · ${weather}` },
                    {
                      label: "병해충",
                      value:
                        selectedPests.length > 0
                          ? selectedPests.map(id => PEST_DISEASE_TAGS.find(p => p.id === id)?.name || id).join(", ")
                          : "발견 없음"
                    },
                    { label: "사진 / 음성", value: `사진 ${images.length}장 · 음성기록 ${taskDetail ? "있음" : "없음"}` }
                  ].map((row) => (
                    <div key={row.label} className="flex items-start justify-between px-3.5 py-2.5 gap-3">
                      <span className="text-[10px] font-bold text-[#8B95A1] whitespace-nowrap pt-0.5">{row.label}</span>
                      <span className="text-[11px] font-bold text-[#191F28] text-right">{row.value}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Actions (3 Buttons) */}
            <div className="space-y-3 pt-4 border-t border-[#E5E8EB]">
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={handleWizardLeft}
                  className="py-4 bg-[#F2F4F6] text-[#4E5968] rounded-[20px] text-sm font-extrabold hover:bg-[#E5E8EB] transition active:scale-95 flex flex-col items-center justify-center border-none"
                >
                  <ChevronLeft className="w-5 h-5 mb-0.5 text-[#4E5968]" />
                  <span>{config.leftText}</span>
                </button>
                
                <button
                  type="button"
                  onClick={handleWizardCenter}
                  className={`py-4 rounded-[20px] text-sm font-black transition active:scale-95 flex flex-col items-center justify-center border-none ${
                    currentStep === 12
                      ? "bg-[#E8F3FF] text-[#3182F6] hover:bg-[#D4E8FF]"
                      : currentStep === 13
                      ? "bg-[#F2F4F6] text-[#4E5968] hover:bg-[#E5E8EB]"
                      : "bg-[#3182F6] text-white hover:bg-[#1B64DA] shadow-[0_8px_16px_rgba(49,130,246,0.15)]"
                  }`}
                >
                  {currentStep === 11 ? (
                    <Camera className="w-5 h-5 mb-0.5" />
                  ) : currentStep === 12 ? (
                    <Mic className="w-5 h-5 mb-0.5" />
                  ) : currentStep === 13 ? (
                    <Menu className="w-5 h-5 mb-0.5" />
                  ) : (
                    <Check className="w-5 h-5 mb-0.5 stroke-[2.5]" />
                  )}
                  <span>{config.centerText}</span>
                </button>

                <button
                  type="button"
                  onClick={handleWizardRight}
                  className={`py-4 rounded-[20px] text-sm font-extrabold hover:opacity-95 transition active:scale-95 flex flex-col items-center justify-center border-none ${
                    currentStep === 13
                      ? "bg-gradient-to-tr from-[#3182F6] to-[#1B64DA] text-white shadow-[0_8px_16px_rgba(49,130,246,0.15)]"
                      : "bg-[#F2F4F6] text-[#4E5968] hover:bg-[#E5E8EB]"
                  }`}
                >
                  {currentStep === 13 ? (
                    <Send className="w-5 h-5 mb-0.5" />
                  ) : (
                    <ChevronRight className="w-5 h-5 mb-0.5" />
                  )}
                  <span>{config.rightText}</span>
                </button>
              </div>
              
              <input
                type="file"
                multiple
                accept="image/*"
                ref={fileInputRef}
                onChange={handleFileChange}
                className="hidden"
              />
            </div>
          </div>
        </div>

        {/* Mobile Indicator Bar */}
        <div className="w-32 h-1 bg-slate-300 rounded-full mx-auto my-1.5"></div>
      </div>
    </div>
  );
}
