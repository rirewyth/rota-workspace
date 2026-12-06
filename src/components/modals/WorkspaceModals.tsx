import React, { useEffect, useState } from 'react';
import {
  Check,
  Copy,
  GitPullRequest,
  Search,
  Send,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import { ROLE_META, STATUS_LABELS, hasPermission } from '../../lib/rbac';
import type {
  BugReport,
  MeetingItem,
  Priority,
  Role,
  TaskItem,
  TaskStatus,
  TeamMember,
  WorkspaceProject,
} from '../../types/workspace';
import { Avatar } from '../ui/Avatar';

/* ==================== TASK DETAIL DRAWER ==================== */
export const TaskDetailDrawer: React.FC<{
  task: TaskItem | null;
  members: TeamMember[];
  currentUser: TeamMember;
  onClose: () => void;
  onUpdateStatus: (taskId: string, status: TaskStatus) => void;
  onToggleSubtask: (taskId: string, subtaskId: string) => void;
  onAddComment: (taskId: string, text: string) => void;
  onDeleteTask: (taskId: string) => void;
  darkMode: boolean;
}> = ({
  task,
  members,
  currentUser,
  onClose,
  onUpdateStatus,
  onToggleSubtask,
  onAddComment,
  onDeleteTask,
  darkMode,
}) => {
  const [comment, setComment] = useState('');
  if (!task) return null;

  const canEdit = hasPermission(currentUser, 'edit_task');
  const canDelete = hasPermission(currentUser, 'delete_task');

  const submitComment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!comment.trim()) return;
    onAddComment(task.id, comment.trim());
    setComment('');
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/35 backdrop-blur-[2px]">
      <div
        className={`flex h-full w-full max-w-lg flex-col justify-between overflow-y-auto p-6 shadow-2xl ${
          darkMode ? 'bg-[#0E131B] text-white' : 'bg-white text-[#17181E]'
        }`}
      >
        <div>
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="rounded-full bg-[#EFE9FF] px-3 py-0.5 text-[11.5px] font-bold text-[#6E56CF]">
                {task.key}
              </span>
              {task.githubPr && (
                <span className="inline-flex items-center gap-1 rounded-full bg-[#F3F4F8] px-2.5 py-0.5 text-[11px] font-bold text-[#454754]">
                  <GitPullRequest className="h-3 w-3 text-[#6E56CF]" />
                  PR {task.githubPr}
                </span>
              )}
            </div>
            <div className="flex items-center gap-1">
              {canDelete && (
                <button
                  onClick={() => {
                    onDeleteTask(task.id);
                    onClose();
                  }}
                  title="Görevi sil"
                  className="rounded-full p-2 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-500/10"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              )}
              <button
                onClick={onClose}
                className="rounded-full p-2 opacity-70 hover:bg-black/5 dark:hover:bg-white/10"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          <h2 className="font-display mb-2 text-[21px] leading-snug font-bold">{task.title}</h2>
          <p className="mb-5 text-[13px] leading-relaxed opacity-75">{task.description}</p>

          {/* Status & Metadata */}
          <div className="mb-5 grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-[11px] font-bold opacity-65">Durum</label>
              <select
                value={task.status}
                disabled={!canEdit}
                onChange={(e) => onUpdateStatus(task.id, e.target.value as TaskStatus)}
                className={`w-full rounded-xl border px-3 py-2 text-[13px] font-semibold outline-none ${
                  darkMode
                    ? 'border-white/10 bg-white/6 text-white'
                    : 'border-[#E6E7EE] bg-[#FAFAFC]'
                }`}
              >
                {(Object.keys(STATUS_LABELS) as TaskStatus[]).map((st) => (
                  <option key={st} value={st} className="text-[#17181E]">
                    {STATUS_LABELS[st]}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-bold opacity-65">
                Hedef Tarih / Puan
              </label>
              <div
                className={`rounded-xl border px-3 py-2 text-[13px] font-semibold ${
                  darkMode ? 'border-white/10 bg-white/6' : 'border-[#E6E7EE] bg-[#FAFAFC]'
                }`}
              >
                {task.dueDate} · {task.points} puan
              </div>
            </div>
          </div>

          {/* Subtasks */}
          <div className="mb-5">
            <div className="mb-2 text-[12px] font-bold">Alt Görevler</div>
            <div className="space-y-2">
              {task.subtasks.map((st) => (
                <button
                  key={st.id}
                  type="button"
                  disabled={!canEdit}
                  onClick={() => onToggleSubtask(task.id, st.id)}
                  className={`flex w-full items-center gap-2.5 rounded-xl border px-3 py-2 text-left text-[13px] transition ${
                    darkMode
                      ? 'border-white/8 bg-white/4 hover:bg-white/8'
                      : 'border-[#EFEFF5] bg-[#FAFAFD] hover:bg-white'
                  }`}
                >
                  <span
                    className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-md border ${
                      st.done
                        ? 'border-[#10B981] bg-[#10B981] text-white'
                        : 'border-slate-300 dark:border-white/20'
                    }`}
                  >
                    {st.done && <Check className="h-3 w-3" />}
                  </span>
                  <span className={st.done ? 'line-through opacity-55' : ''}>{st.title}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Comments */}
          <div>
            <div className="mb-2 text-[12px] font-bold">Yorumlar ({task.comments.length})</div>
            <div className="mb-3 space-y-2">
              {task.comments.map((cm) => {
                const author = members.find((m) => m.id === cm.authorId);
                return (
                  <div
                    key={cm.id}
                    className={`flex items-start gap-2.5 rounded-2xl p-3 text-[12.5px] ${
                      darkMode ? 'bg-white/5' : 'bg-[#F5F6FA]'
                    }`}
                  >
                    {author && <Avatar member={author} size={26} />}
                    <div>
                      <div className="text-[11px]">
                        <strong>{author?.name}</strong>{' '}
                        <span className="opacity-55">· {cm.createdAt}</span>
                      </div>
                      <div className="mt-0.5">{cm.text}</div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <form onSubmit={submitComment} className="mt-4 flex gap-2 border-t border-black/8 pt-4 dark:border-white/10">
          <input
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="Göreve yorum ekle..."
            className={`flex-1 rounded-full border px-4 py-2 text-[13px] outline-none ${
              darkMode
                ? 'border-white/10 bg-white/5 text-white'
                : 'border-[#E6E7EE] bg-[#FAFAFC]'
            }`}
          />
          <button
            type="submit"
            className="inline-flex items-center gap-1 rounded-full bg-[#17181E] px-4 py-2 text-[12.5px] font-semibold text-white hover:bg-[#6E56CF]"
          >
            <Send className="h-3.5 w-3.5" />
            Gönder
          </button>
        </form>
      </div>
    </div>
  );
};

/* ==================== NEW TASK MODAL ==================== */
export const NewTaskModal: React.FC<{
  open: boolean;
  projectId: string;
  members: TeamMember[];
  onClose: () => void;
  onCreate: (data: {
    title: string;
    description: string;
    priority: Priority;
    points: number;
    assigneeId: string;
    dueDate: string;
    tagLabel: string;
  }) => void;
  darkMode: boolean;
}> = ({ open, members, onClose, onCreate, darkMode }) => {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState<Priority>('medium');
  const [points, setPoints] = useState(5);
  const [assigneeId, setAssigneeId] = useState(members[0]?.id || 'u-mert');
  const [dueDate, setDueDate] = useState('14 Ara');
  const [tagLabel, setTagLabel] = useState('Mobil');

  if (!open) return null;

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    onCreate({ title: title.trim(), description: description.trim(), priority, points, assigneeId, dueDate, tagLabel });
    setTitle('');
    setDescription('');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-[2px]">
      <form
        onSubmit={submit}
        className={`w-full max-w-md rounded-[22px] p-6 shadow-2xl ${
          darkMode ? 'bg-[#10161F] text-white' : 'bg-white text-[#17181E]'
        }`}
      >
        <div className="mb-4 flex items-center justify-between">
          <h3 className="font-display text-[19px] font-bold">Yeni Görev Oluştur</h3>
          <button type="button" onClick={onClose} className="rounded-full p-1.5 opacity-70 hover:bg-black/5">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-3">
          <input
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Görev başlığı..."
            className={`w-full rounded-xl border px-3.5 py-2.5 text-[13px] outline-none ${
              darkMode ? 'border-white/10 bg-white/5 text-white' : 'border-[#E6E7EE] bg-[#FAFAFC]'
            }`}
          />
          <textarea
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Açıklama, kabul kriterleri..."
            className={`w-full rounded-xl border px-3.5 py-2.5 text-[13px] outline-none ${
              darkMode ? 'border-white/10 bg-white/5 text-white' : 'border-[#E6E7EE] bg-[#FAFAFC]'
            }`}
          />
          <div className="grid grid-cols-2 gap-3">
            <select
              value={priority}
              onChange={(e) => setPriority(e.target.value as Priority)}
              className={`rounded-xl border px-3 py-2 text-[13px] outline-none ${
                darkMode ? 'border-white/10 bg-[#141A22] text-white' : 'border-[#E6E7EE] bg-[#FAFAFC]'
              }`}
            >
              <option value="critical">Kritik</option>
              <option value="high">Yüksek</option>
              <option value="medium">Orta</option>
              <option value="low">Düşük</option>
            </select>
            <select
              value={assigneeId}
              onChange={(e) => setAssigneeId(e.target.value)}
              className={`rounded-xl border px-3 py-2 text-[13px] outline-none ${
                darkMode ? 'border-white/10 bg-[#141A22] text-white' : 'border-[#E6E7EE] bg-[#FAFAFC]'
              }`}
            >
              {members.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </select>
            <input
              value={tagLabel}
              onChange={(e) => setTagLabel(e.target.value)}
              placeholder="Etiket (Mobil, Web, Backend)"
              className={`rounded-xl border px-3 py-2 text-[13px] outline-none ${
                darkMode ? 'border-white/10 bg-white/5 text-white' : 'border-[#E6E7EE] bg-[#FAFAFC]'
              }`}
            />
            <div className="flex gap-2">
              <input
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                placeholder="Tarih"
                className={`w-full rounded-xl border px-3 py-2 text-[13px] outline-none ${
                  darkMode ? 'border-white/10 bg-white/5 text-white' : 'border-[#E6E7EE] bg-[#FAFAFC]'
                }`}
              />
              <input
                type="number"
                min={1}
                max={21}
                value={points}
                onChange={(e) => setPoints(Number(e.target.value))}
                className={`w-16 rounded-xl border px-2 py-2 text-center text-[13px] outline-none ${
                  darkMode ? 'border-white/10 bg-white/5 text-white' : 'border-[#E6E7EE] bg-[#FAFAFC]'
                }`}
              />
            </div>
          </div>
        </div>

        <div className="mt-5 flex justify-end gap-2">
          <button type="button" onClick={onClose} className="rounded-full px-4 py-2 text-[12.5px] font-semibold opacity-70">
            Vazgeç
          </button>
          <button
            type="submit"
            className="rounded-full bg-[#17181E] px-5 py-2 text-[12.5px] font-bold text-white hover:bg-[#6E56CF] dark:bg-[#FF5500]"
          >
            Görevi ekle
          </button>
        </div>
      </form>
    </div>
  );
};

/* ==================== EXTERNAL INVITE MODAL (SECTION 5) ==================== */
export const InviteModal: React.FC<{
  open: boolean;
  projects: WorkspaceProject[];
  activeProjectId: string;
  onClose: () => void;
  onSendInvite: (data: {
    name: string;
    email: string;
    role: Role;
    projectIds: string[];
    expiresDays: number;
  }) => Promise<{ url: string; token: string }>;
  darkMode: boolean;
}> = ({ open, projects, activeProjectId, onClose, onSendInvite, darkMode }) => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<Role>('developer');
  const [selectedProjectIds, setSelectedProjectIds] = useState<string[]>(
    activeProjectId ? [activeProjectId] : []
  );
  const [expiresDays, setExpiresDays] = useState(3);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [createdInvite, setCreatedInvite] = useState<{ url: string; token: string; email: string } | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (open) {
      setError(null);
      setCreatedInvite(null);
      setCopied(false);
      if (activeProjectId) {
        setSelectedProjectIds([activeProjectId]);
      } else if (projects[0]) {
        setSelectedProjectIds([projects[0].id]);
      }
    }
  }, [open, activeProjectId, projects]);

  if (!open) return null;

  const toggleProject = (pid: string) => {
    setSelectedProjectIds((prev) =>
      prev.includes(pid) ? prev.filter((id) => id !== pid) : [...prev, pid]
    );
  };

  const handleCopy = (text: string) => {
    navigator.clipboard?.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!email.trim()) {
      setError('Lütfen bir e-posta adresi girin.');
      return;
    }
    if (selectedProjectIds.length === 0) {
      setError('En az 1 çalışma alanı seçmelisiniz.');
      return;
    }

    setSaving(true);
    try {
      const res = await onSendInvite({
        name: name.trim() || email.split('@')[0],
        email: email.trim(),
        role,
        projectIds: selectedProjectIds,
        expiresDays,
      });
      setCreatedInvite({ ...res, email: email.trim() });
      navigator.clipboard?.writeText(res.url).catch(() => {});
      setName('');
      setEmail('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Davet oluşturulamadı.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-[2px]">
      <div
        className={`w-full max-w-md rounded-[22px] p-6 shadow-2xl ${
          darkMode ? 'bg-[#10161F] text-white' : 'bg-white text-[#17181E]'
        }`}
      >
        <div className="mb-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-[#6E56CF]" />
            <h3 className="font-display text-[19px] font-bold">Güvenli Kullanıcı Daveti</h3>
          </div>
          <button type="button" onClick={onClose} className="rounded-full p-1.5 opacity-70 hover:bg-black/5">
            <X className="h-4 w-4" />
          </button>
        </div>

        {createdInvite ? (
          <div className="space-y-4">
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-[13px] text-emerald-900">
              <div className="mb-1 flex items-center gap-1.5 font-bold">
                <Check className="h-4 w-4 text-emerald-600" />
                Davet Linki Hazır!
              </div>
              <p className="text-[12px] leading-relaxed">
                <strong>{createdInvite.email}</strong> için tek kullanımlık davet oluşturuldu.
                Aşağıdaki linki arkadaşına gönder:
              </p>
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-bold opacity-65">Davet Linki</label>
              <div className="flex gap-2">
                <input
                  readOnly
                  value={createdInvite.url}
                  onFocus={(e) => e.target.select()}
                  className={`flex-1 rounded-xl border px-3 py-2 text-[12px] font-medium outline-none ${
                    darkMode ? 'border-white/10 bg-white/5 text-white' : 'border-[#E6E7EE] bg-[#FAFAFC]'
                  }`}
                />
                <button
                  type="button"
                  onClick={() => handleCopy(createdInvite.url)}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-[#6E56CF] px-3.5 py-2 text-[12px] font-bold text-white hover:bg-[#5E47BF]"
                >
                  <Copy className="h-3.5 w-3.5" />
                  {copied ? 'Kopyalandı!' : 'Kopyala'}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between rounded-xl border border-black/8 px-3 py-2 text-[12px] dark:border-white/10">
              <span className="opacity-70">Davet Kodu:</span>
              <code className="font-bold text-[#6E56CF]">{createdInvite.token}</code>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
              <a
                href={`https://wa.me/?text=${encodeURIComponent(
                  `ROTA+ Workspace davet linkin:\n${createdInvite.url}`
                )}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full bg-[#25D366] px-4 py-2 text-[12.5px] font-bold text-white hover:opacity-90"
              >
                WhatsApp&apos;tan Gönder
              </a>
              <button
                type="button"
                onClick={onClose}
                className="rounded-full bg-[#17181E] px-5 py-2 text-[12.5px] font-bold text-white dark:bg-[#FF5500]"
              >
                Tamam
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={submit}>
            <p className="mb-4 text-[12px] opacity-70">
              En az yetki ilkesi: Davet edilen kullanıcı yalnızca aşağıda işaretlenen çalışma
              alanlarına süreli ve tek kullanımlık link ile erişebilir.
            </p>

            {error && (
              <div className="mb-3 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-[12px] font-semibold text-rose-700">
                {error}
              </div>
            )}

            <div className="space-y-3">
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ad Soyad (ör. Bora Keser)"
                className={`w-full rounded-xl border px-3.5 py-2 text-[13px] outline-none ${
                  darkMode ? 'border-white/10 bg-white/5 text-white' : 'border-[#E6E7EE] bg-[#FAFAFC]'
                }`}
              />
              <input
                required
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Arkadaşının Google e-posta adresi..."
                className={`w-full rounded-xl border px-3.5 py-2 text-[13px] outline-none ${
                  darkMode ? 'border-white/10 bg-white/5 text-white' : 'border-[#E6E7EE] bg-[#FAFAFC]'
                }`}
              />

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-[11px] font-bold opacity-65">Rol</label>
                  <select
                    value={role}
                    onChange={(e) => setRole(e.target.value as Role)}
                    className={`w-full rounded-xl border px-3 py-2 text-[12.5px] outline-none ${
                      darkMode ? 'border-white/10 bg-[#141A22] text-white' : 'border-[#E6E7EE] bg-[#FAFAFC]'
                    }`}
                  >
                    {(Object.keys(ROLE_META) as Role[]).map((r) => (
                      <option key={r} value={r}>
                        {ROLE_META[r].label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-bold opacity-65">Link geçerliliği</label>
                  <select
                    value={expiresDays}
                    onChange={(e) => setExpiresDays(Number(e.target.value))}
                    className={`w-full rounded-xl border px-3 py-2 text-[12.5px] outline-none ${
                      darkMode ? 'border-white/10 bg-[#141A22] text-white' : 'border-[#E6E7EE] bg-[#FAFAFC]'
                    }`}
                  >
                    <option value={1}>24 saat (Tek kullanım)</option>
                    <option value={3}>3 gün (Tek kullanım)</option>
                    <option value={7}>7 gün</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-[11px] font-bold opacity-65">
                  İzin Verilen Çalışma Alanları
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {projects.map((p) => {
                    const checked = selectedProjectIds.includes(p.id);
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => toggleProject(p.id)}
                        className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-left text-[12px] font-semibold transition ${
                          checked
                            ? 'border-[#6E56CF] bg-[#EFE9FF] text-[#5B3FD9] dark:bg-[#6E56CF]/20 dark:text-violet-200'
                            : darkMode
                              ? 'border-white/10 bg-white/4'
                              : 'border-[#E6E7EE] bg-[#FAFAFC]'
                        }`}
                      >
                        <span className="h-2 w-2 rounded-full" style={{ backgroundColor: p.color }} />
                        <span className="truncate">{p.name}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="mt-5 flex justify-end gap-2">
              <button type="button" onClick={onClose} className="rounded-full px-4 py-2 text-[12.5px] font-semibold opacity-70">
                İptal
              </button>
              <button
                type="submit"
                disabled={saving}
                className="rounded-full bg-[#17181E] px-5 py-2 text-[12.5px] font-bold text-white hover:bg-[#6E56CF] disabled:opacity-50 dark:bg-[#FF5500]"
              >
                {saving ? 'Oluşturuluyor...' : 'Davet linki oluştur'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};

/* ==================== COMMAND PALETTE (⌘K) ==================== */
export const CommandPalette: React.FC<{
  open: boolean;
  onClose: () => void;
  tasks: TaskItem[];
  bugs: BugReport[];
  meetings: MeetingItem[];
  onPickTask: (task: TaskItem) => void;
  onJumpTab: (tab: 'issues' | 'meetings') => void;
  darkMode: boolean;
}> = ({ open, onClose, tasks, bugs, meetings, onPickTask, onJumpTab, darkMode }) => {
  const [query, setQuery] = useState('');
  if (!open) return null;

  const q = query.trim().toLowerCase();
  const matchedTasks = tasks
    .filter((t) => !q || t.title.toLowerCase().includes(q) || t.key.toLowerCase().includes(q))
    .slice(0, 5);
  const matchedBugs = bugs
    .filter((b) => !q || b.title.toLowerCase().includes(q) || b.key.toLowerCase().includes(q))
    .slice(0, 3);
  const matchedMeetings = meetings
    .filter((m) => !q || m.title.toLowerCase().includes(q))
    .slice(0, 2);

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/40 p-4 pt-20 backdrop-blur-[2px]"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`w-full max-w-lg overflow-hidden rounded-[22px] shadow-2xl ${
          darkMode ? 'bg-[#10161F] text-white' : 'bg-white text-[#17181E]'
        }`}
      >
        <div className="flex items-center gap-3 border-b border-black/8 px-4 py-3.5 dark:border-white/10">
          <Search className="h-4 w-4 opacity-60" />
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Görev kodu (ROT-144), hata veya toplantı ara..."
            className="flex-1 bg-transparent text-[14px] outline-none"
          />
          <button onClick={onClose} className="rounded-md px-1.5 py-0.5 text-[11px] opacity-60">
            ESC
          </button>
        </div>

        <div className="max-h-[380px] space-y-3 overflow-y-auto p-3 text-[13px]">
          {matchedTasks.length > 0 && (
            <div>
              <div className="mb-1 px-2 text-[10.5px] font-bold opacity-55">GÖREVLER</div>
              {matchedTasks.map((t) => (
                <button
                  key={t.id}
                  onClick={() => {
                    onPickTask(t);
                    onClose();
                  }}
                  className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left hover:bg-[#F3F1FD] dark:hover:bg-white/8"
                >
                  <span className="truncate font-semibold">{t.title}</span>
                  <span className="ml-2 shrink-0 text-[11px] font-bold text-[#6E56CF]">{t.key}</span>
                </button>
              ))}
            </div>
          )}

          {matchedBugs.length > 0 && (
            <div>
              <div className="mb-1 px-2 text-[10.5px] font-bold opacity-55">HATALAR</div>
              {matchedBugs.map((b) => (
                <button
                  key={b.id}
                  onClick={() => {
                    onJumpTab('issues');
                    onClose();
                  }}
                  className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left hover:bg-rose-50 dark:hover:bg-white/8"
                >
                  <span className="truncate font-semibold">{b.title}</span>
                  <span className="ml-2 shrink-0 text-[11px] font-bold text-rose-600">{b.key}</span>
                </button>
              ))}
            </div>
          )}

          {matchedMeetings.length > 0 && (
            <div>
              <div className="mb-1 px-2 text-[10.5px] font-bold opacity-55">TOPLANTILAR</div>
              {matchedMeetings.map((m) => (
                <button
                  key={m.id}
                  onClick={() => {
                    onJumpTab('meetings');
                    onClose();
                  }}
                  className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left hover:bg-[#FFF6EB] dark:hover:bg-white/8"
                >
                  <span className="truncate font-semibold">{m.title}</span>
                  <span className="ml-2 shrink-0 text-[11px] opacity-60">{m.date}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
