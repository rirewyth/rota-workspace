import React from 'react';
import { Check, Plus, Sparkles } from 'lucide-react';

interface CopilotBannerProps {
  projectName: string;
  sprintName: string;
  openTasksCount: number;
  blockedCount: number;
  totalPoints: number;
  donePoints: number;
  bugsCount: number;
  membersCount: number;
  onCreateTask: () => void;
  canCreate: boolean;
  darkMode: boolean;
}

export const CopilotBanner: React.FC<CopilotBannerProps> = ({
  projectName,
  sprintName,
  openTasksCount,
  blockedCount,
  totalPoints,
  donePoints,
  bugsCount,
  membersCount,
  onCreateTask,
  canCreate,
  darkMode,
}) => {
  const completionPct =
    totalPoints > 0 ? Math.min(100, Math.round((donePoints / totalPoints) * 100)) : 0;
  const gaugeRadius = 46;
  const semiCircumference = Math.PI * gaugeRadius;
  const dashOffset = semiCircumference - (completionPct / 100) * semiCircumference;

  return (
    <div className="kanbo-copilot-bg mb-5 grid grid-cols-1 items-center gap-4 rounded-[22px] p-4 lg:grid-cols-[118px_1fr_238px]">
      {/* Left: Kanbo Particle Orb (Theme preserved) */}
      <div className="hidden flex-col items-center justify-center lg:flex">
        <div className="relative flex h-24 w-24 items-center justify-center">
          <div className="animate-orb absolute inset-0 rounded-full bg-[radial-gradient(circle_at_35%_35%,rgba(139,92,246,0.45),rgba(255,85,0,0.22)_55%,rgba(56,189,248,0.35)_100%)] blur-[2px]" />
          <svg viewBox="0 0 100 100" className="animate-orb relative h-24 w-24">
            {[16, 26, 36, 44].map((r, ringIdx) =>
              Array.from({ length: 10 + ringIdx * 5 }).map((_, i, arr) => {
                const angle = (i / arr.length) * Math.PI * 2;
                const cx = 50 + Math.cos(angle) * r;
                const cy = 50 + Math.sin(angle) * r;
                const fill =
                  (i + ringIdx) % 3 === 0
                    ? '#7C69EF'
                    : (i + ringIdx) % 3 === 1
                      ? '#FF7A45'
                      : '#38BDF8';
                return (
                  <circle
                    key={`${ringIdx}-${i}`}
                    cx={cx}
                    cy={cy}
                    r={ringIdx === 0 ? 2 : 1.7}
                    fill={fill}
                    opacity={0.85}
                  />
                );
              })
            )}
          </svg>
          <span className="absolute -bottom-1 rounded-full bg-white px-2 py-0.5 text-[9px] font-extrabold tracking-wider text-[#6E56CF] shadow-xs ring-1 ring-black/6">
            ROTA+ CANLI
          </span>
        </div>
      </div>

      {/* Center: 100% Real Computed Project Summary */}
      <div className="min-w-0">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="font-display text-[15px] font-bold">Canlı Çalışma Alanı Özeti</span>
            <span className="inline-flex items-center gap-1 rounded-full bg-[#E6FAF2] px-2.5 py-0.5 text-[11px] font-semibold text-[#059669]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#059669]" />
              Firestore senkronize
            </span>
          </div>
        </div>

        <div
          className={`mb-2.5 flex items-center justify-between rounded-2xl border px-3.5 py-2.5 text-[13px] font-medium ${
            darkMode
              ? 'border-white/10 bg-[#0D1117]/80 text-slate-200'
              : 'border-black/6 bg-white/90 text-[#1E2028] shadow-xs'
          }`}
        >
          <span className="flex items-center gap-2 truncate">
            <Sparkles className="h-4 w-4 shrink-0 text-[#7C69EF]" />
            <span className="truncate">
              {projectName} · {sprintName} — tüm metrikler anlık veritabanından hesaplanır
            </span>
          </span>
          <span className="ml-2 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#17181E] text-white">
            <Check className="h-3.5 w-3.5" />
          </span>
        </div>

        <div className="mb-2 flex flex-wrap items-center gap-1.5 text-[11px] font-semibold">
          {[
            `${openTasksCount} açık görev`,
            `${totalPoints} toplam puan`,
            `${bugsCount} açık hata / destek`,
            `${membersCount} kayıtlı üye`,
          ].map((pill) => (
            <span
              key={pill}
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 ${
                darkMode
                  ? 'bg-white/8 text-slate-200'
                  : 'bg-white/85 text-[#373945] ring-1 ring-black/5'
              }`}
            >
              <span className="flex h-3.5 w-3.5 items-center justify-center rounded-full bg-[#10B981] text-white">
                <Check className="h-2.5 w-2.5" />
              </span>
              {pill}
            </span>
          ))}
        </div>

        <p className={`text-[12px] leading-relaxed ${darkMode ? 'text-slate-400' : 'text-[#66697A]'}`}>
          {openTasksCount === 0 && totalPoints === 0
            ? 'Bu çalışma alanında henüz görev bulunmuyor. İlk gerçek görevini ekleyerek sprint takibini başlatabilirsin.'
            : blockedCount > 0
              ? `Dikkat: Bu çalışma alanında şu an ${blockedCount} engellenmiş görev bulunuyor. Tamamlanan puan: ${donePoints}/${totalPoints}.`
              : `Aktif ${openTasksCount} görev ve ${bugsCount} açık hata/destek kaydı canlı takip ediliyor. Tamamlanan puan: ${donePoints}/${totalPoints}.`}
        </p>
      </div>

      {/* Right: Violet-Indigo Semi-Circular Gauge Card (100% Real %) */}
      <div className="kanbo-gradient-purple flex flex-col justify-between rounded-[18px] p-4 text-white shadow-lg shadow-indigo-500/20">
        <div className="flex items-center justify-between text-[11.5px] font-semibold text-white/90">
          <span>Tamamlanma oranı</span>
          <span className="rounded-full bg-white/15 px-2 py-0.5 text-[10px] font-bold">CANLI</span>
        </div>

        <div className="relative my-1 flex flex-col items-center">
          <svg viewBox="0 0 120 68" className="h-[68px] w-[124px]">
            <path
              d="M 14 60 A 46 46 0 0 1 106 60"
              fill="none"
              stroke="rgba(255,255,255,0.22)"
              strokeWidth="10"
              strokeLinecap="round"
            />
            <path
              d="M 14 60 A 46 46 0 0 1 106 60"
              fill="none"
              stroke="#FDE047"
              strokeWidth="10"
              strokeLinecap="round"
              strokeDasharray={semiCircumference}
              strokeDashoffset={dashOffset}
              className="transition-all duration-700"
            />
          </svg>
          <div className="-mt-7 text-center">
            <div className="font-display text-[26px] leading-none font-extrabold tabular-nums">
              %{completionPct}
            </div>
            <div className="mt-0.5 text-[10.5px] text-white/80">gerçek ilerleme</div>
          </div>
        </div>

        <div className="mt-2 flex items-center justify-between gap-2">
          <span className="rounded-full bg-white/15 px-2.5 py-1 text-[11px] font-semibold tabular-nums">
            {donePoints} / {totalPoints} puan
          </span>
          <button
            onClick={onCreateTask}
            disabled={!canCreate}
            className="inline-flex items-center gap-1 rounded-full bg-white px-3 py-1 text-[11.5px] font-bold text-[#4C3FD6] shadow-xs transition hover:bg-white/90 disabled:opacity-50"
          >
            <Plus className="h-3 w-3" />
            Görev ekle
          </button>
        </div>
      </div>
    </div>
  );
};
