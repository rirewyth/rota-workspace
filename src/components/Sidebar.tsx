import React from 'react';
import {
  Activity,
  Bug,
  CalendarClock,
  CheckSquare,
  Compass,
  LogOut,
  Moon,
  Plus,
  Search,
  ShieldCheck,
  Sun,
} from 'lucide-react';
import { ROLE_META, hasPermission } from '../lib/rbac';
import type { TaskItem, TeamMember, ViewTab, WorkspaceProject } from '../types/workspace';
import { Avatar } from './ui/Avatar';

interface SidebarProps {
  projects: WorkspaceProject[];
  activeProject: WorkspaceProject | null;
  onSelectProject: (id: string) => void;
  tasks: TaskItem[];
  bugsCount: number;
  meetingsUnread: number;
  currentUser: TeamMember;
  activeTab: ViewTab;
  onSelectTab: (tab: ViewTab) => void;
  onOpenSearch: () => void;
  onOpenNewProject: () => void;
  onLogout: () => void;
  darkMode: boolean;
  onToggleDarkMode: () => void;
}

function calcSprintProgress(project: WorkspaceProject | null, projectTasks: TaskItem[]) {
  const total = projectTasks.length;
  const done = projectTasks.filter((t) => t.status === 'done').length;
  const open = total - done;
  const pct = total > 0 ? Math.round((done / total) * 100) : 0;

  let daysLeft = 0;
  let totalDays = 10;
  if (project?.sprintStartDate && project?.sprintEndDate) {
    const startMs = Date.parse(project.sprintStartDate);
    const endMs = Date.parse(project.sprintEndDate);
    if (!Number.isNaN(startMs) && !Number.isNaN(endMs) && endMs > startMs) {
      totalDays = Math.max(1, Math.round((endMs - startMs) / 86400_000));
      daysLeft = Math.max(0, Math.ceil((endMs - Date.now()) / 86400_000));
    }
  }
  return { total, done, open, pct, daysLeft, totalDays };
}

export const Sidebar: React.FC<SidebarProps> = ({
  projects,
  activeProject,
  onSelectProject,
  tasks,
  bugsCount,
  meetingsUnread,
  currentUser,
  activeTab,
  onSelectTab,
  onOpenSearch,
  onOpenNewProject,
  onLogout,
  darkMode,
  onToggleDarkMode,
}) => {
  const myTasksCount = tasks.filter(
    (t) => t.assigneeIds.includes(currentUser.id) && t.status !== 'done'
  ).length;

  const canManageProjects = hasPermission(currentUser, 'manage_projects');
  const roleMeta = ROLE_META[currentUser.role];

  const activeProjTasks = activeProject
    ? tasks.filter((t) => t.projectId === activeProject.id)
    : [];
  const sprint = calcSprintProgress(activeProject, activeProjTasks);
  const filledDots = Math.min(10, Math.round((sprint.pct / 100) * 10));

  return (
    <aside className="flex w-full shrink-0 flex-col justify-between px-3 py-3 lg:sticky lg:top-4 lg:h-[calc(100vh-2rem)] lg:w-[258px] lg:overflow-y-auto">
      <div>
        {/* Brand Header */}
        <div className="mb-3.5 flex items-center justify-between px-1.5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#17181E] text-white shadow-sm">
              <Compass className="h-5 w-5 text-[#FF5500]" />
            </div>
            <div className="min-w-0 leading-tight">
              <div className="font-display whitespace-nowrap text-[16.5px] font-bold tracking-tight">
                ROTA<span className="text-[#FF5500]">+</span>{' '}
                <span className="font-semibold">Workspace</span>
              </div>
              <div
                className={`flex items-center gap-1.5 truncate text-[11px] ${
                  darkMode ? 'text-slate-400' : 'text-[#7C7E8C]'
                }`}
              >
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                Canlı · Firestore
              </div>
            </div>
          </div>

          <button
            onClick={onToggleDarkMode}
            title={darkMode ? 'Kanbo Açık Temaya Geç' : 'ROTA+ Koyu Temaya Geç'}
            className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full border transition ${
              darkMode
                ? 'border-white/10 bg-white/5 text-[#00FFCC] hover:bg-white/10'
                : 'border-black/8 bg-white/70 text-[#454754] hover:bg-white'
            }`}
          >
            {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
        </div>

        {/* Search Trigger */}
        <button
          onClick={onOpenSearch}
          className={`mb-4 flex w-full items-center justify-between rounded-xl border px-3 py-2 text-left text-[13px] transition ${
            darkMode
              ? 'border-white/10 bg-white/5 text-slate-400 hover:bg-white/10'
              : 'border-black/6 bg-white/75 text-[#7C7E8C] shadow-[0_1px_4px_rgba(0,0,0,0.03)] hover:bg-white'
          }`}
        >
          <span className="flex items-center gap-2 truncate pr-2">
            <Search className="h-3.5 w-3.5 shrink-0 opacity-70" />
            <span className="truncate">Görev, hata ara...</span>
          </span>
          <kbd
            className={`shrink-0 rounded-md px-1.5 py-0.5 text-[10px] font-semibold ${
              darkMode ? 'bg-white/10 text-slate-300' : 'bg-[#F0EFF6] text-[#686B78]'
            }`}
          >
            ⌘K
          </kbd>
        </button>

        {/* Quick Nav */}
        <nav className="mb-5 space-y-0.5 text-[13px] font-medium">
          <button
            onClick={() => onSelectTab('board')}
            className={`flex w-full items-center justify-between rounded-xl px-2.5 py-2 transition ${
              activeTab === 'board'
                ? darkMode
                  ? 'bg-white/10 text-white'
                  : 'bg-white/60 text-[#17181E]'
                : darkMode
                  ? 'text-slate-300 hover:bg-white/5'
                  : 'text-[#525464] hover:bg-white/45'
            }`}
          >
            <span className="flex items-center gap-2.5">
              <CheckSquare className="h-4 w-4 opacity-75" />
              Görevlerim
            </span>
            <span
              className={`rounded-full px-2 py-0.5 text-[11px] font-bold tabular-nums ${
                darkMode ? 'bg-white/10 text-slate-200' : 'bg-white/80 text-[#454754]'
              }`}
            >
              {myTasksCount}
            </span>
          </button>

          <button
            onClick={() => onSelectTab('team')}
            className={`flex w-full items-center justify-between rounded-xl px-2.5 py-2 transition ${
              activeTab === 'team'
                ? darkMode
                  ? 'bg-white/10 text-white'
                  : 'bg-white/60 text-[#17181E]'
                : darkMode
                  ? 'text-slate-300 hover:bg-white/5'
                  : 'text-[#525464] hover:bg-white/45'
            }`}
          >
            <span className="flex items-center gap-2.5">
              <Activity className="h-4 w-4 opacity-75" />
              Aktivite & Denetim
            </span>
            <span className="h-2 w-2 rounded-full bg-[#FF5500]" />
          </button>

          <button
            onClick={() => onSelectTab('issues')}
            className={`flex w-full items-center justify-between rounded-xl px-2.5 py-2 transition ${
              activeTab === 'issues'
                ? darkMode
                  ? 'bg-white/10 text-white'
                  : 'bg-white/60 text-[#17181E]'
                : darkMode
                  ? 'text-slate-300 hover:bg-white/5'
                  : 'text-[#525464] hover:bg-white/45'
            }`}
          >
            <span className="flex items-center gap-2.5">
              <Bug className="h-4 w-4 opacity-75" />
              Hatalar & Destek
            </span>
            <span
              className={`rounded-full px-2 py-0.5 text-[11px] font-bold tabular-nums ${
                darkMode ? 'bg-rose-500/20 text-rose-300' : 'bg-[#FFE8EE] text-[#E11D48]'
              }`}
            >
              {bugsCount}
            </span>
          </button>

          <button
            onClick={() => onSelectTab('meetings')}
            className={`flex w-full items-center justify-between rounded-xl px-2.5 py-2 transition ${
              activeTab === 'meetings'
                ? darkMode
                  ? 'bg-white/10 text-white'
                  : 'bg-white/60 text-[#17181E]'
                : darkMode
                  ? 'text-slate-300 hover:bg-white/5'
                  : 'text-[#525464] hover:bg-white/45'
            }`}
          >
            <span className="flex items-center gap-2.5">
              <CalendarClock className="h-4 w-4 opacity-75" />
              Toplantılar
            </span>
            {meetingsUnread > 0 && (
              <span className="rounded-full bg-[#FF5500] px-2 py-0.5 text-[10px] font-bold text-white tabular-nums">
                {meetingsUnread}
              </span>
            )}
          </button>
        </nav>

        {/* Projects / Workspaces List */}
        <div className="mb-2 flex items-center justify-between px-2">
          <span
            className={`text-[11px] font-bold tracking-wider ${
              darkMode ? 'text-slate-400' : 'text-[#848696]'
            }`}
          >
            ÇALIŞMA ALANLARI ({projects.length})
          </span>
          {canManageProjects && (
            <button
              onClick={onOpenNewProject}
              title="Yeni çalışma alanı ekle"
              className={`flex h-5 w-5 items-center justify-center rounded-md transition ${
                darkMode ? 'hover:bg-white/10 text-slate-300' : 'hover:bg-white/70 text-[#525464]'
              }`}
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        <div className="space-y-1.5">
          {projects.length === 0 ? (
            <div
              className={`rounded-2xl border border-dashed px-3 py-3 text-[12px] ${
                darkMode ? 'border-white/15 text-slate-400' : 'border-black/10 text-[#7C7E8C]'
              }`}
            >
              Henüz çalışma alanı yok.
            </div>
          ) : (
            projects.map((proj) => {
              const pTasks = tasks.filter((t) => t.projectId === proj.id);
              const openCount = pTasks.filter((t) => t.status !== 'done').length;
              const doneCount = pTasks.filter((t) => t.status === 'done').length;
              const pct = pTasks.length > 0 ? Math.round((doneCount / pTasks.length) * 100) : 0;
              const isActive = proj.id === activeProject?.id;

              return (
                <button
                  key={proj.id}
                  onClick={() => onSelectProject(proj.id)}
                  className={`w-full rounded-2xl px-3 py-2.5 text-left transition ${
                    isActive
                      ? darkMode
                        ? 'bg-[#161D27] ring-1 ring-[#FF5500]/40 shadow-md'
                        : 'bg-white shadow-[0_6px_18px_-6px_rgba(32,24,64,0.12)] ring-1 ring-black/5'
                      : darkMode
                        ? 'hover:bg-white/5'
                        : 'hover:bg-white/50'
                  }`}
                >
                  <div className="mb-1.5 flex items-center justify-between gap-2">
                    <span className="flex items-center gap-2 truncate text-[13px] font-semibold">
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-full"
                        style={{ backgroundColor: proj.color }}
                      />
                      <span className="truncate">{proj.name}</span>
                    </span>
                    <span
                      className={`text-[11px] font-semibold tabular-nums ${
                        darkMode ? 'text-slate-400' : 'text-[#7C7E8C]'
                      }`}
                    >
                      {pct}%
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <div
                      className={`h-1.5 flex-1 overflow-hidden rounded-full ${
                        darkMode ? 'bg-white/10' : 'bg-[#ECECF3]'
                      }`}
                    >
                      <div
                        className="h-full rounded-full transition-all duration-500"
                        style={{ width: `${pct}%`, backgroundColor: proj.color }}
                      />
                    </div>
                    <span
                      className={`text-[10px] tabular-nums ${
                        darkMode ? 'text-slate-500' : 'text-[#9497A6]'
                      }`}
                    >
                      {openCount} açık
                    </span>
                  </div>
                </button>
              );
            })
          )}
        </div>

        {currentUser.isExternal && (
          <div
            className={`mt-3 rounded-xl border px-3 py-2 text-[11px] leading-snug ${
              darkMode
                ? 'border-rose-500/30 bg-rose-500/10 text-rose-200'
                : 'border-rose-200 bg-rose-50/80 text-rose-800'
            }`}
          >
            <div className="flex items-center gap-1.5 font-semibold">
              <ShieldCheck className="h-3.5 w-3.5" />
              Kısıtlı Dış Ortak Erişimi
            </div>
            Yalnızca davet edildiğiniz çalışma alanları görünür.
          </div>
        )}
      </div>

      {/* Bottom: Real Sprint Status Card + Real Authenticated User */}
      <div className="mt-4 space-y-2.5">
        {activeProject && (
          <div
            className={`rounded-2xl border p-3.5 ${
              darkMode
                ? 'border-amber-400/20 bg-amber-400/10'
                : 'border-[#F3DF9A] bg-gradient-to-br from-[#FFF9DC] to-[#FFF2BD]'
            }`}
          >
            <div className="flex items-start gap-2.5">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-amber-900/15 bg-white/80 shadow-xs">
                <svg viewBox="0 0 36 36" className="h-7 w-7">
                  <rect x="3" y="4" width="30" height="28" rx="7" fill="#FFE787" stroke="#17181E" strokeWidth="1.8" />
                  <circle cx="13.5" cy="16" r="1.7" fill="#17181E" />
                  <circle cx="22.5" cy="16" r="1.7" fill="#17181E" />
                  <path d="M14 22 Q18 25.5 22 22" fill="none" stroke="#17181E" strokeWidth="1.8" strokeLinecap="round" />
                </svg>
              </div>
              <div className="min-w-0 leading-snug">
                <div
                  className={`truncate font-display text-[13px] font-bold ${
                    darkMode ? 'text-amber-200' : 'text-[#1F1D18]'
                  }`}
                >
                  {activeProject.sprintName}
                </div>
                <div
                  className={`mt-0.5 text-[11px] ${
                    darkMode ? 'text-amber-200/75' : 'text-[#6A5E3B]'
                  }`}
                >
                  {sprint.open} açık görev · {sprint.daysLeft} gün kaldı
                </div>
              </div>
            </div>

            <div className="mt-3 flex items-center justify-between gap-2">
              <div className="flex items-center gap-1">
                {Array.from({ length: 10 }).map((_, idx) => (
                  <span
                    key={idx}
                    className={`h-1.5 w-1.5 rounded-full ${
                      idx < filledDots
                        ? darkMode
                          ? 'bg-amber-300'
                          : 'bg-[#17181E]'
                        : darkMode
                          ? 'bg-amber-300/25'
                          : 'bg-[#E2CE86]'
                    }`}
                  />
                ))}
              </div>
              <span
                className={`text-[11px] font-bold tabular-nums ${
                  darkMode ? 'text-amber-200' : 'text-[#4B4227]'
                }`}
              >
                %{sprint.pct}
              </span>
            </div>
          </div>
        )}

        {/* Authenticated Real User Profile */}
        <div
          className={`flex items-center justify-between gap-2 rounded-2xl border p-2.5 ${
            darkMode
              ? 'border-white/10 bg-[#141A22]'
              : 'border-black/6 bg-white/80 backdrop-blur-sm'
          }`}
        >
          <div className="flex min-w-0 items-center gap-2.5">
            {currentUser.photoURL ? (
              <img
                src={currentUser.photoURL}
                alt={currentUser.name}
                className="h-8 w-8 shrink-0 rounded-full object-cover ring-2 ring-white"
              />
            ) : (
              <Avatar member={currentUser} size={32} />
            )}
            <div className="min-w-0">
              <div className="truncate text-[12.5px] font-bold">{currentUser.name}</div>
              <span
                className="inline-block rounded-full px-2 py-0.5 text-[10px] font-bold"
                style={{ backgroundColor: roleMeta.bg, color: roleMeta.color }}
              >
                {roleMeta.label}
              </span>
            </div>
          </div>

          <button
            onClick={onLogout}
            title="Oturumu kapat"
            className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full transition ${
              darkMode
                ? 'text-slate-400 hover:bg-white/10 hover:text-white'
                : 'text-[#686B78] hover:bg-rose-50 hover:text-rose-600'
            }`}
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </aside>
  );
};
