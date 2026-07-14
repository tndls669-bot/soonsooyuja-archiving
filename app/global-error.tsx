'use client';

import { useEffect } from 'react';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('Global error captured:', error);
  }, [error]);

  return (
    <html>
      <body className="flex flex-col items-center justify-center min-h-screen bg-slate-950 text-slate-100 p-6 text-center font-sans">
        <div className="bg-slate-900 border border-slate-800 p-8 rounded-[32px] max-w-md w-full shadow-2xl space-y-5">
          <div className="w-12 h-12 bg-rose-500/10 text-rose-500 rounded-full flex items-center justify-center mx-auto text-xl font-bold">
            🚨
          </div>
          <h2 className="text-xl font-black text-rose-500">시스템 복구 모드</h2>
          <p className="text-slate-400 text-xs font-semibold leading-relaxed">
            전역 애플리케이션 수준에서 복구 불가능한 에러가 감지되었습니다.
          </p>
          <div className="pt-2">
            <button
              onClick={() => reset()}
              className="w-full py-3 bg-[#3182F6] hover:bg-[#1B64DA] text-white rounded-2xl text-xs font-bold transition active:scale-95 border-none cursor-pointer"
            >
              애플리케이션 재시작
            </button>
          </div>
        </div>
      </body>
    </html>
  );
}
