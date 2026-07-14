import Link from "next/link";
import { User, Monitor, Citrus, ArrowRight } from "lucide-react";

export default function Home() {
  return (
    <main className="flex-1 flex flex-col items-center justify-center p-6 bg-[#F2F4F6] min-h-screen relative overflow-hidden font-sans">
      {/* Toss Style Subtle Light Circles */}
      <div className="absolute top-[-10%] left-[-10%] w-[50vw] h-[50vw] bg-[#3182F6]/5 rounded-full blur-[120px] pointer-events-none"></div>
      <div className="absolute bottom-[-10%] right-[-10%] w-[50vw] h-[50vw] bg-[#E8F3FF]/40 rounded-full blur-[140px] pointer-events-none"></div>

      <div className="max-w-md w-full space-y-6 z-10">
        {/* Toss Style Brand Card */}
        <div className="bg-white rounded-[32px] p-8 shadow-[0_8px_30px_rgb(0,0,0,0.015)] border border-[#E5E8EB] flex flex-col items-center text-center space-y-4">
          <div className="w-20 h-20 rounded-[24px] bg-[#FFF9E6] flex items-center justify-center shadow-sm">
            <Citrus className="w-11 h-11 text-amber-500 stroke-[2.5]" />
          </div>
          <div>
            <h1 className="text-3xl font-extrabold tracking-tight text-[#191F28] leading-none">순수유자</h1>
            <p className="text-base text-[#4E5968] font-semibold mt-2.5">영농 아카이빙 & 실시간 관제 시스템</p>
          </div>
          <p className="text-sm text-[#8B95A1] leading-relaxed max-w-sm pt-1 border-t border-[#F2F4F6]">
            친환경 농가 '순수유자'의 작업 기록과 실시간 환경 관제를 시작합니다. 원하시는 모드를 선택해 주세요.
          </p>
        </div>

        {/* Gateway Menu Cards */}
        <div className="space-y-4">
          {/* Worker Gateway Card */}
          <Link
            href="/worker"
            className="flex items-center justify-between p-7 bg-white hover:bg-slate-50 border border-[#E5E8EB] hover:border-[#3182F6]/30 rounded-[32px] transition-all duration-300 group shadow-[0_8px_24px_rgba(0,0,0,0.01)] hover:shadow-[0_12px_32px_rgba(49,130,246,0.04)] active:scale-[0.98]"
          >
            <div className="flex items-center space-x-5">
              <div className="w-14 h-14 bg-[#E8F3FF] text-[#3182F6] rounded-[20px] flex items-center justify-center group-hover:bg-[#3182F6] group-hover:text-white transition-all duration-300">
                <User className="w-7 h-7" />
              </div>
              <div className="text-left">
                <h3 className="font-extrabold text-[#191F28] text-xl group-hover:text-[#3182F6] transition-colors">작업자 영농일지 입력</h3>
                <p className="text-sm text-[#8B95A1] mt-1 font-medium">농작업 내용·자재·인원·날씨를 단계별로 기록</p>
              </div>
            </div>
            <ArrowRight className="w-6 h-6 text-[#8B95A1] group-hover:text-[#3182F6] group-hover:translate-x-1 transition-all" />
          </Link>

          {/* Admin Gateway Card */}
          <Link
            href="/admin"
            className="flex items-center justify-between p-7 bg-white hover:bg-slate-50 border border-[#E5E8EB] hover:border-[#3182F6]/30 rounded-[32px] transition-all duration-300 group shadow-[0_8px_24px_rgba(0,0,0,0.01)] hover:shadow-[0_12px_32px_rgba(49,130,246,0.04)] active:scale-[0.98]"
          >
            <div className="flex items-center space-x-5">
              <div className="w-14 h-14 bg-[#E8F3FF] text-[#3182F6] rounded-[20px] flex items-center justify-center group-hover:bg-[#3182F6] group-hover:text-white transition-all duration-300">
                <Monitor className="w-7 h-7" />
              </div>
              <div className="text-left">
                <h3 className="font-extrabold text-[#191F28] text-xl group-hover:text-[#3182F6] transition-colors">관리자 관제 대시보드</h3>
                <p className="text-sm text-[#8B95A1] mt-1 font-medium">자재 통계, 노동력 추이 및 환경 센서 분석</p>
              </div>
            </div>
            <ArrowRight className="w-6 h-6 text-[#8B95A1] group-hover:text-[#3182F6] group-hover:translate-x-1 transition-all" />
          </Link>
        </div>
      </div>
    </main>
  );
}
