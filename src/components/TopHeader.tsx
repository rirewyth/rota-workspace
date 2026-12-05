import React from 'react';
import { motion } from 'framer-motion';
import {
  Bell,
  Bug,
  CalendarClock,
  Kanban,
  Map,
  Smartphone,
  UserPlus,
  Users,
} from 'lucide-react';
import { hasPermission } from '../lib/rbac';
import type { TeamMember, ViewTab, WorkspaceProject } from '../types/workspace';
import { AvatarGroup } from './ui/Avatar';
import { DaysLeftMeter, SprintRing } from './ui/Stats';

interface TopHeaderProps {
  project: WorkspaceProject;
  donePoints: number;
  totalPoints: number;
  members: TeamMember[];
  currentUser: TeamMember;
  activeTab: ViewTab;
  onSelectTab: (tab: ViewTab) => void;
  bugsCount: number;
  meetingsCount: number;
  auditCount: number;
  onOpenInvite: () => void;
  onOpenNotifications: () => void;
  darkMode: boolean;
}

const TABS: { id: ViewTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'board', label: 'Pano', icon: Kanban },
  { id: 'issues', label: 'Hatalar & Destek', icon: Bug },
  { id: 'meetings', label: 'Toplantılar', icon: CalendarClock },
  { id: 'roadmap', label: 'Yol Haritası', icon: Map },
  { id: 'team', label: 'Ekip & Yetki', icon: Users },
];

function formatDateRange(startIso?: string, endIso?: string) {
  if (!startIso || !endIso) return 'Tarih tanımlanmadı';
  const fmt = (iso: string) => {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return iso;
    return d.toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' });
  };
  return `${fmt(startIso)} – ${fmt(endIso)}`;
}

function calcDays(startIso?: string, endIso?: string) {
  const startMs = startIso ? Date.parse(startIso) : NaN;
  const endMs = endIso ? Date.parse(endIso) : NaN;
  if (Number.isNaN(startMs) || Number.isNaN(endMs) || endMs <= startMs) {
    return { totalDays: 10, daysLeft: 0 };
  }
  const totalDays = Math.min(20, Math.max(1, Math.round((endMs - startMs) / 86400_000)));
  const daysLeft = Math.max(0, Math.ceil((endMs - Date.now()) / 86400_000));
  return { totalDays, daysLeft };
}

export const TopHeader: React.FC<TopHeaderProps> = ({
  project,
  donePoints,
  totalPoints,
  members,
  currentUser,
  activeTab,
  onSelectTab,
  bugsCount,
  meetingsCount,
  auditCount,
  onOpenInvite,
  onOpenNotifications,
  darkMode,
}) => {
  const canInvite = hasPermission(currentUser, 'invite_users');
  const { totalDays, daysLeft } = calcDays(project.sprintStartDate, project.sprintEndDate);

  return (
    <header
      className={`border-b px-5 pt-5 pb-0 sm:px-7 ${
        darkMode ? 'border-white/8' : 'border-[#EFEFF4]'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4">
        {/* Left: Project Identity */}
        <div className="flex items-center gap-3.5">
          <div
            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-black/8 shadow-xs"
            style={{ backgroundColor: project.iconBg }}
          >
            <Smartphone className="h-5 w-5" style={{ color: project.color }} />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2 text-[12px]">
              <span className={darkMode ? 'text-slate-400' : 'text-[#848696]'}>
                ROTA+ Workspace › {project.sprintName} ·{' '}
                {formatDateRange(project.sprintStartDate, project.sprintEndDate)}
              </span>
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                  project.statusLabel === 'Yolunda'
                    ? 'bg-[#E6FAF2] text-[#059669]'
                    : 'bg-[#FFF0E6] text-[#EA580C]'
                }`}
              >
                <span className="h-1.5 w-1.5 rounded-full bg-current" />
                {project.statusLabel}
              </span>
            </div>
            <h1 className="font-display text-[23px] leading-tight font-bold tracking-tight sm:text-[26px]">
              {project.name}
            </h1>
          </div>
        </div>

        {/* Right: Real Metrics + Avatars + Invite CTA */}
        <div className="flex flex-wrap items-center gap-4 sm:gap-5">
          <SprintRing donePoints={donePoints} totalPoints={totalPoints} dark={darkMode} />
          <div className={`hidden h-7 w-px sm:block ${darkMode ? 'bg-white/10' : 'bg-[#ECECF2]'}`} />
          <DaysLeftMeter daysLeft={daysLeft} totalDays={Math.min(10, totalDays)} dark={darkMode} />
          <div className={`hidden h-7 w-px md:block ${darkMode ? 'bg-white/10' : 'bg-[#ECECF2]'}`} />

          <div className="flex items-center gap-2.5">
            <button
              onClick={onOpenNotifications}
              aria-label="Denetim günlüğü ve aktiviteler"
              className={`relative flex h-9 w-9 items-center justify-center rounded-full border transition ${
                darkMode
                  ? 'border-white/10 bg-white/5 text-slate-200 hover:bg-white/10'
                  : 'border-[#E9EAEF] bg-white text-[#454754] hover:bg-[#F7F7FA]'
              }`}
            >
              <Bell className="h-4 w-4" />
              {auditCount > 0 && (
                <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-[#FF5500] ring-2 ring-white" />
              )}
            </button>

            <div className="hidden md:block">
              <AvatarGroup members={members} max={4} size={28} />
            </div>

            <button
              onClick={onOpenInvite}
              disabled={!canInvite}
              title={
                canInvite
                  ? 'Dış kullanıcı veya ekip üyesi davet et'
                  : 'Bu rolün davet gönderme yetkisi yok'
              }
              className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-[12.5px] font-semibold transition ${
                canInvite
                  ? darkMode
                    ? 'bg-[#FF5500] text-white hover:bg-[#ff6a1f]'
                    : 'bg-[#17181E] text-white hover:bg-[#2a2c36]'
                  : 'cursor-not-allowed bg-slate-200 text-slate-400 dark:bg-white/10 dark:text-slate-500'
              }`}
            >
              <UserPlus className="h-3.5 w-3.5" />
              Davet Et
            </button>
          </div>
        </div>
      </div>

      {/* Sub-header Elastic BlobTabs */}
      <div className="flex items-center gap-1 overflow-x-auto">
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          const badge =
            tab.id === 'issues' ? bugsCount : tab.id === 'meetings' ? meetingsCount : 0;

          return (
            <button
              key={tab.id}
              onClick={() => onSelectTab(tab.id)}
              className={`relative flex shrink-0 items-center gap-2 px-3.5 py-2.5 text-[13px] font-semibold transition ${
                isActive
                  ? darkMode
                    ? 'text-white'
                    : 'text-[#17181E]'
                  : darkMode
                    ? 'text-slate-400 hover:text-slate-200'
                    : 'text-[#7A7D8E] hover:text-[#17181E]'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{tab.label}</span>
              {badge > 0 && (
                <span
                  className={`rounded-full px-1.5 py-0.2 text-[10px] font-bold tabular-nums ${
                    tab.id === 'meetings'
                      ? 'bg-[#FF5500] text-white'
                      : darkMode
                        ? 'bg-white/12 text-slate-200'
                        : 'bg-[#F0EFF6] text-[#5B5E70]'
                  }`}
                >
                  {badge}
                </span>
              )}
              {isActive && (
                <motion.div
                  layoutId="kanbo-active-tab-pill"
                  transition={{ type: 'spring', stiffness: 460, damping: 32 }}
                  className={`absolute right-2 bottom-0 left-2 h-[2.5px] rounded-full ${
                    darkMode ? 'bg-[#00FFCC]' : 'bg-[#17181E]'
                  }`}
                />
              )}
            </button>
          );
        })}
      </div>
    </header>
  );
};
