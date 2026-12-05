import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  ExternalLink,
  GitBranch,
  GitCommit,
  GitPullRequest,
  KeyRound,
  Package,
  Plus,
  RefreshCw,
} from 'lucide-react';
import {
  fetchGitHubActivities,
  getSavedGitHubToken,
  saveGitHubToken,
} from '../../lib/github';
import { hasPermission } from '../../lib/rbac';
import type {
  GitHubActivity,
  ReleaseItem,
  RoadmapItem,
  TeamMember,
  WorkspaceProject,
} from '../../types/workspace';
import { Avatar } from '../ui/Avatar';

interface RoadmapViewProps {
  project: WorkspaceProject;
  roadmap: RoadmapItem[];
  releases: ReleaseItem[];
  members: TeamMember[];
  currentUser: TeamMember;
  onAddRoadmapItem: (item: Omit<RoadmapItem, 'id'>) => void;
  onAddRelease: (rel: Omit<ReleaseItem, 'id'>) => void;
  darkMode: boolean;
}

const GROUPS: RoadmapItem['group'][] = [
  'KEŞİF & PLANLAMA',
  'TASARIM',
  'GELİŞTİRME',
  'TEST & YAYIN',
];

const BAR_TONES: Record<
  RoadmapItem['tone'],
  { bg: string; fill: string; text: string }
> = {
  yellow: { bg: '#FEF3C7', fill: '#FDE047', text: '#854D0E' },
  purple: { bg: '#E9E2FF', fill: '#C4B5FD', text: '#5B21B6' },
  blue: { bg: '#DBEAFE', fill: '#93C5FD', text: '#1E40AF' },
  coral: { bg: '#FFE4E6', fill: '#FDA4AF', text: '#9F1239' },
  mint: { bg: '#D1FAE5', fill: '#6EE7B7', text: '#065F46' },
};

export const RoadmapView: React.FC<RoadmapViewProps> = ({
  project,
  roadmap,
  releases,
  members,
  currentUser,
  onAddRoadmapItem,
  onAddRelease,
  darkMode,
}) => {
  const [is3D, setIs3D] = useState(true);
  const [showDeps, setShowDeps] = useState(true);
  const [horizon, setHorizon] = useState<'2w' | '4w'>('4w');

  // Forms
  const [showNewStep, setShowNewStep] = useState(false);
  const [stepTitle, setStepTitle] = useState('');
  const [stepGroup, setStepGroup] = useState<RoadmapItem['group']>('GELİŞTİRME');
  const [stepStart, setStepStart] = useState(1);
  const [stepDur, setStepDur] = useState(6);
  const [stepProgress, setStepProgress] = useState(20);
  const [stepDateLabel, setStepDateLabel] = useState('Bu hafta');

  const [showNewRelease, setShowNewRelease] = useState(false);
  const [relVersion, setRelVersion] = useState('v1.3.0');
  const [relDate, setRelDate] = useState('');
  const [relNotes, setRelNotes] = useState('');

  // Real GitHub REST API state
  const [ghItems, setGhItems] = useState<GitHubActivity[]>([]);
  const [ghError, setGhError] = useState<string | null>(null);
  const [ghLoading, setGhLoading] = useState(false);
  const [ghTokenInput, setGhTokenInput] = useState(getSavedGitHubToken());
  const [showTokenBox, setShowTokenBox] = useState(false);

  const canManage = hasPermission(currentUser, 'manage_releases');
  const totalDays = horizon === '2w' ? 14 : 28;

  const loadGitHub = async (customToken?: string) => {
    setGhLoading(true);
    const res = await fetchGitHubActivities(project.repoName, customToken);
    setGhItems(res.items);
    setGhError(res.error || null);
    setGhLoading(false);
  };

  useEffect(() => {
    loadGitHub();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [project.repoName]);

  const submitStep = (e: React.FormEvent) => {
    e.preventDefault();
    if (!stepTitle.trim()) return;
    const toneMap: Record<RoadmapItem['group'], RoadmapItem['tone']> = {
      'KEŞİF & PLANLAMA': 'yellow',
      TASARIM: 'purple',
      GELİŞTİRME: 'blue',
      'TEST & YAYIN': 'mint',
    };
    onAddRoadmapItem({
      projectId: project.id,
      group: stepGroup,
      title: stepTitle.trim(),
      ownerId: currentUser.id,
      startDay: stepStart,
      durationDays: stepDur,
      progress: stepProgress,
      tone: toneMap[stepGroup],
      dateLabel: stepDateLabel.trim() || `${stepDur} gün`,
    });
    setStepTitle('');
    setShowNewStep(false);
  };

  const submitRelease = (e: React.FormEvent) => {
    e.preventDefault();
    if (!relVersion.trim()) return;
    onAddRelease({
      version: relVersion.trim(),
      projectId: project.id,
      targetDate: relDate.trim() || 'Belirlenecek',
      status: 'Planlandı',
      notes: relNotes.trim() || 'Sürüm notları güncellenecek.',
      completedCount: 0,
      pendingCount: 0,
      techDebtCount: 0,
    });
    setRelVersion('');
    setRelNotes('');
    setShowNewRelease(false);
  };

  return (
    <div className="p-5 sm:p-6">
      {/* Toolbar */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-[17px] font-bold">Yol Haritası, Sürümler & GitHub</h2>
          <p className={`text-[12px] ${darkMode ? 'text-slate-400' : 'text-[#7C7E8C]'}`}>
            Gerçek Firestore yol haritası, sürüm planı ve canlı GitHub API akışı ({project.repoName})
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-[12px] font-semibold">
          <label className="inline-flex cursor-pointer items-center gap-2">
            <button
              type="button"
              onClick={() => setIs3D((v) => !v)}
              className={`relative h-5 w-9 rounded-full transition ${
                is3D ? 'bg-[#17181E] dark:bg-[#FF5500]' : 'bg-slate-300 dark:bg-white/15'
              }`}
            >
              <span
                className={`absolute top-0.5 h-4 w-4 rounded-full bg-white transition ${
                  is3D ? 'left-4.5' : 'left-0.5'
                }`}
              />
            </button>
            <span>3D Yol Haritası</span>
          </label>

          <label className="inline-flex cursor-pointer items-center gap-2">
            <button
              type="button"
              onClick={() => setShowDeps((v) => !v)}
              className={`relative h-5 w-9 rounded-full transition ${
                showDeps ? 'bg-[#17181E] dark:bg-[#00FFCC]' : 'bg-slate-300 dark:bg-white/15'
              }`}
            >
              <span
                className={`absolute top-0.5 h-4 w-4 rounded-full bg-white transition ${
                  showDeps ? 'left-4.5' : 'left-0.5'
                }`}
              />
            </button>
            <span>Bağımlılıklar</span>
          </label>

          <div className={`inline-flex rounded-full p-0.5 ${darkMode ? 'bg-white/8' : 'bg-[#F2F3F7]'}`}>
            <button
              onClick={() => setHorizon('2w')}
              className={`rounded-full px-3 py-1 transition ${
                horizon === '2w'
                  ? darkMode
                    ? 'bg-[#FF5500] text-white'
                    : 'bg-white text-[#17181E] shadow-2xs'
                  : 'opacity-70'
              }`}
            >
              2 hafta
            </button>
            <button
              onClick={() => setHorizon('4w')}
              className={`rounded-full px-3 py-1 transition ${
                horizon === '4w'
                  ? darkMode
                    ? 'bg-[#FF5500] text-white'
                    : 'bg-white text-[#17181E] shadow-2xs'
                  : 'opacity-70'
              }`}
            >
              4 hafta
            </button>
          </div>

          {canManage && (
            <button
              onClick={() => setShowNewStep((v) => !v)}
              className="inline-flex items-center gap-1 rounded-full bg-[#17181E] px-3.5 py-1.5 text-white hover:bg-[#6E56CF] dark:bg-[#FF5500]"
            >
              <Plus className="h-3.5 w-3.5" />
              Aşama ekle
            </button>
          )}
        </div>
      </div>

      {showNewStep && (
        <form onSubmit={submitStep} className="kanbo-card mb-5 grid grid-cols-1 gap-3 rounded-[18px] p-4 sm:grid-cols-6">
          <input
            required
            value={stepTitle}
            onChange={(e) => setStepTitle(e.target.value)}
            placeholder="Yol haritası aşaması (ör. Offline Harita V2)"
            className={`rounded-xl border px-3 py-2 text-[13px] outline-none sm:col-span-2 ${
              darkMode ? 'border-white/10 bg-white/5 text-white' : 'border-[#E6E7EE] bg-[#FAFAFC]'
            }`}
          />
          <select
            value={stepGroup}
            onChange={(e) => setStepGroup(e.target.value as RoadmapItem['group'])}
            className={`rounded-xl border px-3 py-2 text-[12.5px] outline-none ${
              darkMode ? 'border-white/10 bg-[#141A22] text-white' : 'border-[#E6E7EE] bg-[#FAFAFC]'
            }`}
          >
            {GROUPS.map((g) => (
              <option key={g} value={g}>
                {g}
              </option>
            ))}
          </select>
          <input
            value={stepDateLabel}
            onChange={(e) => setStepDateLabel(e.target.value)}
            placeholder="Tarih etiketi (ör. 10–18 Ara)"
            className={`rounded-xl border px-3 py-2 text-[12.5px] outline-none ${
              darkMode ? 'border-white/10 bg-white/5 text-white' : 'border-[#E6E7EE] bg-[#FAFAFC]'
            }`}
          />
          <div className="flex items-center gap-1.5">
            <input
              type="number"
              min={0}
              max={25}
              value={stepStart}
              onChange={(e) => setStepStart(Number(e.target.value))}
              title="Başlangıç günü (0-25)"
              className={`w-1/2 rounded-xl border px-2 py-2 text-center text-[12px] outline-none ${
                darkMode ? 'border-white/10 bg-white/5 text-white' : 'border-[#E6E7EE] bg-[#FAFAFC]'
              }`}
            />
            <input
              type="number"
              min={1}
              max={14}
              value={stepDur}
              onChange={(e) => setStepDur(Number(e.target.value))}
              title="Süre (gün)"
              className={`w-1/2 rounded-xl border px-2 py-2 text-center text-[12px] outline-none ${
                darkMode ? 'border-white/10 bg-white/5 text-white' : 'border-[#E6E7EE] bg-[#FAFAFC]'
              }`}
            />
          </div>
          <button
            type="submit"
            className="rounded-xl bg-[#6E56CF] px-4 py-2 text-[12.5px] font-bold text-white"
          >
            Kaydet
          </button>
        </form>
      )}

      {/* Kanbo 3D Perspective Timeline Card */}
      <div style={{ perspective: '1300px' }} className="mb-7 overflow-x-auto pb-4">
        <div
          style={{
            transform: is3D && roadmap.length > 0 ? 'rotateX(8deg) rotateZ(-0.8deg) scale(0.99)' : 'none',
            transformOrigin: 'center top',
          }}
          className={`kanbo-card min-w-[740px] rounded-[22px] p-5 transition-transform duration-500 ${
            is3D && roadmap.length > 0 ? 'shadow-[0_32px_60px_-24px_rgba(32,24,64,0.22)]' : ''
          }`}
        >
          <div className="mb-3 grid grid-cols-[230px_1fr] items-center border-b border-black/6 pb-3 dark:border-white/8">
            <div className="text-[12px] font-bold opacity-70">Yol Haritası Aşamaları</div>
            <div className="grid grid-cols-4 text-[11px] font-semibold opacity-65">
              <span>1. Hafta</span>
              <span>2. Hafta</span>
              <span>3. Hafta</span>
              <span>4. Hafta</span>
            </div>
          </div>

          {roadmap.length === 0 ? (
            <div className="py-10 text-center text-[13px] opacity-65">
              Henüz yol haritası aşaması eklenmedi. Yukarıdaki <strong>+ Aşama ekle</strong> butonuyla
              gerçek proje takvimini oluşturabilirsin.
            </div>
          ) : (
            <div className="relative space-y-4">
              {GROUPS.map((group) => {
                const items = roadmap.filter((r) => r.group === group);
                if (items.length === 0) return null;

                return (
                  <div key={group}>
                    <div className="mb-1.5 text-[10px] font-extrabold tracking-wider opacity-50">
                      {group}
                    </div>
                    <div className="space-y-2">
                      {items.map((item) => {
                        const owner = members.find((m) => m.id === item.ownerId);
                        const tone = BAR_TONES[item.tone] || BAR_TONES.blue;
                        const leftPct = Math.min(88, (item.startDay / totalDays) * 100);
                        const widthPct = Math.min(100 - leftPct, (item.durationDays / totalDays) * 100);

                        return (
                          <div
                            key={item.id}
                            className="grid grid-cols-[230px_1fr] items-center gap-2"
                          >
                            <div className="flex items-center justify-between pr-3">
                              <div className="flex items-center gap-2 truncate text-[12.5px] font-semibold">
                                <span
                                  className="h-2 w-2 shrink-0 rounded-full"
                                  style={{ backgroundColor: tone.text }}
                                />
                                <span className="truncate">{item.title}</span>
                              </div>
                              {owner && <Avatar member={owner} size={22} />}
                            </div>

                            <div className="relative h-8 rounded-lg bg-black/[0.018] dark:bg-white/[0.03]">
                              {showDeps && item.dependsOnId && (
                                <span
                                  style={{ left: `${Math.max(0, leftPct - 2.2)}%` }}
                                  className="absolute top-1/2 h-2 w-2 -translate-y-1/2 rounded-full border-2 border-[#7C69EF] bg-white"
                                />
                              )}
                              <div
                                style={{
                                  left: `${leftPct}%`,
                                  width: `${Math.max(14, widthPct)}%`,
                                  backgroundColor: tone.bg,
                                  color: tone.text,
                                }}
                                className="absolute top-0.5 bottom-0.5 z-10 flex items-center justify-between overflow-hidden rounded-full px-3 text-[11px] font-bold shadow-xs"
                              >
                                <div
                                  style={{
                                    width: `${item.progress}%`,
                                    backgroundColor: tone.fill,
                                  }}
                                  className="pointer-events-none absolute inset-y-0 left-0 opacity-45"
                                />
                                <span className="relative truncate">{item.dateLabel}</span>
                                <span className="relative ml-2 rounded-full bg-white/90 px-1.5 py-0.2 text-[10px] font-extrabold text-[#17181E] tabular-nums">
                                  {item.progress}%
                                </span>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Bottom: Real Releases + Real Live GitHub API Feed */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
        {/* Releases */}
        <div>
          <div className="mb-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Package className="h-4 w-4 text-[#FF5500]" />
              <h3 className="font-display text-[15.5px] font-bold">Sürüm Planlaması</h3>
            </div>
            {canManage && (
              <button
                onClick={() => setShowNewRelease((v) => !v)}
                className="rounded-full bg-[#17181E] px-3 py-1 text-[11px] font-bold text-white hover:bg-[#6E56CF]"
              >
                + Sürüm ekle
              </button>
            )}
          </div>

          {showNewRelease && (
            <form onSubmit={submitRelease} className="kanbo-card mb-3 space-y-2 rounded-[16px] p-4">
              <div className="grid grid-cols-2 gap-2">
                <input
                  required
                  value={relVersion}
                  onChange={(e) => setRelVersion(e.target.value)}
                  placeholder="Sürüm (ör. v1.3.0)"
                  className={`rounded-xl border px-3 py-1.5 text-[12.5px] outline-none ${
                    darkMode ? 'border-white/10 bg-white/5 text-white' : 'border-[#E6E7EE] bg-[#FAFAFC]'
                  }`}
                />
                <input
                  value={relDate}
                  onChange={(e) => setRelDate(e.target.value)}
                  placeholder="Hedef tarih (ör. 20 Ara 2026)"
                  className={`rounded-xl border px-3 py-1.5 text-[12.5px] outline-none ${
                    darkMode ? 'border-white/10 bg-white/5 text-white' : 'border-[#E6E7EE] bg-[#FAFAFC]'
                  }`}
                />
              </div>
              <input
                value={relNotes}
                onChange={(e) => setRelNotes(e.target.value)}
                placeholder="Sürüm notları..."
                className={`w-full rounded-xl border px-3 py-1.5 text-[12.5px] outline-none ${
                  darkMode ? 'border-white/10 bg-white/5 text-white' : 'border-[#E6E7EE] bg-[#FAFAFC]'
                }`}
              />
              <div className="flex justify-end">
                <button
                  type="submit"
                  className="rounded-full bg-[#6E56CF] px-4 py-1 text-[12px] font-bold text-white"
                >
                  Sürümü kaydet
                </button>
              </div>
            </form>
          )}

          {releases.length === 0 ? (
            <div className="kanbo-card rounded-[16px] p-6 text-center text-[12.5px] opacity-65">
              Henüz sürüm planı eklenmedi.
            </div>
          ) : (
            <div className="space-y-3">
              {releases.map((rel) => (
                <div key={rel.id} className="kanbo-card rounded-[16px] p-4">
                  <div className="mb-1.5 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="font-display rounded-full bg-[#17181E] px-3 py-0.5 text-[12px] font-bold text-white dark:bg-[#FF5500]">
                        {rel.version}
                      </span>
                      <span className="text-[12px] font-semibold opacity-70">
                        Hedef: {rel.targetDate}
                      </span>
                    </div>
                    <span className="rounded-full bg-indigo-100 px-2.5 py-0.5 text-[11px] font-bold text-indigo-700">
                      {rel.status}
                    </span>
                  </div>
                  <p className="text-[12.5px] opacity-80">{rel.notes}</p>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Real Live GitHub REST API Feed */}
        <div>
          <div className="mb-3 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <GitBranch className="h-4 w-4 text-[#6E56CF]" />
              <h3 className="font-display text-[15.5px] font-bold">
                Canlı GitHub Akışı ({project.repoName})
              </h3>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                onClick={() => setShowTokenBox((v) => !v)}
                title="Gizli repo için salt-okunur GitHub token bağla"
                className="inline-flex items-center gap-1 rounded-full border border-black/10 px-2.5 py-1 text-[11px] font-semibold opacity-80 hover:opacity-100 dark:border-white/15"
              >
                <KeyRound className="h-3 w-3" />
                Token
              </button>
              <button
                onClick={() => loadGitHub()}
                className="inline-flex items-center gap-1 rounded-full bg-[#EFE9FF] px-2.5 py-1 text-[11px] font-bold text-[#6E56CF]"
              >
                <RefreshCw className={`h-3 w-3 ${ghLoading ? 'animate-spin' : ''}`} />
                Yenile
              </button>
            </div>
          </div>

          {showTokenBox && (
            <div className="kanbo-card mb-3 flex gap-2 rounded-[16px] p-3">
              <input
                type="password"
                value={ghTokenInput}
                onChange={(e) => setGhTokenInput(e.target.value)}
                placeholder="ghp_... (yalnızca bu tarayıcı oturumunda tutulur)"
                className={`flex-1 rounded-xl border px-3 py-1.5 text-[12px] outline-none ${
                  darkMode ? 'border-white/10 bg-white/5 text-white' : 'border-[#E6E7EE] bg-[#FAFAFC]'
                }`}
              />
              <button
                onClick={() => {
                  saveGitHubToken(ghTokenInput);
                  setShowTokenBox(false);
                  loadGitHub(ghTokenInput);
                }}
                className="rounded-xl bg-[#17181E] px-3.5 py-1.5 text-[12px] font-bold text-white"
              >
                Bağla
              </button>
            </div>
          )}

          {ghError ? (
            <div className="kanbo-card rounded-[16px] p-5 text-[12.5px] opacity-80">
              {ghError}
            </div>
          ) : ghItems.length === 0 ? (
            <div className="kanbo-card rounded-[16px] p-5 text-[12.5px] opacity-70">
              {ghLoading ? 'GitHub API’den canlı commit ve PR kayıtları çekiliyor...' : 'Commit veya PR bulunamadı.'}
            </div>
          ) : (
            <div className="space-y-2.5">
              {ghItems.slice(0, 8).map((ev) => (
                <a
                  key={ev.id}
                  href={ev.url}
                  target="_blank"
                  rel="noreferrer"
                  className="kanbo-card block rounded-[16px] p-3.5"
                >
                  <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-[11.5px] font-bold">
                      {ev.type === 'PR' ? (
                        <GitPullRequest className="h-3.5 w-3.5 text-[#6E56CF]" />
                      ) : (
                        <GitCommit className="h-3.5 w-3.5 text-[#0EA5E9]" />
                      )}
                      <span className="rounded-full bg-[#EFE9FF] px-2 py-0.5 text-[#6E56CF]">
                        {ev.ref}
                      </span>
                      {ev.taskKey && (
                        <span className="rounded-full bg-[#FFF0E6] px-2 py-0.5 text-[#FF5500]">
                          {ev.taskKey}
                        </span>
                      )}
                    </div>
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                      <CheckCircle2 className="h-3 w-3" />
                      {ev.status}
                    </span>
                  </div>
                  <div className="mb-1.5 flex items-center justify-between gap-2 text-[12.5px] font-semibold">
                    <span className="truncate">{ev.title}</span>
                    <ExternalLink className="h-3.5 w-3.5 shrink-0 opacity-45" />
                  </div>
                  <div className="flex items-center justify-between text-[11px] opacity-65">
                    <span>
                      {ev.authorName} · <code>{ev.branch}</code>
                    </span>
                    <span>{ev.time}</span>
                  </div>
                </a>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
