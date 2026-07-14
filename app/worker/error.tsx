'use client';

import { useEffect } from 'react';

export default function WorkerError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('Worker segment error captured:', error);
  }, [error]);

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-slate-950 text-slate-100 p-6 text-center">
      <div className="bg-slate-900 border border-slate-800 p-8 rounded-[32px] max-w-md w-full shadow-2xl space-y-5">
        <div className="w-12 h-12 bg-rose-500/10 text-rose-500 rounded-full flex items-center justify-center mx-auto text-xl font-bold">
          ✍️
        </div>
        <h2 className="text-xl font-black text-rose-500">작업자 환경 로드 오류</h2>
        <p className="text-slate-400 text-xs font-semibold leading-relaxed">
          영농일지 작성 마법사 페이지에 로드 오류가 발생했습니다.<br />
          다시 시도해 주시기 바랍니다.
        </p>
        <div className="pt-2">
          <button
            onClick={() => reset()}
            className="w-full py-3 bg-[#3182F6] hover:bg-[#1B64DA] text-white rounded-2xl text-xs font-bold transition active:scale-95 border-none cursor-pointer"
          >
            일지 페이지 다시 시도
          </button>
        </div>
      </div>
    </div>
  );
}
