import React from 'react';

export const SprintRing: React.FC<{
  donePoints: number;
  totalPoints: number;
  dark?: boolean;
}> = ({ donePoints, totalPoints, dark }) => {
  const pct = totalPoints > 0 ? Math.min(100, Math.round((donePoints / totalPoints) * 100)) : 0;
  const r = 15;
  const c = 2 * Math.PI * r;
  const offset = c - (pct / 100) * c;

  return (
    <div className="flex items-center gap-2.5">
      <div className="relative flex h-10 w-10 items-center justify-center">
        <svg className="h-10 w-10 -rotate-90" viewBox="0 0 38 38">
          <circle
            cx="19"
            cy="19"
            r={r}
            fill="none"
            stroke={dark ? 'rgba(255,255,255,0.1)' : '#EFEFF4'}
            strokeWidth="3.5"
          />
          <circle
            cx="19"
            cy="19"
            r={r}
            fill="none"
            stroke="#FF5500"
            strokeWidth="3.5"
            strokeLinecap="round"
            strokeDasharray={c}
            strokeDashoffset={offset}
            className="transition-all duration-500"
          />
        </svg>
        <span className="absolute text-[10px] font-bold tabular-nums">{pct}%</span>
      </div>
      <div className="leading-tight">
        <div className={`text-[11px] ${dark ? 'text-slate-400' : 'text-[#7C8091]'}`}>
          Sprint ilerlemesi
        </div>
        <div className="text-[13px] font-bold tabular-nums">
          {donePoints}
          <span className={`font-medium ${dark ? 'text-slate-500' : 'text-[#9497A6]'}`}>
            /{totalPoints} puan
          </span>
        </div>
      </div>
    </div>
  );
};

export const DaysLeftMeter: React.FC<{
  daysLeft: number;
  totalDays: number;
  dark?: boolean;
}> = ({ daysLeft, totalDays, dark }) => {
  const passed = Math.max(0, totalDays - daysLeft);
  return (
    <div className="hidden items-center gap-3 sm:flex">
      <div className="leading-tight">
        <div className={`text-[11px] ${dark ? 'text-slate-400' : 'text-[#7C8091]'}`}>Kalan gün</div>
        <div className="text-[13px] font-bold tabular-nums">
          {daysLeft}{' '}
          <span className={`font-medium ${dark ? 'text-slate-500' : 'text-[#9497A6]'}`}>
            / {totalDays}
          </span>
        </div>
      </div>
      <div className="grid grid-cols-5 gap-1">
        {Array.from({ length: totalDays }).map((_, idx) => (
          <span
            key={idx}
            className={`h-2 w-2 rounded-full transition-colors ${
              idx < passed
                ? dark
                  ? 'bg-[#00FFCC]'
                  : 'bg-[#17181E]'
                : dark
                  ? 'bg-white/15'
                  : 'bg-[#E3E5EE]'
            }`}
          />
        ))}
      </div>
    </div>
  );
};
