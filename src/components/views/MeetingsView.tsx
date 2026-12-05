import React, { useState } from 'react';
import {
  ArrowRightCircle,
  Calendar,
  Check,
  CheckCheck,
  Plus,
  Send,
  Sparkles,
} from 'lucide-react';
import { PRIORITY_META, hasPermission } from '../../lib/rbac';
import type { MeetingAction, MeetingItem, Priority, TeamMember } from '../../types/workspace';
import { Avatar, AvatarGroup } from '../ui/Avatar';

interface MeetingsViewProps {
  meetings: MeetingItem[];
  members: TeamMember[];
  currentUser: TeamMember;
  onToggleAgenda: (meetingId: string, agendaId: string) => void;
  onAddAgendaItem: (meetingId: string, text: string) => void;
  onAddDecision: (meetingId: string, text: string) => void;
  onAddAction: (meetingId: string, text: string, assigneeId: string, priority: Priority) => void;
  onConvertActionToTask: (meetingId: string, action: MeetingAction) => void;
  onSendMessage: (meetingId: string, text: string) => void;
  onMarkAllRead: () => void;
  onCreateMeeting: (title: string, date: string, time: string, summary: string) => void;
  darkMode: boolean;
}

export const MeetingsView: React.FC<MeetingsViewProps> = ({
  meetings,
  members,
  currentUser,
  onToggleAgenda,
  onAddAgendaItem,
  onAddDecision,
  onAddAction,
  onConvertActionToTask,
  onSendMessage,
  onMarkAllRead,
  onCreateMeeting,
  darkMode,
}) => {
  const [selectedId, setSelectedId] = useState(meetings[0]?.id || '');
  const [filter, setFilter] = useState<'all' | 'upcoming' | 'done'>('all');
  const [replyText, setReplyText] = useState('');
  const [decisionInput, setDecisionInput] = useState('');
  const [showDecisionBox, setShowDecisionBox] = useState(false);
  const [agendaInput, setAgendaInput] = useState('');
  const [actionInput, setActionInput] = useState('');
  const [actionAssignee, setActionAssignee] = useState(members[0]?.id || currentUser.id);
  const [showNewMeeting, setShowNewMeeting] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newDate, setNewDate] = useState(
    new Date().toLocaleDateString('tr-TR', { day: 'numeric', month: 'short', year: 'numeric' })
  );
  const [newTime, setNewTime] = useState('15:00 – 16:00');
  const [newSummary, setNewSummary] = useState('');

  const canManage = hasPermission(currentUser, 'manage_meetings');

  const filtered = meetings.filter((m) => {
    if (filter === 'upcoming') return m.status !== 'Tamamlandı';
    if (filter === 'done') return m.status === 'Tamamlandı';
    return true;
  });

  const activeMeeting =
    filtered.find((m) => m.id === selectedId) || filtered[0] || meetings[0] || null;

  const handleSend = (text?: string) => {
    const val = (text ?? replyText).trim();
    if (!val || !activeMeeting) return;
    onSendMessage(activeMeeting.id, val);
    setReplyText('');
  };

  const handleAddDecisionSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!decisionInput.trim() || !activeMeeting) return;
    onAddDecision(activeMeeting.id, decisionInput.trim());
    setDecisionInput('');
    setShowDecisionBox(false);
  };

  const handleAddAgendaSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!agendaInput.trim() || !activeMeeting) return;
    onAddAgendaItem(activeMeeting.id, agendaInput.trim());
    setAgendaInput('');
  };

  const handleAddActionSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!actionInput.trim() || !activeMeeting) return;
    onAddAction(activeMeeting.id, actionInput.trim(), actionAssignee || currentUser.id, 'high');
    setActionInput('');
  };

  const handleCreateMeetingSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    onCreateMeeting(newTitle.trim(), newDate, newTime, newSummary.trim());
    setNewTitle('');
    setNewSummary('');
    setShowNewMeeting(false);
  };

  return (
    <div className="p-5 sm:p-6">
      {/* Top Toolbar */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <h2 className="font-display text-[17px] font-bold">Toplantılar ve Kararlar</h2>
          <span className="rounded-full bg-[#FFF0E8] px-2.5 py-0.5 text-[11px] font-bold text-[#FF5500]">
            {meetings.filter((m) => m.unread).length} yeni
          </span>
        </div>

        <div className="flex items-center gap-2">
          {meetings.length > 0 && (
            <button
              onClick={onMarkAllRead}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-[12px] font-semibold transition ${
                darkMode
                  ? 'border-white/10 text-slate-300 hover:bg-white/8'
                  : 'border-[#E6E7EE] bg-white text-[#4E5162] hover:bg-[#F7F7FA]'
              }`}
            >
              <CheckCheck className="h-3.5 w-3.5" />
              Tümünü okundu say
            </button>
          )}
          <button
            onClick={() => setShowNewMeeting((v) => !v)}
            disabled={!canManage}
            className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-[12px] font-semibold transition ${
              canManage
                ? darkMode
                  ? 'bg-[#FF5500] text-white'
                  : 'bg-[#17181E] text-white hover:bg-[#2B2D38]'
                : 'cursor-not-allowed bg-slate-200 text-slate-400'
            }`}
          >
            <Plus className="h-3.5 w-3.5" />
            Yeni toplantı
          </button>
        </div>
      </div>

      {showNewMeeting && (
        <form
          onSubmit={handleCreateMeetingSubmit}
          className="kanbo-card mb-4 grid grid-cols-1 gap-3 rounded-[18px] p-4 sm:grid-cols-4"
        >
          <input
            required
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            placeholder="Toplantı adı (ör. Haftalık ROTA+ Geliştirme Toplantısı)"
            className={`rounded-xl border px-3 py-2 text-[13px] outline-none sm:col-span-2 ${
              darkMode ? 'border-white/10 bg-white/5 text-white' : 'border-[#E6E7EE] bg-[#FAFAFC]'
            }`}
          />
          <input
            value={newDate}
            onChange={(e) => setNewDate(e.target.value)}
            placeholder="Tarih"
            className={`rounded-xl border px-3 py-2 text-[13px] outline-none ${
              darkMode ? 'border-white/10 bg-white/5 text-white' : 'border-[#E6E7EE] bg-[#FAFAFC]'
            }`}
          />
          <input
            value={newTime}
            onChange={(e) => setNewTime(e.target.value)}
            placeholder="Saat"
            className={`rounded-xl border px-3 py-2 text-[13px] outline-none ${
              darkMode ? 'border-white/10 bg-white/5 text-white' : 'border-[#E6E7EE] bg-[#FAFAFC]'
            }`}
          />
          <input
            value={newSummary}
            onChange={(e) => setNewSummary(e.target.value)}
            placeholder="Toplantı amacı / kısa özet..."
            className={`rounded-xl border px-3 py-2 text-[13px] outline-none sm:col-span-3 ${
              darkMode ? 'border-white/10 bg-white/5 text-white' : 'border-[#E6E7EE] bg-[#FAFAFC]'
            }`}
          />
          <button
            type="submit"
            className="rounded-xl bg-[#6E56CF] px-4 py-2 text-[12.5px] font-bold text-white"
          >
            Oluştur
          </button>
        </form>
      )}

      {meetings.length === 0 ? (
        <div className="kanbo-card rounded-[20px] p-12 text-center">
          <Calendar className="mx-auto mb-2 h-8 w-8 text-[#6E56CF] opacity-70" />
          <div className="font-display text-[17px] font-bold">Henüz toplantı kaydı yok</div>
          <p className="mt-1 text-[13px] opacity-70">
            İlk toplantını oluşturup gündem maddeleri, kararlar ve aksiyonları doğrudan görev panosuna
            bağlayabilirsin.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-[310px_1fr]">
          {/* Left List */}
          <div
            className={`rounded-[20px] border p-3 ${
              darkMode ? 'border-white/8 bg-[#11161E]' : 'border-[#EFEFF5] bg-[#FAFAFD]'
            }`}
          >
            <div className="mb-3 flex items-center justify-between gap-2 px-1">
              <span className="text-[12px] font-bold">Toplantı Akışı</span>
              <div
                className={`inline-flex rounded-full p-0.5 text-[11px] font-semibold ${
                  darkMode ? 'bg-white/8' : 'bg-[#EFEFF5]'
                }`}
              >
                {[
                  { id: 'all', label: 'Tümü' },
                  { id: 'upcoming', label: 'Aktif' },
                  { id: 'done', label: 'Biten' },
                ].map((t) => (
                  <button
                    key={t.id}
                    onClick={() => setFilter(t.id as typeof filter)}
                    className={`rounded-full px-2.5 py-0.5 transition ${
                      filter === t.id
                        ? darkMode
                          ? 'bg-[#FF5500] text-white'
                          : 'bg-white text-[#17181E] shadow-2xs'
                        : 'opacity-70'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              {filtered.map((m) => {
                const isSelected = activeMeeting?.id === m.id;
                const participants = members.filter((u) => (m.participantIds || []).includes(u.id));
                return (
                  <button
                    key={m.id}
                    onClick={() => setSelectedId(m.id)}
                    className={`w-full rounded-[15px] p-3 text-left transition ${
                      isSelected
                        ? darkMode
                          ? 'bg-[#1A2230] ring-1 ring-[#6E56CF]'
                          : 'bg-white shadow-sm ring-1 ring-[#6E56CF]/25'
                        : darkMode
                          ? 'hover:bg-white/5'
                          : 'hover:bg-white/75'
                    }`}
                  >
                    <div className="mb-1 flex items-center justify-between gap-2">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          m.status === 'Canlı'
                            ? 'bg-emerald-100 text-emerald-700'
                            : m.status === 'Yaklaşan'
                              ? 'bg-indigo-100 text-indigo-700'
                              : 'bg-slate-200 text-slate-600'
                        }`}
                      >
                        {m.status}
                      </span>
                      <span className="flex items-center gap-1.5 text-[10.5px] opacity-65">
                        {m.unread && <span className="h-2 w-2 rounded-full bg-[#6E56CF]" />}
                        {m.date}
                      </span>
                    </div>
                    <div className="mb-1 line-clamp-2 text-[13px] font-bold">{m.title}</div>
                    <p className="mb-2 line-clamp-2 text-[11.5px] opacity-70">{m.summary}</p>
                    <div className="flex items-center justify-between">
                      <AvatarGroup members={participants} max={3} size={22} />
                      <span className="text-[10.5px] font-semibold opacity-65">
                        {(m.decisions || []).length} karar · {(m.actions || []).length} aksiyon
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right Detail Workspace */}
          {activeMeeting && (
            <div className="kanbo-card flex flex-col justify-between rounded-[20px] p-5">
              <div>
                <div className="mb-4 flex flex-wrap items-start justify-between gap-3 border-b border-black/6 pb-4 dark:border-white/8">
                  <div>
                    <div className="mb-1 flex items-center gap-2 text-[11.5px] font-semibold">
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#EFE9FF] px-2.5 py-0.5 text-[#6E56CF]">
                        <Calendar className="h-3 w-3" />
                        {activeMeeting.date} · {activeMeeting.time}
                      </span>
                    </div>
                    <h3 className="font-display text-[19px] font-bold">{activeMeeting.title}</h3>
                  </div>
                  <AvatarGroup
                    members={members.filter((m) =>
                      (activeMeeting.participantIds || []).includes(m.id)
                    )}
                    max={5}
                    size={28}
                  />
                </div>

                {/* Kanbo Gradient-Bordered Summary Card */}
                <div className="mb-5 rounded-2xl bg-gradient-to-r from-[#7C69EF]/25 via-[#FF5500]/15 to-[#00C9A7]/25 p-[1.5px]">
                  <div
                    className={`rounded-[15px] p-4 ${
                      darkMode ? 'bg-[#121822]' : 'bg-gradient-to-br from-[#FBF9FF] to-white'
                    }`}
                  >
                    <div className="mb-1.5 flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold tracking-wider text-[#6E56CF]">
                        <Sparkles className="h-3.5 w-3.5" />
                        TOPLANTI ÖZETİ · {(activeMeeting.participantIds || []).length} katılımcı
                      </span>
                    </div>
                    <p className="mb-3 text-[13px] leading-relaxed">
                      {activeMeeting.summary || 'Bu toplantı için özet metin girilmedi.'}
                    </p>
                    <button
                      onClick={() => setShowDecisionBox((v) => !v)}
                      className="rounded-full bg-[#17181E] px-3 py-1 text-[11.5px] font-semibold text-white hover:bg-[#6E56CF]"
                    >
                      + Karar ekle
                    </button>
                  </div>
                </div>

                {showDecisionBox && (
                  <form onSubmit={handleAddDecisionSubmit} className="mb-4 flex gap-2">
                    <input
                      required
                      value={decisionInput}
                      onChange={(e) => setDecisionInput(e.target.value)}
                      placeholder="Alınan yeni kararı yaz..."
                      className={`flex-1 rounded-xl border px-3 py-2 text-[13px] outline-none ${
                        darkMode
                          ? 'border-white/10 bg-white/5 text-white'
                          : 'border-[#E6E7EE] bg-[#FAFAFC]'
                      }`}
                    />
                    <button
                      type="submit"
                      className="rounded-xl bg-[#6E56CF] px-4 py-2 text-[12px] font-bold text-white"
                    >
                      Kaydet
                    </button>
                  </form>
                )}

                {/* Agenda + Decisions */}
                <div className="mb-5 grid grid-cols-1 gap-4 xl:grid-cols-2">
                  <div className={`rounded-2xl p-3.5 ${darkMode ? 'bg-white/4' : 'bg-[#F8F8FC]'}`}>
                    <div className="mb-2.5 text-[12px] font-bold">Gündem Maddeleri</div>
                    <div className="mb-2.5 space-y-2">
                      {(activeMeeting.agenda || []).map((ag) => (
                        <label
                          key={ag.id}
                          className="flex cursor-pointer items-start gap-2.5 text-[12.5px]"
                        >
                          <button
                            type="button"
                            onClick={() => onToggleAgenda(activeMeeting.id, ag.id)}
                            className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-md border transition ${
                              ag.done
                                ? 'border-[#10B981] bg-[#10B981] text-white'
                                : 'border-slate-300 bg-white dark:border-white/20 dark:bg-transparent'
                            }`}
                          >
                            {ag.done && <Check className="h-3 w-3" />}
                          </button>
                          <span className={ag.done ? 'line-through opacity-55' : ''}>{ag.text}</span>
                        </label>
                      ))}
                    </div>
                    <form onSubmit={handleAddAgendaSubmit} className="flex gap-1.5">
                      <input
                        value={agendaInput}
                        onChange={(e) => setAgendaInput(e.target.value)}
                        placeholder="+ Gündem maddesi ekle..."
                        className={`flex-1 rounded-lg border px-2.5 py-1 text-[12px] outline-none ${
                          darkMode ? 'border-white/10 bg-white/5 text-white' : 'border-[#E6E7EE] bg-white'
                        }`}
                      />
                      <button
                        type="submit"
                        className="rounded-lg bg-[#17181E] px-2.5 py-1 text-[11px] font-bold text-white"
                      >
                        Ekle
                      </button>
                    </form>
                  </div>

                  <div className={`rounded-2xl p-3.5 ${darkMode ? 'bg-white/4' : 'bg-[#FFFDF5]'}`}>
                    <div className="mb-2.5 text-[12px] font-bold">Karar Kayıtları</div>
                    {(activeMeeting.decisions || []).length === 0 ? (
                      <div className="text-[12px] opacity-60">Henüz karar eklenmedi.</div>
                    ) : (
                      <div className="space-y-2">
                        {activeMeeting.decisions.map((dec) => {
                          const owner = members.find((m) => m.id === dec.ownerId);
                          return (
                            <div
                              key={dec.id}
                              className={`rounded-xl border p-2.5 text-[12px] ${
                                darkMode
                                  ? 'border-white/8 bg-[#141A22]'
                                  : 'border-amber-200/70 bg-white'
                              }`}
                            >
                              <div className="font-semibold">{dec.text}</div>
                              <div className="mt-1 flex items-center justify-between text-[11px] opacity-70">
                                <span>Sorumlu: {owner?.name || 'Üye'}</span>
                                <span>{dec.dueDate}</span>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>

                {/* Action Items */}
                <div className="mb-5">
                  <div className="mb-2 text-[12px] font-bold">
                    Aksiyon Maddeleri (Tek Tıkla Panoya Aktar)
                  </div>
                  <div className="mb-2.5 space-y-2">
                    {(activeMeeting.actions || []).map((act) => {
                      const assignee = members.find((m) => m.id === act.assigneeId);
                      const pri = PRIORITY_META[act.priority] || PRIORITY_META.medium;
                      return (
                        <div
                          key={act.id}
                          className={`flex flex-wrap items-center justify-between gap-2 rounded-2xl border px-3.5 py-2.5 text-[12.5px] ${
                            darkMode
                              ? 'border-white/8 bg-white/4'
                              : 'border-[#ECECF3] bg-white'
                          }`}
                        >
                          <div className="flex items-center gap-2.5">
                            {assignee && <Avatar member={assignee} size={24} />}
                            <div>
                              <div className="font-semibold">{act.text}</div>
                              <div className="flex items-center gap-2 text-[11px] opacity-70">
                                <span>{assignee?.name || 'Üye'}</span>
                                <span>·</span>
                                <span style={{ color: pri.color }} className="font-bold">
                                  {pri.label}
                                </span>
                              </div>
                            </div>
                          </div>
                          {act.convertedTaskKey ? (
                            <span className="rounded-full bg-[#E6FAF2] px-3 py-1 text-[11px] font-bold text-[#059669]">
                              Panoda: {act.convertedTaskKey} ✓
                            </span>
                          ) : (
                            <button
                              onClick={() => onConvertActionToTask(activeMeeting.id, act)}
                              className="inline-flex items-center gap-1 rounded-full bg-[#6E56CF] px-3 py-1 text-[11px] font-bold text-white transition hover:bg-[#5B45BD]"
                            >
                              <ArrowRightCircle className="h-3.5 w-3.5" />
                              Göreve aktar
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                  <form onSubmit={handleAddActionSubmit} className="flex flex-wrap gap-2">
                    <input
                      value={actionInput}
                      onChange={(e) => setActionInput(e.target.value)}
                      placeholder="+ Yeni aksiyon maddesi ekle..."
                      className={`min-w-[200px] flex-1 rounded-xl border px-3 py-1.5 text-[12.5px] outline-none ${
                        darkMode ? 'border-white/10 bg-white/5 text-white' : 'border-[#E6E7EE] bg-[#FAFAFC]'
                      }`}
                    />
                    <select
                      value={actionAssignee}
                      onChange={(e) => setActionAssignee(e.target.value)}
                      className={`rounded-xl border px-2.5 py-1.5 text-[12px] outline-none ${
                        darkMode ? 'border-white/10 bg-[#141A22] text-white' : 'border-[#E6E7EE] bg-[#FAFAFC]'
                      }`}
                    >
                      {members.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.name}
                        </option>
                      ))}
                    </select>
                    <button
                      type="submit"
                      className="rounded-xl bg-[#17181E] px-3.5 py-1.5 text-[12px] font-bold text-white"
                    >
                      Ekle
                    </button>
                  </form>
                </div>

                {/* Live Messages */}
                <div className="mb-4 space-y-2.5">
                  {(activeMeeting.messages || []).map((msg) => {
                    const author = members.find((m) => m.id === msg.authorId);
                    return (
                      <div key={msg.id} className="flex items-start gap-2.5">
                        {author && <Avatar member={author} size={28} />}
                        <div
                          className={`max-w-xl rounded-2xl px-3.5 py-2 text-[12.5px] ${
                            darkMode ? 'bg-white/6' : 'bg-[#F5F6FA]'
                          }`}
                        >
                          <div className="mb-0.5 flex items-center gap-2 text-[11px]">
                            <span className="font-bold">{author?.name || msg.authorName || 'Üye'}</span>
                            <span className="opacity-55">{msg.time}</span>
                          </div>
                          <div>{msg.text}</div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Composer */}
              <div className="border-t border-black/6 pt-3 dark:border-white/8">
                <div className="mb-2 flex flex-wrap gap-1.5">
                  {[
                    { text: 'Onaylandı', bg: '#E6FAF2', color: '#047857' },
                    { text: 'Görevi oluşturalım', bg: '#FFF0E6', color: '#C2410C' },
                    { text: 'Test ekibi incelesin', bg: '#E3F1FF', color: '#1D4ED8' },
                  ].map((qr) => (
                    <button
                      key={qr.text}
                      onClick={() => handleSend(qr.text)}
                      style={{ backgroundColor: qr.bg, color: qr.color }}
                      className="rounded-full px-3 py-1 text-[11px] font-bold transition hover:opacity-85"
                    >
                      {qr.text}
                    </button>
                  ))}
                </div>
                <div className="flex items-center gap-2">
                  <input
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleSend()}
                    placeholder="Toplantı notu veya yorum yaz..."
                    className={`flex-1 rounded-full border px-4 py-2 text-[13px] outline-none ${
                      darkMode
                        ? 'border-white/10 bg-white/5 text-white'
                        : 'border-[#E6E7EE] bg-[#FAFAFC]'
                    }`}
                  />
                  <button
                    onClick={() => handleSend()}
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#17181E] px-4 py-2 text-[12.5px] font-semibold text-white hover:bg-[#6E56CF]"
                  >
                    <Send className="h-3.5 w-3.5" />
                    Gönder
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
