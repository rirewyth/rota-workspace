import React, { useState } from 'react';
import {
  ArrowRightCircle,
  Bug,
  CheckCircle2,
  LifeBuoy,
  Lightbulb,
  Plus,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import { PRIORITY_META, hasPermission } from '../../lib/rbac';
import { toMillis } from '../../lib/firebase';
import type {
  BugReport,
  FeatureRequest,
  Priority,
  SupportTicketItem,
  TeamMember,
} from '../../types/workspace';
import { Avatar } from '../ui/Avatar';

interface IssuesViewProps {
  projectId: string;
  bugs: BugReport[];
  features: FeatureRequest[];
  supportTickets: SupportTicketItem[];
  linkedTicketIds: Set<string>;
  members: TeamMember[];
  currentUser: TeamMember;
  onAddBug: (bug: Omit<BugReport, 'id' | 'key' | 'createdAt'>) => void;
  onAddFeature: (feat: Omit<FeatureRequest, 'id' | 'key' | 'createdAt'>) => void;
  onUpdateBugStatus: (bugId: string, status: BugReport['status']) => void;
  onConvertBugToTask: (bug: BugReport) => void;
  onConvertFeatureToTask: (feat: FeatureRequest) => void;
  onConvertTicketToTask: (ticket: SupportTicketItem) => void;
  darkMode: boolean;
}

export const IssuesView: React.FC<IssuesViewProps> = ({
  projectId,
  bugs,
  features,
  supportTickets,
  linkedTicketIds,
  members,
  currentUser,
  onAddBug,
  onAddFeature,
  onUpdateBugStatus,
  onConvertBugToTask,
  onConvertFeatureToTask,
  onConvertTicketToTask,
  darkMode,
}) => {
  const [subTab, setSubTab] = useState<'bugs' | 'features' | 'tickets'>('bugs');
  const [showForm, setShowForm] = useState(false);

  const [title, setTitle] = useState('');
  const [platform, setPlatform] = useState('Mobil · Flutter');
  const [severity, setSeverity] = useState<Priority>('high');
  const [steps, setSteps] = useState('');
  const [expected, setExpected] = useState('');
  const [actual, setActual] = useState('');
  const [assigneeId, setAssigneeId] = useState(members[0]?.id || currentUser.id);

  const canReport = hasPermission(currentUser, 'report_bug');
  const canVerify = hasPermission(currentUser, 'verify_bug') || currentUser.role === 'super_admin';

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    if (subTab === 'bugs') {
      onAddBug({
        projectId,
        title: title.trim(),
        description: actual.trim() || title.trim(),
        platform: platform.trim() || 'ROTA+',
        stepsToReproduce: steps
          .split('\n')
          .map((s) => s.trim())
          .filter(Boolean),
        expectedBehavior: expected.trim() || 'Hatasız çalışması bekleniyor.',
        actualBehavior: actual.trim() || 'Beklenmeyen davranış gözlendi.',
        severity,
        status: 'Açık',
        assigneeId: assigneeId || currentUser.id,
        reporterId: currentUser.id,
      });
    } else if (subTab === 'features') {
      onAddFeature({
        projectId,
        title: title.trim(),
        rationale: actual.trim() || 'Ürün geliştirmesi.',
        expectedBehavior: expected.trim() || 'Özellik beklenildiği gibi çalışır.',
        module: platform.trim() || 'ROTA+',
        priority: severity,
        requesterId: currentUser.id,
        decision: 'Değerlendirmede',
      });
    }

    setTitle('');
    setSteps('');
    setExpected('');
    setActual('');
    setShowForm(false);
  };

  return (
    <div className="p-5 sm:p-6">
      {/* Header Bar */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div
          className={`inline-flex flex-wrap items-center gap-1 rounded-full p-1 text-[12.5px] font-semibold ${
            darkMode ? 'bg-white/6' : 'bg-[#F3F4F8]'
          }`}
        >
          <button
            onClick={() => setSubTab('bugs')}
            className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 transition ${
              subTab === 'bugs'
                ? darkMode
                  ? 'bg-[#FF5500] text-white'
                  : 'bg-white text-[#17181E] shadow-xs'
                : darkMode
                  ? 'text-slate-400'
                  : 'text-[#6B6E80]'
            }`}
          >
            <Bug className="h-3.5 w-3.5" />
            Hata Kayıtları ({bugs.length})
          </button>
          <button
            onClick={() => setSubTab('features')}
            className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 transition ${
              subTab === 'features'
                ? darkMode
                  ? 'bg-[#FF5500] text-white'
                  : 'bg-white text-[#17181E] shadow-xs'
                : darkMode
                  ? 'text-slate-400'
                  : 'text-[#6B6E80]'
            }`}
          >
            <Lightbulb className="h-3.5 w-3.5" />
            Özellik Talepleri ({features.length})
          </button>
          <button
            onClick={() => {
              setSubTab('tickets');
              setShowForm(false);
            }}
            className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 transition ${
              subTab === 'tickets'
                ? darkMode
                  ? 'bg-[#FF5500] text-white'
                  : 'bg-white text-[#17181E] shadow-xs'
                : darkMode
                  ? 'text-slate-400'
                  : 'text-[#6B6E80]'
            }`}
          >
            <LifeBuoy className="h-3.5 w-3.5" />
            ROTA+ Canlı Destek ({supportTickets.length})
          </button>
        </div>

        {subTab !== 'tickets' && (
          <button
            onClick={() => setShowForm((v) => !v)}
            disabled={!canReport}
            className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-[12.5px] font-semibold transition ${
              canReport
                ? darkMode
                  ? 'bg-[#FF5500] text-white hover:bg-[#ff681d]'
                  : 'bg-[#17181E] text-white hover:bg-[#2B2D38]'
                : 'cursor-not-allowed bg-slate-200 text-slate-400'
            }`}
          >
            <Plus className="h-3.5 w-3.5" />
            {subTab === 'bugs' ? 'Yeni hata kaydı' : 'Yeni özellik talebi'}
          </button>
        )}
      </div>

      {/* Inline Creation Card */}
      {showForm && subTab !== 'tickets' && (
        <form onSubmit={handleSubmit} className="kanbo-card mb-5 rounded-[20px] p-5">
          <h3 className="font-display mb-3 text-[16px] font-bold">
            {subTab === 'bugs' ? 'Hata Kaydı Oluştur' : 'Özellik Talebi Oluştur'}
          </h3>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            <input
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={subTab === 'bugs' ? 'Hata başlığı...' : 'Özellik talebi başlığı...'}
              className={`rounded-xl border px-3 py-2 text-[13px] outline-none md:col-span-2 ${
                darkMode
                  ? 'border-white/10 bg-white/5 text-white'
                  : 'border-[#E6E7EE] bg-[#FAFAFC]'
              }`}
            />
            <select
              value={severity}
              onChange={(e) => setSeverity(e.target.value as Priority)}
              className={`rounded-xl border px-3 py-2 text-[13px] outline-none ${
                darkMode
                  ? 'border-white/10 bg-[#141A22] text-white'
                  : 'border-[#E6E7EE] bg-[#FAFAFC]'
              }`}
            >
              <option value="critical">Kritik Önem</option>
              <option value="high">Yüksek Önem</option>
              <option value="medium">Orta Önem</option>
              <option value="low">Düşük Önem</option>
            </select>
            <input
              value={platform}
              onChange={(e) => setPlatform(e.target.value)}
              placeholder="Etkilenen platform / modül"
              className={`rounded-xl border px-3 py-2 text-[13px] outline-none ${
                darkMode
                  ? 'border-white/10 bg-white/5 text-white'
                  : 'border-[#E6E7EE] bg-[#FAFAFC]'
              }`}
            />
            <input
              value={expected}
              onChange={(e) => setExpected(e.target.value)}
              placeholder="Beklenen davranış..."
              className={`rounded-xl border px-3 py-2 text-[13px] outline-none ${
                darkMode
                  ? 'border-white/10 bg-white/5 text-white'
                  : 'border-[#E6E7EE] bg-[#FAFAFC]'
              }`}
            />
            <select
              value={assigneeId}
              onChange={(e) => setAssigneeId(e.target.value)}
              className={`rounded-xl border px-3 py-2 text-[13px] outline-none ${
                darkMode
                  ? 'border-white/10 bg-[#141A22] text-white'
                  : 'border-[#E6E7EE] bg-[#FAFAFC]'
              }`}
            >
              {members.map((m) => (
                <option key={m.id} value={m.id}>
                  Sorumlu: {m.name}
                </option>
              ))}
            </select>
            <textarea
              rows={2}
              value={actual}
              onChange={(e) => setActual(e.target.value)}
              placeholder={
                subTab === 'bugs'
                  ? 'Gerçekleşen davranış / detay...'
                  : 'Kullanım amacı ve gerekçe...'
              }
              className={`rounded-xl border px-3 py-2 text-[13px] outline-none md:col-span-2 ${
                darkMode
                  ? 'border-white/10 bg-white/5 text-white'
                  : 'border-[#E6E7EE] bg-[#FAFAFC]'
              }`}
            />
            {subTab === 'bugs' && (
              <textarea
                rows={2}
                value={steps}
                onChange={(e) => setSteps(e.target.value)}
                placeholder="Tekrarlama adımları (her satıra 1 adım)"
                className={`rounded-xl border px-3 py-2 text-[13px] outline-none ${
                  darkMode
                    ? 'border-white/10 bg-white/5 text-white'
                    : 'border-[#E6E7EE] bg-[#FAFAFC]'
                }`}
              />
            )}
          </div>
          <div className="mt-3 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="rounded-full px-4 py-1.5 text-[12.5px] font-semibold text-[#6B6E80]"
            >
              İptal
            </button>
            <button
              type="submit"
              className="rounded-full bg-[#6E56CF] px-4 py-1.5 text-[12.5px] font-semibold text-white hover:bg-[#5E47BF]"
            >
              Firestore&apos;a kaydet
            </button>
          </div>
        </form>
      )}

      {/* TAB 1: BUGS */}
      {subTab === 'bugs' && (
        bugs.length === 0 ? (
          <div className="kanbo-card rounded-[20px] p-10 text-center">
            <Bug className="mx-auto mb-2 h-8 w-8 text-[#6E56CF] opacity-70" />
            <div className="font-display text-[16px] font-bold">Henüz hata kaydı yok</div>
            <p className="mt-1 text-[13px] opacity-70">
              Yeni bir hata kaydı ekleyebilir veya &quot;ROTA+ Canlı Destek&quot; sekmesinden gerçek kullanıcı
              bildirimlerini inceleyebilirsin.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {bugs.map((bug) => {
              const pri = PRIORITY_META[bug.severity] || PRIORITY_META.medium;
              const assignee = members.find((m) => m.id === bug.assigneeId);
              const reporter = members.find((m) => m.id === bug.reporterId);

              return (
                <div key={bug.id} className="kanbo-card rounded-[18px] p-4">
                  <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 px-2.5 py-0.5 text-[11px] font-bold text-rose-700">
                        <ShieldAlert className="h-3 w-3" />
                        {bug.key}
                      </span>
                      <span
                        style={{ backgroundColor: pri.bg, color: pri.color }}
                        className="rounded-full px-2.5 py-0.5 text-[11px] font-bold"
                      >
                        {pri.label}
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                          darkMode ? 'bg-white/8 text-slate-300' : 'bg-[#F3F4F8] text-[#5B5E70]'
                        }`}
                      >
                        {bug.platform}
                      </span>
                    </div>

                    <select
                      value={bug.status}
                      disabled={!canVerify && bug.status === 'Doğrulandı'}
                      onChange={(e) =>
                        onUpdateBugStatus(bug.id, e.target.value as BugReport['status'])
                      }
                      className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold outline-none ${
                        bug.status === 'Doğrulandı' || bug.status === 'Çözüldü'
                          ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                          : 'border-amber-200 bg-amber-50 text-amber-800'
                      }`}
                    >
                      <option value="Açık">Açık</option>
                      <option value="İnceleniyor">İnceleniyor</option>
                      <option value="Çözüldü">Çözüldü</option>
                      <option value="Doğrulandı">Doğrulandı (QA)</option>
                    </select>
                  </div>

                  <h3 className="font-display mb-1.5 text-[15.5px] font-bold">{bug.title}</h3>
                  <p className={`mb-3 text-[12.5px] ${darkMode ? 'text-slate-400' : 'text-[#66697A]'}`}>
                    {bug.description}
                  </p>

                  <div
                    className={`mb-3 grid grid-cols-1 gap-2 rounded-xl p-3 text-[12px] sm:grid-cols-2 ${
                      darkMode ? 'bg-white/4' : 'bg-[#F8F8FC]'
                    }`}
                  >
                    <div>
                      <div className="mb-0.5 text-[10.5px] font-bold text-emerald-600">
                        Beklenen davranış
                      </div>
                      <div>{bug.expectedBehavior}</div>
                    </div>
                    <div>
                      <div className="mb-0.5 text-[10.5px] font-bold text-rose-600">
                        Gerçekleşen davranış
                      </div>
                      <div>{bug.actualBehavior}</div>
                    </div>
                  </div>

                  {(bug.stepsToReproduce || []).length > 0 && (
                    <ol className="mb-3 list-decimal space-y-0.5 pl-4 text-[12px] opacity-85">
                      {bug.stepsToReproduce.map((st, idx) => (
                        <li key={idx}>{st}</li>
                      ))}
                    </ol>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-black/6 pt-3 dark:border-white/8">
                    <div className="flex items-center gap-2 text-[11.5px]">
                      {assignee && <Avatar member={assignee} size={24} />}
                      <span className="font-semibold">{assignee?.name || 'Atanmadı'}</span>
                      <span className="opacity-50">·</span>
                      <span className="opacity-70">Bildiren: {reporter?.name || 'Üye'}</span>
                    </div>

                    {bug.linkedTaskId ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#EFE9FF] px-2.5 py-1 text-[11px] font-bold text-[#6E56CF]">
                        <CheckCircle2 className="h-3 w-3" />
                        Panoya bağlı
                      </span>
                    ) : (
                      <button
                        onClick={() => onConvertBugToTask(bug)}
                        className="inline-flex items-center gap-1 rounded-full bg-[#17181E] px-3 py-1 text-[11px] font-semibold text-white transition hover:bg-[#6E56CF]"
                      >
                        <ArrowRightCircle className="h-3.5 w-3.5" />
                        Göreve dönüştür
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )
      )}

      {/* TAB 2: FEATURES */}
      {subTab === 'features' && (
        features.length === 0 ? (
          <div className="kanbo-card rounded-[20px] p-10 text-center">
            <Lightbulb className="mx-auto mb-2 h-8 w-8 text-[#6E56CF] opacity-70" />
            <div className="font-display text-[16px] font-bold">Henüz özellik talebi yok</div>
            <p className="mt-1 text-[13px] opacity-70">
              Yeni bir özellik fikri veya geliştirme talebi ekleyerek yol haritana bağlayabilirsin.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {features.map((feat) => {
              const pri = PRIORITY_META[feat.priority] || PRIORITY_META.medium;
              const requester = members.find((m) => m.id === feat.requesterId);

              return (
                <div key={feat.id} className="kanbo-card rounded-[18px] p-4">
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#EFE9FF] px-2.5 py-0.5 text-[11px] font-bold text-[#6E56CF]">
                        <Sparkles className="h-3 w-3" />
                        {feat.key}
                      </span>
                      <span
                        style={{ backgroundColor: pri.bg, color: pri.color }}
                        className="rounded-full px-2.5 py-0.5 text-[11px] font-bold"
                      >
                        {pri.label}
                      </span>
                      <span className="rounded-full bg-[#F3F4F8] px-2.5 py-0.5 text-[11px] font-semibold text-[#5B5E70]">
                        {feat.module}
                      </span>
                    </div>
                    <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700">
                      {feat.decision}
                    </span>
                  </div>

                  <h3 className="font-display mb-1.5 text-[15.5px] font-bold">{feat.title}</h3>
                  <p className={`mb-2 text-[12.5px] ${darkMode ? 'text-slate-400' : 'text-[#66697A]'}`}>
                    <strong>Gerekçe:</strong> {feat.rationale}
                  </p>
                  <p className={`mb-3 text-[12.5px] ${darkMode ? 'text-slate-400' : 'text-[#66697A]'}`}>
                    <strong>Beklenen:</strong> {feat.expectedBehavior}
                  </p>

                  <div className="flex items-center justify-between border-t border-black/6 pt-3 dark:border-white/8">
                    <div className="flex items-center gap-2 text-[11.5px]">
                      {requester && <Avatar member={requester} size={24} />}
                      <span>Talep: {requester?.name || 'Üye'}</span>
                    </div>
                    {feat.linkedTaskId ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#E6FAF2] px-2.5 py-1 text-[11px] font-bold text-[#059669]">
                        <CheckCircle2 className="h-3 w-3" />
                        Panoya eklendi
                      </span>
                    ) : (
                      <button
                        onClick={() => onConvertFeatureToTask(feat)}
                        className="inline-flex items-center gap-1 rounded-full bg-[#17181E] px-3 py-1 text-[11px] font-semibold text-white transition hover:bg-[#6E56CF]"
                      >
                        <ArrowRightCircle className="h-3.5 w-3.5" />
                        Göreve aktar
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )
      )}

      {/* TAB 3: REAL LIVE ROTA+ MOBILE SUPPORT TICKETS */}
      {subTab === 'tickets' && (
        supportTickets.length === 0 ? (
          <div className="kanbo-card rounded-[20px] p-10 text-center">
            <LifeBuoy className="mx-auto mb-2 h-8 w-8 text-[#0EA5E9] opacity-70" />
            <div className="font-display text-[16px] font-bold">
              ROTA+ destek talebi bulunamadı
            </div>
            <p className="mt-1 text-[13px] opacity-70">
              ROTA+ mobil uygulamasından kullanıcılar destek veya hata bildirimi gönderdiğinde
              burada canlı olarak görünür.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {supportTickets.map((tk) => {
              const ms = toMillis(tk.timestamp);
              const dateStr = ms
                ? new Date(ms).toLocaleString('tr-TR', {
                    day: '2-digit',
                    month: 'short',
                    hour: '2-digit',
                    minute: '2-digit',
                  })
                : '';
              const isLinked = linkedTicketIds.has(tk.id);

              return (
                <div key={tk.id} className="kanbo-card rounded-[18px] p-4">
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#E6F5FF] px-2.5 py-0.5 text-[11px] font-bold text-[#0369A1]">
                        <LifeBuoy className="h-3 w-3" />
                        ROTA+ Canlı Talep
                      </span>
                      {tk.category && (
                        <span className="rounded-full bg-[#F3F4F8] px-2.5 py-0.5 text-[11px] font-semibold text-[#5B5E70]">
                          {tk.category}
                        </span>
                      )}
                    </div>
                    <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[10.5px] font-bold text-amber-800">
                      {tk.status || 'AÇIK'}
                    </span>
                  </div>

                  <h3 className="font-display mb-1 text-[15px] font-bold">
                    {tk.subject || 'Kullanıcı Destek Bildirimi'}
                  </h3>
                  <p className="mb-3 text-[12.5px] opacity-80">{tk.message || '—'}</p>

                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-black/6 pt-3 text-[11.5px] dark:border-white/8">
                    <span className="opacity-70">
                      {tk.userName || tk.userEmail || 'ROTA+ Kullanıcısı'}{' '}
                      {dateStr ? `· ${dateStr}` : ''}
                    </span>

                    {isLinked ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#E6FAF2] px-2.5 py-1 text-[11px] font-bold text-[#059669]">
                        <CheckCircle2 className="h-3 w-3" />
                        Panoya aktarıldı
                      </span>
                    ) : (
                      <button
                        onClick={() => onConvertTicketToTask(tk)}
                        className="inline-flex items-center gap-1 rounded-full bg-[#17181E] px-3 py-1 text-[11px] font-semibold text-white transition hover:bg-[#6E56CF]"
                      >
                        <ArrowRightCircle className="h-3.5 w-3.5" />
                        Göreve dönüştür
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )
      )}
    </div>
  );
};
