import React, { useState } from 'react';
import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  GitPullRequest,
  Layers,
  MessageSquare,
  Paperclip,
  Plus,
} from 'lucide-react';
import {
  PRIORITY_META,
  STATUS_LABELS,
  hasPermission,
  mapColumnToDefaultStatus,
  mapStatusToColumn,
} from '../../lib/rbac';
import type { BoardColumnId, TaskItem, TaskStatus, TeamMember } from '../../types/workspace';
import { CopilotBanner } from '../hero/CopilotBanner';
import { AvatarGroup } from '../ui/Avatar';

interface BoardViewProps {
  projectName: string;
  sprintName: string;
  tasks: TaskItem[];
  members: TeamMember[];
  currentUser: TeamMember;
  bugsCount: number;
  onMoveTask: (taskId: string, newStatus: TaskStatus) => void;
  onSelectTask: (task: TaskItem) => void;
  onOpenNewTask: () => void;
  darkMode: boolean;
}

const COLUMNS: {
  id: BoardColumnId;
  title: string;
  lightBg: string;
  darkBg: string;
  dotColor: string;
  badgeBg: string;
  badgeText: string;
}[] = [
  {
    id: 'backlog',
    title: 'Yapılacak & Planlandı',
    lightBg: '#F4F1FE',
    darkBg: 'rgba(124,105,239,0.09)',
    dotColor: '#7C69EF',
    badgeBg: '#E7E0FF',
    badgeText: '#5B3FD9',
  },
  {
    id: 'in_progress',
    title: 'Devam Ediyor',
    lightBg: '#EEF5FF',
    darkBg: 'rgba(56,189,248,0.09)',
    dotColor: '#2563EB',
    badgeBg: '#D8EAFF',
    badgeText: '#1D4ED8',
  },
  {
    id: 'review',
    title: 'İnceleme & Testte',
    lightBg: '#FFF9E7',
    darkBg: 'rgba(251,191,36,0.09)',
    dotColor: '#D97706',
    badgeBg: '#FDEFC2',
    badgeText: '#B45309',
  },
  {
    id: 'done',
    title: 'Tamamlandı',
    lightBg: '#EBFBF3',
    darkBg: 'rgba(16,185,129,0.09)',
    dotColor: '#059669',
    badgeBg: '#CCF5E1',
    badgeText: '#047857',
  },
];

const TAG_STYLES: Record<string, { bg: string; text: string }> = {
  purple: { bg: '#EFE9FF', text: '#6D28D9' },
  blue: { bg: '#E3F1FF', text: '#1D4ED8' },
  yellow: { bg: '#FEF3C7', text: '#B45309' },
  mint: { bg: '#DCFCE7', text: '#047857' },
  coral: { bg: '#FFE6EC', text: '#BE123C' },
  indigo: { bg: '#E6E9FF', text: '#4338CA' },
};

export const BoardView: React.FC<BoardViewProps> = ({
  projectName,
  sprintName,
  tasks,
  members,
  currentUser,
  bugsCount,
  onMoveTask,
  onSelectTask,
  onOpenNewTask,
  darkMode,
}) => {
  const [filter, setFilter] = useState<'all' | 'mine' | 'bugs' | 'blocked'>('all');
  const [dragTaskId, setDragTaskId] = useState<string | null>(null);
  const [dragOverCol, setDragOverCol] = useState<BoardColumnId | null>(null);
  const [fanOutDone, setFanOutDone] = useState(true);

  const canCreate = hasPermission(currentUser, 'create_task');
  const canEdit = hasPermission(currentUser, 'edit_task');

  const filteredTasks = tasks.filter((t) => {
    if (filter === 'mine') return t.assigneeIds.includes(currentUser.id);
    if (filter === 'bugs')
      return (
        Boolean(t.linkedIssueId) ||
        Boolean(t.linkedTicketId) ||
        t.tags.some((tg) => tg.label.toLowerCase().includes('hata'))
      );
    if (filter === 'blocked') return t.status === 'blocked';
    return true;
  });

  const totalPoints = tasks.reduce((s, t) => s + (t.points || 0), 0);
  const donePoints = tasks
    .filter((t) => t.status === 'done')
    .reduce((s, t) => s + (t.points || 0), 0);
  const blockedCount = tasks.filter((t) => t.status === 'blocked').length;

  // Real distribution across the 4 stages for the Done column chart
  const stageCounts = COLUMNS.map((c) => tasks.filter((t) => mapStatusToColumn(t.status) === c.id).length);
  const maxStageCount = Math.max(1, ...stageCounts);

  return (
    <div className="p-5 sm:p-6">
      {/* Toolbar */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div
          className={`inline-flex items-center gap-1 rounded-full p-1 text-[12px] font-semibold ${
            darkMode ? 'bg-white/6' : 'bg-[#F3F4F8]'
          }`}
        >
          {[
            { id: 'all', label: 'Tümü' },
            { id: 'mine', label: 'Bana atanan' },
            { id: 'bugs', label: 'Hatalar' },
            { id: 'blocked', label: 'Engellendi' },
          ].map((btn) => (
            <button
              key={btn.id}
              onClick={() => setFilter(btn.id as typeof filter)}
              className={`rounded-full px-3 py-1 transition ${
                filter === btn.id
                  ? darkMode
                    ? 'bg-[#FF5500] text-white'
                    : 'bg-white text-[#17181E] shadow-xs'
                  : darkMode
                    ? 'text-slate-400 hover:text-white'
                    : 'text-[#6E7182] hover:text-[#17181E]'
              }`}
            >
              {btn.label}
            </button>
          ))}
        </div>

        <button
          onClick={onOpenNewTask}
          disabled={!canCreate}
          title={canCreate ? 'Yeni görev oluştur' : 'Bu rolün görev oluşturma yetkisi yok'}
          className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-[12.5px] font-semibold transition ${
            canCreate
              ? darkMode
                ? 'bg-[#FF5500] text-white hover:bg-[#ff681d]'
                : 'bg-[#17181E] text-white hover:bg-[#2B2D38]'
              : 'cursor-not-allowed bg-slate-200 text-slate-400 dark:bg-white/10'
          }`}
        >
          <Plus className="h-3.5 w-3.5" />
          Yeni görev
        </button>
      </div>

      {/* Live Project Summary Banner (Kanbo Copilot Design, 100% Real Numbers) */}
      <CopilotBanner
        projectName={projectName}
        sprintName={sprintName}
        openTasksCount={tasks.filter((t) => t.status !== 'done').length}
        blockedCount={blockedCount}
        totalPoints={totalPoints}
        donePoints={donePoints}
        bugsCount={bugsCount}
        membersCount={members.length}
        onCreateTask={onOpenNewTask}
        canCreate={canCreate}
        darkMode={darkMode}
      />

      {/* 4 Pastel Kanban Columns */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
        {COLUMNS.map((col) => {
          const colTasks = filteredTasks.filter((t) => mapStatusToColumn(t.status) === col.id);
          const isOver = dragOverCol === col.id;

          return (
            <div
              key={col.id}
              onDragOver={(e) => {
                if (!canEdit) return;
                e.preventDefault();
                setDragOverCol(col.id);
              }}
              onDragLeave={() => setDragOverCol(null)}
              onDrop={(e) => {
                e.preventDefault();
                setDragOverCol(null);
                if (!canEdit || !dragTaskId) return;
                onMoveTask(dragTaskId, mapColumnToDefaultStatus(col.id));
                setDragTaskId(null);
              }}
              style={{ backgroundColor: darkMode ? col.darkBg : col.lightBg }}
              className={`flex min-h-[420px] flex-col rounded-[20px] p-3 transition ${
                isOver ? 'ring-2 ring-[#6E56CF]' : ''
              }`}
            >
              {/* Column Header */}
              <div className="mb-3 flex items-center justify-between px-1">
                <div className="flex items-center gap-2">
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: col.dotColor }}
                  />
                  <h2 className="font-display text-[13.5px] font-bold">{col.title}</h2>
                  <span
                    style={{ backgroundColor: col.badgeBg, color: col.badgeText }}
                    className="rounded-full px-2 py-0.5 text-[11px] font-bold tabular-nums"
                  >
                    {colTasks.length}
                  </span>
                </div>
                {col.id === 'done' && colTasks.length > 1 && (
                  <button
                    onClick={() => setFanOutDone((v) => !v)}
                    className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10.5px] font-semibold transition ${
                      darkMode ? 'bg-white/10 text-emerald-200' : 'bg-white/80 text-[#047857]'
                    }`}
                  >
                    <Layers className="h-3 w-3" />
                    {fanOutDone ? 'Topla' : 'Aç'}
                  </button>
                )}
              </div>

              {/* Cards */}
              <div className="flex flex-1 flex-col gap-2.5">
                {colTasks.length === 0 ? (
                  <div
                    className={`flex flex-1 flex-col items-center justify-center rounded-2xl border border-dashed p-6 text-center text-[12px] ${
                      darkMode
                        ? 'border-white/10 text-slate-500'
                        : 'border-black/10 text-[#8B8E9F]'
                    }`}
                  >
                    Bu sütunda görev yok. Kart sürükleyebilir veya yeni görev ekleyebilirsin.
                  </div>
                ) : (
                  colTasks.map((task, idx) => {
                    const assignees = members.filter((m) => task.assigneeIds.includes(m.id));
                    const subDone = (task.subtasks || []).filter((s) => s.done).length;
                    const subTotal = (task.subtasks || []).length;
                    const pri = PRIORITY_META[task.priority] || PRIORITY_META.medium;
                    const stackedStyle =
                      col.id === 'done' && !fanOutDone && idx > 0 ? '-mt-10 z-10 shadow-md' : '';

                    return (
                      <article
                        key={task.id}
                        draggable={canEdit}
                        onDragStart={() => setDragTaskId(task.id)}
                        onDragEnd={() => {
                          setDragTaskId(null);
                          setDragOverCol(null);
                        }}
                        onClick={() => onSelectTask(task)}
                        className={`kanbo-card relative cursor-pointer rounded-[14px] p-3.5 ${stackedStyle}`}
                      >
                        {/* Top Row: Tags + Issue Key */}
                        <div className="mb-2 flex items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-1">
                            {(task.tags || []).map((tg) => {
                              const st = TAG_STYLES[tg.tone] || TAG_STYLES.purple;
                              return (
                                <span
                                  key={tg.label}
                                  style={{ backgroundColor: st.bg, color: st.text }}
                                  className="rounded-full px-2 py-0.5 text-[10px] font-bold"
                                >
                                  {tg.label}
                                </span>
                              );
                            })}
                            {task.status === 'blocked' && (
                              <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-bold text-rose-700">
                                <AlertTriangle className="h-2.5 w-2.5" />
                                Engellendi
                              </span>
                            )}
                          </div>
                          <span
                            className={`shrink-0 text-[10.5px] font-semibold tabular-nums ${
                              darkMode ? 'text-slate-500' : 'text-[#9A9DAE]'
                            }`}
                          >
                            {task.key}
                          </span>
                        </div>

                        {/* Title */}
                        <h3 className="mb-2 text-[13.5px] leading-snug font-bold">{task.title}</h3>

                        {/* Segmented Subtask Progress Bar */}
                        {subTotal > 0 && (
                          <div className="mb-3 flex items-center gap-2">
                            <div className="flex flex-1 gap-1">
                              {task.subtasks.map((st) => (
                                <span
                                  key={st.id}
                                  className={`h-1.5 flex-1 rounded-full ${
                                    st.done
                                      ? col.id === 'done'
                                        ? 'bg-[#10B981]'
                                        : 'bg-[#6E56CF]'
                                      : darkMode
                                        ? 'bg-white/12'
                                        : 'bg-[#ECECF3]'
                                  }`}
                                />
                              ))}
                            </div>
                            <span
                              className={`text-[10.5px] font-semibold tabular-nums ${
                                darkMode ? 'text-slate-400' : 'text-[#848696]'
                              }`}
                            >
                              {subDone}/{subTotal}
                            </span>
                          </div>
                        )}

                        {/* Priority & Status Pill */}
                        <div className="mb-2.5 flex flex-wrap items-center gap-1.5 text-[10.5px] font-semibold">
                          <span
                            style={{ backgroundColor: pri.bg, color: pri.color }}
                            className="rounded-full px-2 py-0.5 font-bold"
                          >
                            {pri.label}
                          </span>
                          {(task.status === 'testing' || task.status === 'done') && (
                            <span
                              className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 ${
                                task.status === 'done'
                                  ? 'bg-emerald-100 text-emerald-700'
                                  : 'bg-amber-100 text-amber-800'
                              }`}
                            >
                              <CheckCircle2 className="h-3 w-3" />
                              {STATUS_LABELS[task.status]}
                            </span>
                          )}
                        </div>

                        {/* Card Footer */}
                        <div className="flex items-center justify-between gap-2 pt-1">
                          <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-medium">
                            <span
                              className={`inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 ${
                                task.dueTone === 'overdue'
                                  ? 'bg-rose-100 font-bold text-rose-700'
                                  : task.dueTone === 'today'
                                    ? 'bg-amber-100 font-bold text-amber-800'
                                    : darkMode
                                      ? 'bg-white/8 text-slate-300'
                                      : 'bg-[#F4F5F9] text-[#6B6E80]'
                              }`}
                            >
                              <Calendar className="h-3 w-3" />
                              {task.dueDate || 'Tarihsiz'}
                            </span>

                            {(task.comments || []).length > 0 && (
                              <span className="inline-flex items-center gap-0.5 text-[#8A8D9E]">
                                <MessageSquare className="h-3 w-3" />
                                {task.comments.length}
                              </span>
                            )}
                            {task.attachmentsCount > 0 && (
                              <span className="inline-flex items-center gap-0.5 text-[#8A8D9E]">
                                <Paperclip className="h-3 w-3" />
                                {task.attachmentsCount}
                              </span>
                            )}
                            {task.githubPr && (
                              <span className="inline-flex items-center gap-0.5 font-semibold text-[#6E56CF]">
                                <GitPullRequest className="h-3 w-3" />
                                {task.githubPr}
                              </span>
                            )}
                          </div>

                          <AvatarGroup members={assignees} max={2} size={24} />
                        </div>
                      </article>
                    );
                  })
                )}

                {/* Real Stage Distribution Card inside Done Column (Kanbo visual signature, 100% real data) */}
                {col.id === 'done' && (
                  <div className="kanbo-card mt-auto rounded-[16px] p-3.5">
                    <div className="flex items-center justify-between">
                      <div>
                        <div
                          className={`text-[11px] font-medium ${
                            darkMode ? 'text-slate-400' : 'text-[#7A7D8E]'
                          }`}
                        >
                          Tamamlanan görev
                        </div>
                        <div className="mt-0.5 flex items-baseline gap-2">
                          <span className="font-display text-[22px] font-extrabold tabular-nums">
                            {colTasks.length}
                          </span>
                          <span className="rounded-full bg-[#E6FAF2] px-2 py-0.5 text-[10px] font-bold text-[#059669]">
                            {donePoints} puan
                          </span>
                        </div>
                      </div>
                      <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#10B981] text-white">
                        <CheckCircle2 className="h-4 w-4" />
                      </span>
                    </div>
                    <div className="mt-3 grid grid-cols-4 items-end gap-2">
                      {COLUMNS.map((c, idx) => {
                        const cnt = stageCounts[idx];
                        const hPct = Math.max(16, Math.round((cnt / maxStageCount) * 100));
                        return (
                          <div key={c.id} className="flex flex-col items-center gap-1">
                            <div className="flex h-11 w-full items-end">
                              <div
                                style={{ height: `${hPct}%`, backgroundColor: c.dotColor }}
                                className="w-full rounded-t-md opacity-80"
                              />
                            </div>
                            <span className="text-[9.5px] font-bold tabular-nums opacity-65">
                              {cnt}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
