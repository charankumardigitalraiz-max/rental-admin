'use client';

import React from 'react';

interface TableLoaderProps {
  message?: string;
  className?: string;
}

export default function TableLoader({ message = 'Loading records...', className = '' }: TableLoaderProps) {
  return (
    <div
      className={`absolute inset-x-0 bottom-0 top-0 z-20 flex flex-col bg-white/70 backdrop-blur-[1px] animate-in fade-in duration-150 ${className}`}
    >
      {/* Slim indeterminate top progress bar */}
      <div className="h-[2.5px] w-full overflow-hidden bg-[#023526]/10">
        <div className="h-full w-1/3 rounded-full bg-[#023526] animate-[table-progress_1.1s_ease-in-out_infinite]" />
      </div>

      {/* Clean minimal centered spinner + label */}
      <div className="flex flex-1 flex-col items-center justify-center gap-2.5 py-10">
        <div className="relative h-7 w-7">
          <div className="absolute inset-0 rounded-full border-2 border-[#023526]/15" />
          <div className="absolute inset-0 animate-spin rounded-full border-2 border-transparent border-t-[#023526]" />
        </div>
        <span className="text-xs font-medium text-[#4b5563]">{message}</span>
      </div>

      <style jsx>{`
        @keyframes table-progress {
          0% {
            transform: translateX(-100%);
          }
          50% {
            transform: translateX(120%);
          }
          100% {
            transform: translateX(350%);
          }
        }
      `}</style>
    </div>
  );
}
