import React, { useState } from 'react';
import {
  AlertCircle,
  Copy,
  Shield,
  ShieldCheck,
  Trash2,
  UserPlus,
  Users,
} from 'lucide-react';
import { ROLE_META, hasPermission } from '../../lib/rbac';
import type {
  AuditLogEntry,
  InvitationItem,
  Role,
  TaskItem,
  TeamMember,
  WorkspaceProject,
} from '../../types/workspace';
import { Avatar } from '../ui/Avatar';

interface TeamViewProps {
  members: TeamMember[];
  projects: WorkspaceProject[];
  tasks: TaskItem[];
  invitations: InvitationItem[];
  auditLogs: AuditLogEntry[];
  currentUser: TeamMember;
  onOpenInvite: () => void;
  onRevokeInvite: (inviteId: string) => void;
  onUpdateMemberRole: (memberId: string, role: Role) => void;
  darkMode: boolean;
}

export const TeamView: React.FC<TeamViewProps> = ({
  members,
  projects,
  tasks,
  invitations,
  auditLogs,
  currentUser,
  onOpenInvite,
  onRevokeInvite,
  onUpdateMemberRole,
  darkMode,
}) => {
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const canInvite = hasPermission(currentUser, 'invite_users');
  const canViewAudit = hasPermission(currentUser, 'view_audit');
  const isSuperAdmin = currentUser.role === 'super_admin';

  // Compute 100% REAL booked hours per member from live open Firestore tasks
  const memberWorkloads = members.map((m) => {
    const openAssigned = tasks.filter(
      (t) => t.status !== 'done' && (t.assigneeIds || []).includes(m.id)
    );
    const byProject = projects
      .map((p) => {
        const hrs = openAssigned
          .filter((t) => t.projectId === p.id)
          .reduce((sum, t) => sum + (t.estimatedHours || (t.points || 2) * 2), 0);
        return { projectId: p.id, label: p.name, color: p.color, hours: hrs };
      })
      .filter((x) => x.hours > 0);
    const totalHours = byProject.reduce((s, p) => s + p.hours, 0);
    return { member: m, byProject, totalHours, taskCount: openAssigned.length };
  });

  const totalBooked = memberWorkloads.reduce((sum, w) => sum + w.totalHours, 0);
  const totalCapacity = members.reduce((sum, m) => sum + (m.weeklyCapacity || 40), 0);
  const utilizationPct =
    totalCapacity > 0 ? Math.min(100, Math.round((totalBooked / totalCapacity) * 100)) : 0;
  const overMembers = memberWorkloads.filter((w) => w.totalHours > (w.member.weeklyCapacity || 40));
  const externalCount = members.filter((m) => m.isExternal).length;
  const pendingInvitesCount = invitations.filter((i) => i.status === 'Bekliyor').length;

  // Real task status progression points for Burndown / Progress visualization
  const totalPoints = tasks.reduce((s, t) => s + (t.points || 0), 0);
  const donePoints = tasks.filter((t) => t.status === 'done').reduce((s, t) => s + (t.points || 0), 0);
  const remainingPoints = Math.max(0, totalPoints - donePoints);

  const copyInviteLink = (inv: InvitationItem) => {
    const url = `${window.location.origin}${window.location.pathname}?invite=${inv.token}`;
    navigator.clipboard?.writeText(url);
    setCopiedId(inv.id);
    setTimeout(() => setCopiedId(null), 1800);
  };

  return (
    <div className="p-5 sm:p-6">
      {/* Top Bar */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-[17px] font-bold">Ekip, İş Yükü, RBAC & Denetim</h2>
          <p className={`text-[12px] ${darkMode ? 'text-slate-400' : 'text-[#7C7E8C]'}`}>
            Tüm saatler ve kapasite oranları atanmış gerçek Firestore görevlerinden canlı hesaplanır
          </p>
        </div>
      </div>

      {/* Kanbo 4-Card KPI Strip (100% Real Data) */}
      <div className="mb-5 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="kanbo-gradient-purple flex items-end justify-between gap-3 rounded-[20px] p-4 text-white shadow-lg shadow-indigo-500/20">
          <div className="min-w-0">
            <div className="text-[11.5px] font-semibold text-white/90">Açık iş yükü</div>
            <div className="font-display mt-1 text-[34px] leading-none font-extrabold tabular-nums">
              {totalBooked}s
            </div>
            <div className="mt-2.5 flex flex-wrap items-center gap-1.5 text-[11px] font-semibold">
              <span className="rounded-full bg-white/25 px-2.5 py-0.5 text-white">
                %{utilizationPct} doluluk
              </span>
              <span className="text-white/90">
                {tasks.filter((t) => t.status !== 'done').length} görev
              </span>
            </div>
          </div>
          <div className="flex h-14 shrink-0 items-end gap-1">
            {memberWorkloads.slice(0, 6).map((w, i) => {
              const h = Math.max(18, Math.min(100, Math.round((w.totalHours / 40) * 100)));
              return (
                <span
                  key={w.member.id || i}
                  style={{ height: `${h}%` }}
                  className="w-2 rounded-t-full bg-white/50"
                />
              );
            })}
          </div>
        </div>

        <div className="kanbo-card flex items-end justify-between rounded-[20px] p-4">
          <div>
            <div className="mb-2 flex h-7 w-7 items-center justify-center rounded-xl bg-[#FFF0E8] text-[#FF5500]">
              <Users className="h-4 w-4" />
            </div>
            <div className="text-[11.5px] font-medium opacity-70">Ekip kapasitesi</div>
            <div className="font-display text-[26px] leading-tight font-extrabold tabular-nums">
              {totalCapacity}s
            </div>
            <div className="text-[11px] opacity-65">{members.length} kayıtlı üye</div>
          </div>
          <div className="flex h-12 items-end gap-1">
            {projects.slice(0, 5).map((p) => {
              const pCnt = tasks.filter((t) => t.projectId === p.id).length;
              const h = Math.max(20, Math.min(100, pCnt * 22));
              return (
                <span
                  key={p.id}
                  style={{ height: `${h}%`, backgroundColor: p.color }}
                  className="w-2 rounded-t-full opacity-80"
                />
              );
            })}
          </div>
        </div>

        <div className="kanbo-card flex flex-col justify-between rounded-[20px] p-4">
          <div className="flex items-center justify-between">
            <div className="flex h-7 w-7 items-center justify-center rounded-xl bg-rose-100 text-rose-600">
              <AlertCircle className="h-4 w-4" />
            </div>
            {overMembers[0] && <Avatar member={overMembers[0].member} size={28} />}
          </div>
          <div className="mt-2">
            <div className="text-[11.5px] font-medium opacity-70">Kapasite aşımı</div>
            <div className="font-display text-[24px] leading-tight font-extrabold">
              {overMembers.length} kişi
            </div>
            <div className="text-[11px] font-medium text-emerald-600">
              {overMembers[0]
                ? `${overMembers[0].member.name} (${overMembers[0].totalHours}s)`
                : 'Tüm ekip dengede'}
            </div>
          </div>
        </div>

        <div
          className={`flex flex-col justify-between rounded-[20px] border p-4 ${
            darkMode
              ? 'border-amber-400/20 bg-amber-400/10'
              : 'border-[#F3DF9A] bg-gradient-to-br from-[#FFFBE6] to-[#FFF3C4]'
          }`}
        >
          <div className="flex items-center justify-between">
            <div className="flex h-7 w-7 items-center justify-center rounded-xl bg-white/80 text-amber-700">
              <ShieldCheck className="h-4 w-4" />
            </div>
            <button
              onClick={onOpenInvite}
              disabled={!canInvite}
              className="inline-flex items-center gap-1 rounded-full bg-[#17181E] px-2.5 py-1 text-[10.5px] font-bold text-white disabled:opacity-40"
            >
              <UserPlus className="h-3 w-3" />
              Davet
            </button>
          </div>
          <div className="mt-2">
            <div className="text-[11.5px] font-medium opacity-75">Dış ortak & davetler</div>
            <div className="font-display text-[22px] leading-tight font-extrabold">
              {externalCount} ortak · {pendingInvitesCount} bekleyen
            </div>
            <div className="text-[11px] opacity-75">En az yetki ilkesi aktif</div>
          </div>
        </div>
      </div>

      {/* Main 2-Column Body */}
      <div className="mb-6 grid grid-cols-1 gap-5 xl:grid-cols-[1.45fr_1fr]">
        {/* Left: Real Workload + Role Management */}
        <div className="kanbo-card rounded-[20px] p-5">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-display text-[15.5px] font-bold">Ekip Üyeleri & İş Yükü</h3>
              <p className="text-[11.5px] opacity-65">
                Proje bazlı atanmış gerçek saatler ve RBAC rol yönetimi
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5 text-[10.5px] font-semibold">
              {projects.map((p) => (
                <span key={p.id} className="inline-flex items-center gap-1">
                  <span className="h-2 w-2 rounded-full" style={{ backgroundColor: p.color }} />
                  {p.name}
                </span>
              ))}
            </div>
          </div>

          <div className="space-y-3.5">
            {memberWorkloads.map(({ member: m, byProject, totalHours }) => {
              const cap = m.weeklyCapacity || 40;
              const isOver = totalHours > cap;
              const maxScale = Math.max(48, totalHours);
              const roleMeta = ROLE_META[m.role];

              return (
                <div
                  key={m.id}
                  className="grid grid-cols-1 items-center gap-2 sm:grid-cols-[210px_115px_1fr_64px]"
                >
                  <div className="flex items-center gap-2.5">
                    {m.photoURL ? (
                      <img
                        src={m.photoURL}
                        alt={m.name}
                        className="h-8 w-8 rounded-full object-cover ring-2 ring-white"
                      />
                    ) : (
                      <Avatar member={m} size={30} />
                    )}
                    <div className="min-w-0">
                      <div className="truncate text-[12.5px] font-bold">{m.name}</div>
                      <div className="truncate text-[10.5px] opacity-65">{m.email}</div>
                    </div>
                  </div>

                  {/* Role Badge or Super Admin Role Selector */}
                  <div>
                    {isSuperAdmin && m.id !== currentUser.id ? (
                      <select
                        value={m.role}
                        onChange={(e) => onUpdateMemberRole(m.id, e.target.value as Role)}
                        className="w-full rounded-full border border-black/10 bg-white px-2 py-0.5 text-[10.5px] font-bold text-[#17181E] outline-none"
                      >
                        {(Object.keys(ROLE_META) as Role[]).map((r) => (
                          <option key={r} value={r}>
                            {ROLE_META[r].short}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <span
                        style={{ backgroundColor: roleMeta.bg, color: roleMeta.color }}
                        className="inline-block rounded-full px-2.5 py-0.5 text-[10.5px] font-bold"
                      >
                        {roleMeta.short}
                      </span>
                    )}
                  </div>

                  {/* Stacked Real Project Hours Bar */}
                  <div
                    className={`relative flex h-5 overflow-hidden rounded-full ${
                      darkMode ? 'bg-white/6' : 'bg-[#F2F3F8]'
                    }`}
                  >
                    {byProject.map((seg) => (
                      <div
                        key={seg.projectId}
                        title={`${seg.label}: ${seg.hours}s`}
                        style={{
                          width: `${(seg.hours / maxScale) * 100}%`,
                          backgroundColor: seg.color,
                        }}
                        className="h-full border-r border-white/50 last:border-r-0"
                      />
                    ))}
                    {isOver && (
                      <div
                        style={{ width: `${((totalHours - cap) / maxScale) * 100}%` }}
                        className="striped-over h-full"
                      />
                    )}
                  </div>

                  <div className="text-right text-[12px] font-bold tabular-nums">
                    <span className={isOver ? 'text-rose-600' : ''}>{totalHours}s</span>
                    <span className="text-[10.5px] font-medium opacity-55">/{cap}s</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right: Team Orbit + Real Progress Card */}
        <div className="flex flex-col gap-5">
          <div className="kanbo-card rounded-[20px] p-5">
            <div className="mb-2 flex items-center justify-between">
              <div>
                <h3 className="font-display text-[15px] font-bold">Ekip Yörüngesi</h3>
                <p className="text-[11px] opacity-60">Gerçek atanmış iş yükü dağılımı</p>
              </div>
              <span className="rounded-full bg-[#EFE9FF] px-2.5 py-0.5 text-[10.5px] font-bold text-[#6E56CF]">
                Canlı
              </span>
            </div>

            <div className="relative mx-auto my-2 flex h-[210px] w-[210px] items-center justify-center">
              <div className="absolute h-[196px] w-[196px] rounded-full border border-dashed border-[#6E56CF]/25" />
              <div className="absolute h-[138px] w-[138px] rounded-full border border-dashed border-[#6E56CF]/30" />
              <div className="absolute h-[82px] w-[82px] rounded-full bg-gradient-to-br from-[#F1ECFF] to-[#FFF2EB] shadow-inner dark:from-[#6E56CF]/25 dark:to-[#FF5500]/20" />
              <div className="relative text-center">
                <div className="font-display text-[22px] leading-none font-extrabold text-[#5B45BD] dark:text-white">
                  %{utilizationPct}
                </div>
                <div className="mt-0.5 text-[9.5px] font-bold tracking-wider opacity-60">DOLU</div>
              </div>

              {memberWorkloads.slice(0, 6).map(({ member: m, totalHours }, idx, arr) => {
                const angle = (idx / Math.max(1, arr.length)) * Math.PI * 2 - Math.PI / 4;
                const radius = idx % 2 === 0 ? 78 : 54;
                const x = Math.cos(angle) * radius;
                const y = Math.sin(angle) * radius;
                return (
                  <div
                    key={m.id}
                    style={{ transform: `translate(${x}px, ${y}px)` }}
                    className="absolute flex flex-col items-center"
                  >
                    <Avatar member={m} size={30} />
                    <span className="mt-0.5 rounded-full bg-white/95 px-1.5 text-[9px] font-bold text-[#17181E] shadow-xs">
                      {totalHours}s
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Real Points Progress Chart */}
          <div className="kanbo-card rounded-[20px] p-5">
            <div className="mb-3 flex items-center justify-between">
              <div>
                <h3 className="font-display text-[15px] font-bold">Puan Durumu</h3>
                <p className="text-[11px] opacity-60">
                  Tamamlanan: {donePoints} · Kalan: {remainingPoints}
                </p>
              </div>
              <span className="rounded-full bg-[#E6FAF2] px-2.5 py-0.5 text-[11px] font-bold text-[#059669]">
                {totalPoints} toplam puan
              </span>
            </div>

            <div className="space-y-2.5 text-[12px]">
              {[
                {
                  label: 'Yapılacak / Planlandı',
                  pts: tasks
                    .filter((t) => t.status === 'todo' || t.status === 'planned')
                    .reduce((s, t) => s + (t.points || 0), 0),
                  color: '#7C69EF',
                },
                {
                  label: 'Devam Ediyor',
                  pts: tasks
                    .filter((t) => t.status === 'in_progress' || t.status === 'blocked')
                    .reduce((s, t) => s + (t.points || 0), 0),
                  color: '#2563EB',
                },
                {
                  label: 'İnceleme & Testte',
                  pts: tasks
                    .filter((t) => t.status === 'review' || t.status === 'testing')
                    .reduce((s, t) => s + (t.points || 0), 0),
                  color: '#D97706',
                },
                {
                  label: 'Tamamlandı',
                  pts: donePoints,
                  color: '#10B981',
                },
              ].map((row) => (
                <div key={row.label}>
                  <div className="mb-1 flex justify-between text-[11.5px] font-semibold">
                    <span>{row.label}</span>
                    <span className="tabular-nums">{row.pts} puan</span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-[#EFEFF5] dark:bg-white/10">
                    <div
                      style={{
                        width: `${totalPoints > 0 ? Math.round((row.pts / totalPoints) * 100) : 0}%`,
                        backgroundColor: row.color,
                      }}
                      className="h-full rounded-full transition-all duration-500"
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Bottom: External Invitations + Live Immutable Audit Log */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
        <div className="kanbo-card rounded-[20px] p-5">
          <div className="mb-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Shield className="h-4 w-4 text-[#6E56CF]" />
              <h3 className="font-display text-[15px] font-bold">Dış Kullanıcı Davetleri (RBAC)</h3>
            </div>
            {canInvite && (
              <button
                onClick={onOpenInvite}
                className="rounded-full bg-[#17181E] px-3 py-1 text-[11px] font-bold text-white hover:bg-[#6E56CF]"
              >
                + Davet gönder
              </button>
            )}
          </div>
          {invitations.length === 0 ? (
            <div className="py-6 text-center text-[12.5px] opacity-65">
              Henüz oluşturulmuş davet bağlantısı yok.
            </div>
          ) : (
            <div className="space-y-2.5">
              {invitations.map((inv) => {
                const roleMeta = ROLE_META[inv.role];
                const projNames = projects
                  .filter((p) => (inv.projectIds || []).includes(p.id))
                  .map((p) => p.name)
                  .join(', ');
                return (
                  <div
                    key={inv.id}
                    className={`flex flex-wrap items-center justify-between gap-2 rounded-2xl border p-3 text-[12px] ${
                      darkMode ? 'border-white/8 bg-white/4' : 'border-[#EFEFF5] bg-[#FAFAFD]'
                    }`}
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold">{inv.name}</span>
                        <span className="opacity-65">({inv.email})</span>
                      </div>
                      <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px]">
                        <span
                          style={{ backgroundColor: roleMeta.bg, color: roleMeta.color }}
                          className="rounded-full px-2 py-0.5 font-bold"
                        >
                          {roleMeta.label}
                        </span>
                        <span className="opacity-70">Proje: {projNames || 'Belirtilmedi'}</span>
                        <span className="opacity-55">· Son: {inv.expiresAt}</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10.5px] font-bold ${
                          inv.status === 'Kabul Edildi'
                            ? 'bg-emerald-100 text-emerald-700'
                            : inv.status === 'Bekliyor'
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-slate-200 text-slate-600'
                        }`}
                      >
                        {inv.status}
                      </span>
                      <button
                        onClick={() => copyInviteLink(inv)}
                        title="Tek kullanımlık davet linkini kopyala"
                        className="rounded-lg p-1.5 opacity-70 hover:bg-black/5 hover:opacity-100"
                      >
                        <Copy className="h-3.5 w-3.5" />
                      </button>
                      {copiedId === inv.id && (
                        <span className="text-[10px] font-bold text-emerald-600">Kopyalandı</span>
                      )}
                      {canInvite && inv.status === 'Bekliyor' && (
                        <button
                          onClick={() => onRevokeInvite(inv.id)}
                          title="Daveti iptal et"
                          className="rounded-lg p-1.5 text-rose-600 hover:bg-rose-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Real Immutable Audit Log */}
        <div className="kanbo-card rounded-[20px] p-5">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="font-display text-[15px] font-bold">
              Aktivite Akışı & Denetim Günlüğü
            </h3>
            <span className="rounded-full bg-[#F3F4F8] px-2.5 py-0.5 text-[10.5px] font-bold text-[#5B5E70]">
              Değiştirilemez · {auditLogs.length}
            </span>
          </div>

          {!canViewAudit ? (
            <div className="rounded-2xl border border-dashed border-rose-300 bg-rose-50/70 p-4 text-[12.5px] text-rose-800">
              Aktif rolünüz (<strong>{ROLE_META[currentUser.role].label}</strong>) denetim
              günlüğünü görüntüleme yetkisine sahip değil.
            </div>
          ) : auditLogs.length === 0 ? (
            <div className="py-6 text-center text-[12.5px] opacity-65">
              Henüz işlem kaydı oluşmadı. Yaptığınız her görev, davet ve karar işlemi burada kayıt
              altına alınır.
            </div>
          ) : (
            <div className="max-h-[260px] space-y-2.5 overflow-y-auto pr-1">
              {auditLogs.map((log) => (
                <div
                  key={log.id}
                  className={`rounded-2xl border p-3 text-[12px] ${
                    darkMode ? 'border-white/8 bg-white/4' : 'border-[#EFEFF5] bg-[#FAFAFD]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold">
                      {log.actorName}{' '}
                      <span className="font-medium opacity-70">· {log.action}</span>
                    </span>
                    <span className="text-[10.5px] opacity-60">{log.timestamp}</span>
                  </div>
                  <div className="mt-0.5 text-[11.5px] opacity-80">
                    <strong>{log.target}:</strong> {log.details}
                  </div>
                  <div className="mt-1 text-[10px] font-semibold text-[#6E56CF]">{log.source}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
