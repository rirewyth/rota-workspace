import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import type { User } from 'firebase/auth';
import { Compass, FolderPlus, Loader2, Sparkles } from 'lucide-react';
import { LoginScreen } from './components/LoginScreen';
import { Sidebar } from './components/Sidebar';
import { TopHeader } from './components/TopHeader';
import {
  CommandPalette,
  InviteModal,
  NewTaskModal,
  TaskDetailDrawer,
} from './components/modals/WorkspaceModals';
import { BoardView } from './components/views/BoardView';
import { IssuesView } from './components/views/IssuesView';
import { MeetingsView } from './components/views/MeetingsView';
import { RoadmapView } from './components/views/RoadmapView';
import { TeamView } from './components/views/TeamView';
import {
  COLLECTIONS,
  bootstrapOfficialRotaProjects,
  createDoc,
  logoutUser,
  patchDoc,
  removeDoc,
  resolveWorkspaceProfile,
  subscribeAuth,
  subscribeCol,
  toMillis,
  writeAuditLog,
} from './lib/firebase';
import { ROLE_PERMISSIONS, STATUS_LABELS, getAccessibleProjects, hasPermission } from './lib/rbac';
import type {
  AuditLogEntry,
  BugReport,
  FeatureRequest,
  InvitationItem,
  MeetingAction,
  MeetingItem,
  Priority,
  ReleaseItem,
  RoadmapItem,
  Role,
  SupportTicketItem,
  TaskItem,
  TaskStatus,
  TeamMember,
  ViewTab,
  WorkspaceProject,
} from './types/workspace';

function nowTimeStr() {
  return new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
}

function getInviteTokenFromUrl(): string {
  try {
    return new URLSearchParams(window.location.search).get('invite') || '';
  } catch {
    return '';
  }
}

export function App() {
  // Real Firebase Auth state
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [currentUser, setCurrentUser] = useState<TeamMember | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [accessDeniedReason, setAccessDeniedReason] = useState<string | null>(null);
  const [inviteToken, setInviteToken] = useState<string>(getInviteTokenFromUrl);

  // Real Live Firestore collections
  const [projects, setProjects] = useState<WorkspaceProject[]>([]);
  const [members, setMembers] = useState<TeamMember[]>([]);
  const [tasks, setTasks] = useState<TaskItem[]>([]);
  const [bugs, setBugs] = useState<BugReport[]>([]);
  const [features, setFeatures] = useState<FeatureRequest[]>([]);
  const [meetings, setMeetings] = useState<MeetingItem[]>([]);
  const [roadmap, setRoadmap] = useState<RoadmapItem[]>([]);
  const [releases, setReleases] = useState<ReleaseItem[]>([]);
  const [invitations, setInvitations] = useState<InvitationItem[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>([]);
  const [supportTickets, setSupportTickets] = useState<SupportTicketItem[]>([]);
  const [firestoreError, setFirestoreError] = useState<string | null>(null);

  // Navigation & UI
  const [activeProjectId, setActiveProjectId] = useState<string>('');
  const [activeTab, setActiveTab] = useState<ViewTab>('board');
  const [darkMode, setDarkMode] = useState<boolean>(false);
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);
  const [showNewTask, setShowNewTask] = useState(false);
  const [showInvite, setShowInvite] = useState(false);
  const [showSearch, setShowSearch] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [bootstrapping, setBootstrapping] = useState(false);

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((curr) => (curr === msg ? null : curr));
    }, 3400);
  };

  // 1) Subscribe to Firebase Auth
  useEffect(() => {
    const unsub = subscribeAuth(async (user) => {
      setAuthUser(user);
      if (!user) {
        setCurrentUser(null);
        setAccessDeniedReason(null);
        setAuthLoading(false);
        return;
      }
      setAuthLoading(true);
      const res = await resolveWorkspaceProfile(user, inviteToken);
      setCurrentUser(res.member);
      setAccessDeniedReason(res.reason || null);
      setAuthLoading(false);
    });
    return () => unsub();
  }, [inviteToken]);

  // 2) Subscribe to all live Firestore collections once authorized
  useEffect(() => {
    if (!currentUser) return;
    setFirestoreError(null);
    const onErr = (err: Error) => {
      setFirestoreError(err.message);
    };

    const unsubs = [
      subscribeCol<Omit<WorkspaceProject, 'id'>>(
        COLLECTIONS.projects,
        (rows) => setProjects(rows.sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0))),
        onErr
      ),
      subscribeCol<Omit<TeamMember, 'id'>>(COLLECTIONS.members, setMembers, onErr),
      subscribeCol<Omit<TaskItem, 'id'>>(
        COLLECTIONS.tasks,
        (rows) => setTasks(rows.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0))),
        onErr
      ),
      subscribeCol<Omit<BugReport, 'id'>>(
        COLLECTIONS.bugs,
        (rows) => setBugs(rows.sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0))),
        onErr
      ),
      subscribeCol<Omit<FeatureRequest, 'id'>>(
        COLLECTIONS.features,
        (rows) => setFeatures(rows.sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0))),
        onErr
      ),
      subscribeCol<Omit<MeetingItem, 'id'>>(
        COLLECTIONS.meetings,
        (rows) => setMeetings(rows.sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0))),
        onErr
      ),
      subscribeCol<Omit<RoadmapItem, 'id'>>(
        COLLECTIONS.roadmap,
        (rows) => setRoadmap(rows.sort((a, b) => a.startDay - b.startDay)),
        onErr
      ),
      subscribeCol<Omit<ReleaseItem, 'id'>>(
        COLLECTIONS.releases,
        (rows) => setReleases(rows.sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0))),
        onErr
      ),
      subscribeCol<Omit<InvitationItem, 'id'>>(
        COLLECTIONS.invitations,
        (rows) => setInvitations(rows.sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0))),
        onErr
      ),
      subscribeCol<Omit<AuditLogEntry, 'id'>>(
        COLLECTIONS.auditLogs,
        (rows) => setAuditLogs(rows.sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0))),
        onErr
      ),
      // Gerçek ROTA+ mobil uygulaması destek talepleri!
      subscribeCol<Omit<SupportTicketItem, 'id'>>(
        COLLECTIONS.supportTickets,
        (rows) => setSupportTickets(rows.sort((a, b) => toMillis(b.timestamp) - toMillis(a.timestamp)))
      ),
    ];

    return () => {
      for (const u of unsubs) u();
    };
  }, [currentUser]);

  // Keyboard shortcut Cmd/Ctrl + K
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setShowSearch((v) => !v);
      } else if (e.key === 'Escape') {
        setShowSearch(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const accessibleProjects = useMemo(
    () => (currentUser ? getAccessibleProjects(currentUser, projects) : []),
    [currentUser, projects]
  );

  const activeProject =
    accessibleProjects.find((p) => p.id === activeProjectId) || accessibleProjects[0] || null;

  useEffect(() => {
    if (activeProject && activeProject.id !== activeProjectId) {
      setActiveProjectId(activeProject.id);
    }
  }, [activeProject, activeProjectId]);

  const logAction = (
    action: string,
    target: string,
    details: string,
    source: AuditLogEntry['source']
  ) => {
    if (!currentUser) return;
    writeAuditLog({
      actorId: currentUser.id,
      actorName: currentUser.name,
      actorRole: currentUser.role,
      action,
      target,
      details,
      source,
    });
  };

  // Loading state
  if (authLoading) {
    return (
      <div className="kanbo-shell flex min-h-screen items-center justify-center p-4">
        <div className="kanbo-canvas flex items-center gap-3 rounded-full px-6 py-4 text-[14px] font-semibold">
          <Loader2 className="h-5 w-5 animate-spin text-[#FF5500]" />
          ROTA+ Firebase oturumu doğrulanıyor...
        </div>
      </div>
    );
  }

  // Real Firebase Auth Gate
  if (!authUser || !currentUser) {
    return (
      <LoginScreen
        signedInEmail={authUser?.email}
        accessDeniedReason={accessDeniedReason}
        initialInviteToken={inviteToken}
        onRetryWithInvite={(tok) => setInviteToken(tok)}
      />
    );
  }

  const accessibleIds = new Set(accessibleProjects.map((p) => p.id));
  const visibleTasks = tasks.filter((t) => accessibleIds.has(t.projectId));
  const projectTasks = activeProject ? tasks.filter((t) => t.projectId === activeProject.id) : [];
  const projectBugs = activeProject ? bugs.filter((b) => b.projectId === activeProject.id) : [];
  const projectFeatures = activeProject
    ? features.filter((f) => f.projectId === activeProject.id)
    : [];
  const projectMeetings = meetings.filter((m) => accessibleIds.has(m.projectId));
  const projectRoadmap = activeProject
    ? roadmap.filter((r) => r.projectId === activeProject.id)
    : [];
  const projectReleases = activeProject
    ? releases.filter((r) => r.projectId === activeProject.id)
    : [];
  const linkedTicketIds = new Set(
    tasks.map((t) => t.linkedTicketId).filter((id): id is string => Boolean(id))
  );

  const totalPoints = projectTasks.reduce((s, t) => s + (t.points || 0), 0);
  const donePoints = projectTasks
    .filter((t) => t.status === 'done')
    .reduce((s, t) => s + (t.points || 0), 0);

  // ==================== REAL FIRESTORE HANDLERS ====================
  const handleBootstrapProjects = async () => {
    setBootstrapping(true);
    try {
      await bootstrapOfficialRotaProjects();
      logAction(
        'Çalışma Alanları Başlatıldı',
        'ROTA+ Workspace',
        '4 resmi ROTA+ çalışma alanı (Ana Proje, Mobil, Web, Ar-Ge) Firestore’da oluşturuldu.',
        'Web Arayüzü'
      );
      notify('4 resmi ROTA+ çalışma alanı Firestore’da oluşturuldu!');
    } catch (err) {
      notify(`Hata: ${err instanceof Error ? err.message : 'Oluşturulamadı'}`);
    } finally {
      setBootstrapping(false);
    }
  };

  const handleCreateProject = async () => {
    const name = window.prompt('Yeni çalışma alanı adı (ör. Saha Operasyon):');
    if (!name?.trim()) return;
    const repo =
      window.prompt('Bağlı GitHub reposu (sahip/depo):', 'rirewyth/gps-rota-app-repo') ||
      'rirewyth/gps-rota-app-repo';
    const key = name.trim().slice(0, 3).toUpperCase();
    const today = new Date().toISOString().slice(0, 10);
    const end = new Date(Date.now() + 14 * 86400_000).toISOString().slice(0, 10);

    try {
      const id = await createDoc(COLLECTIONS.projects, {
        key,
        name: name.trim(),
        subtitle: 'ROTA+ çalışma alanı',
        color: '#FF5500',
        iconBg: '#FFE9DE',
        sprintName: 'Aktif Sprint',
        sprintStartDate: today,
        sprintEndDate: end,
        statusLabel: 'Yolunda',
        repoName: repo.trim(),
        createdAt: Date.now(),
      });
      setActiveProjectId(id);
      logAction('Çalışma Alanı Oluşturuldu', name.trim(), `Kod: ${key}`, 'Web Arayüzü');
      notify(`"${name.trim()}" Firestore’a kaydedildi.`);
    } catch (err) {
      notify(`Hata: ${err instanceof Error ? err.message : 'Kaydedilemedi'}`);
    }
  };

  const handleMoveTask = async (taskId: string, newStatus: TaskStatus) => {
    const target = tasks.find((t) => t.id === taskId);
    if (!target || target.status === newStatus) return;
    await patchDoc(COLLECTIONS.tasks, taskId, { status: newStatus });
    logAction(
      'Görev Durumu Güncellendi',
      target.key,
      `${STATUS_LABELS[target.status]} → ${STATUS_LABELS[newStatus]}`,
      'Kanban Pano'
    );
    notify(`${target.key} → "${STATUS_LABELS[newStatus]}"`);
  };

  const handleToggleSubtask = async (taskId: string, subtaskId: string) => {
    const target = tasks.find((t) => t.id === taskId);
    if (!target) return;
    const updated = (target.subtasks || []).map((s) =>
      s.id === subtaskId ? { ...s, done: !s.done } : s
    );
    await patchDoc(COLLECTIONS.tasks, taskId, { subtasks: updated });
  };

  const handleAddTaskComment = async (taskId: string, text: string) => {
    const target = tasks.find((t) => t.id === taskId);
    if (!target) return;
    const updated = [
      ...(target.comments || []),
      {
        id: `cm-${Date.now()}`,
        authorId: currentUser.id,
        authorName: currentUser.name,
        text,
        createdAt: nowTimeStr(),
      },
    ];
    await patchDoc(COLLECTIONS.tasks, taskId, { comments: updated });
    logAction('Göreve Yorum Eklendi', target.key, text.slice(0, 80), 'Kanban Pano');
  };

  const handleDeleteTask = async (taskId: string) => {
    const target = tasks.find((t) => t.id === taskId);
    if (!target) return;
    await removeDoc(COLLECTIONS.tasks, taskId);
    logAction('Görev Silindi', target.key, target.title, 'Kanban Pano');
    notify(`${target.key} silindi.`);
  };

  const handleCreateTask = async (data: {
    title: string;
    description: string;
    priority: Priority;
    points: number;
    assigneeId: string;
    dueDate: string;
    tagLabel: string;
  }) => {
    if (!activeProject) return;
    const newKey = `${activeProject.key}-${tasks.length + 101}`;
    await createDoc(COLLECTIONS.tasks, {
      key: newKey,
      projectId: activeProject.id,
      title: data.title,
      description: data.description || '',
      status: 'planned',
      priority: data.priority,
      points: data.points,
      estimatedHours: data.points * 2,
      tags: [{ label: data.tagLabel || activeProject.key, tone: 'purple' }],
      assigneeIds: [data.assigneeId || currentUser.id],
      dueDate: data.dueDate || 'Belirlenmedi',
      subtasks: [],
      comments: [],
      attachmentsCount: 0,
      createdAt: Date.now(),
    });
    logAction('Yeni Görev Oluşturuldu', newKey, data.title, 'Kanban Pano');
    notify(`${newKey} Firestore’a eklendi.`);
  };

  const handleAddBug = async (bug: Omit<BugReport, 'id' | 'key' | 'createdAt'>) => {
    const key = `BUG-${bugs.length + 101}`;
    await createDoc(COLLECTIONS.bugs, {
      ...bug,
      key,
      createdAt: `Bugün, ${nowTimeStr()}`,
    });
    logAction('Hata Kaydı Açıldı', key, bug.title, 'Web Arayüzü');
    notify(`${key} kaydedildi.`);
  };

  const handleAddFeature = async (feat: Omit<FeatureRequest, 'id' | 'key' | 'createdAt'>) => {
    const key = `TLP-${features.length + 101}`;
    await createDoc(COLLECTIONS.features, {
      ...feat,
      key,
      createdAt: `Bugün, ${nowTimeStr()}`,
    });
    logAction('Özellik Talebi Açıldı', key, feat.title, 'Web Arayüzü');
    notify(`${key} kaydedildi.`);
  };

  const handleUpdateBugStatus = async (bugId: string, status: BugReport['status']) => {
    const bug = bugs.find((b) => b.id === bugId);
    if (!bug) return;
    await patchDoc(COLLECTIONS.bugs, bugId, { status });
    logAction('Hata Durumu Güncellendi', bug.key, `Yeni durum: ${status}`, 'Web Arayüzü');
  };

  const handleConvertBugToTask = async (bug: BugReport) => {
    if (!activeProject) return;
    const newKey = `${activeProject.key}-${tasks.length + 101}`;
    const taskId = await createDoc(COLLECTIONS.tasks, {
      key: newKey,
      projectId: bug.projectId,
      title: `[Hata] ${bug.title}`,
      description: `${bug.description}\nBeklenen: ${bug.expectedBehavior}`,
      status: 'in_progress',
      priority: bug.severity,
      points: 5,
      estimatedHours: 8,
      tags: [{ label: 'Hata', tone: 'coral' }],
      assigneeIds: [bug.assigneeId || currentUser.id],
      dueDate: 'Acil',
      dueTone: 'overdue',
      subtasks: [],
      comments: [],
      attachmentsCount: 0,
      linkedIssueId: bug.id,
      createdAt: Date.now(),
    });
    await patchDoc(COLLECTIONS.bugs, bug.id, { linkedTaskId: taskId });
    logAction('Hata Göreve Dönüştürüldü', `${bug.key} → ${newKey}`, bug.title, 'Web Arayüzü');
    notify(`${bug.key} → ${newKey} panoya aktarıldı.`);
  };

  const handleConvertFeatureToTask = async (feat: FeatureRequest) => {
    if (!activeProject) return;
    const newKey = `${activeProject.key}-${tasks.length + 101}`;
    const taskId = await createDoc(COLLECTIONS.tasks, {
      key: newKey,
      projectId: feat.projectId,
      title: feat.title,
      description: feat.rationale,
      status: 'planned',
      priority: feat.priority,
      points: 8,
      estimatedHours: 12,
      tags: [{ label: 'Özellik', tone: 'purple' }],
      assigneeIds: [currentUser.id],
      dueDate: 'Planlandı',
      subtasks: [],
      comments: [],
      attachmentsCount: 0,
      createdAt: Date.now(),
    });
    await patchDoc(COLLECTIONS.features, feat.id, { linkedTaskId: taskId });
    logAction('Talep Göreve Aktarıldı', `${feat.key} → ${newKey}`, feat.title, 'Web Arayüzü');
    notify(`${feat.key} → ${newKey} panoya eklendi.`);
  };

  const handleConvertTicketToTask = async (ticket: SupportTicketItem) => {
    if (!activeProject) return;
    const newKey = `${activeProject.key}-${tasks.length + 101}`;
    await createDoc(COLLECTIONS.tasks, {
      key: newKey,
      projectId: activeProject.id,
      title: `[Destek] ${ticket.subject || 'Kullanıcı Bildirimi'}`,
      description: `${ticket.message || ''}\nBildiren: ${ticket.userName || ticket.userEmail || 'ROTA+ Kullanıcısı'}`,
      status: 'todo',
      priority: 'high',
      points: 3,
      estimatedHours: 4,
      tags: [{ label: 'Destek', tone: 'blue' }],
      assigneeIds: [currentUser.id],
      dueDate: 'Öncelikli',
      dueTone: 'soon',
      subtasks: [],
      comments: [],
      attachmentsCount: 0,
      linkedTicketId: ticket.id,
      createdAt: Date.now(),
    });
    logAction(
      'ROTA+ Destek Göreve Aktarıldı',
      newKey,
      ticket.subject || ticket.id,
      'Web Arayüzü'
    );
    notify(`ROTA+ destek kaydı ${newKey} olarak panoya aktarıldı!`);
  };

  const handleCreateMeeting = async (
    title: string,
    date: string,
    time: string,
    summary: string
  ) => {
    if (!activeProject) return;
    await createDoc(COLLECTIONS.meetings, {
      projectId: activeProject.id,
      title,
      date,
      time,
      status: 'Yaklaşan',
      unread: true,
      participantIds: members.map((m) => m.id).slice(0, 6),
      summary: summary || 'Toplantı gündem ve karar kayıtları.',
      notes: '',
      agenda: [],
      decisions: [],
      actions: [],
      messages: [],
    });
    logAction('Toplantı Oluşturuldu', title, `${date} · ${time}`, 'Toplantı Merkezi');
    notify('Toplantı Firestore’a eklendi.');
  };

  const handleToggleAgenda = async (meetingId: string, agendaId: string) => {
    const m = meetings.find((x) => x.id === meetingId);
    if (!m) return;
    const updated = (m.agenda || []).map((a) => (a.id === agendaId ? { ...a, done: !a.done } : a));
    await patchDoc(COLLECTIONS.meetings, meetingId, { agenda: updated });
  };

  const handleAddAgendaItem = async (meetingId: string, text: string) => {
    const m = meetings.find((x) => x.id === meetingId);
    if (!m) return;
    const updated = [...(m.agenda || []), { id: `ag-${Date.now()}`, text, done: false }];
    await patchDoc(COLLECTIONS.meetings, meetingId, { agenda: updated });
  };

  const handleAddDecision = async (meetingId: string, text: string) => {
    const m = meetings.find((x) => x.id === meetingId);
    if (!m) return;
    const updated = [
      ...(m.decisions || []),
      {
        id: `dec-${Date.now()}`,
        text,
        ownerId: currentUser.id,
        dueDate: new Date().toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' }),
        status: 'Onaylandı',
      },
    ];
    await patchDoc(COLLECTIONS.meetings, meetingId, { decisions: updated });
    logAction('Toplantı Kararı Kaydedildi', m.title, text, 'Toplantı Merkezi');
    notify('Karar kaydedildi.');
  };

  const handleAddAction = async (
    meetingId: string,
    text: string,
    assigneeId: string,
    priority: Priority
  ) => {
    const m = meetings.find((x) => x.id === meetingId);
    if (!m) return;
    const updated = [
      ...(m.actions || []),
      {
        id: `act-${Date.now()}`,
        text,
        assigneeId,
        priority,
        dueDate: 'Belirlenecek',
      },
    ];
    await patchDoc(COLLECTIONS.meetings, meetingId, { actions: updated });
  };

  const handleConvertActionToTask = async (meetingId: string, action: MeetingAction) => {
    if (!activeProject) return;
    const m = meetings.find((x) => x.id === meetingId);
    if (!m) return;
    const newKey = `${activeProject.key}-${tasks.length + 101}`;
    await createDoc(COLLECTIONS.tasks, {
      key: newKey,
      projectId: activeProject.id,
      title: action.text,
      description: `"${m.title}" toplantısından oluşturulan aksiyon maddesi.`,
      status: 'planned',
      priority: action.priority,
      points: 3,
      estimatedHours: 4,
      tags: [{ label: 'Toplantı', tone: 'yellow' }],
      assigneeIds: [action.assigneeId || currentUser.id],
      dueDate: action.dueDate || 'Planlandı',
      subtasks: [],
      comments: [],
      attachmentsCount: 0,
      linkedMeetingId: meetingId,
      createdAt: Date.now(),
    });
    const updatedActions = (m.actions || []).map((a) =>
      a.id === action.id ? { ...a, convertedTaskKey: newKey } : a
    );
    await patchDoc(COLLECTIONS.meetings, meetingId, { actions: updatedActions });
    logAction('Aksiyon Göreve Aktarıldı', newKey, action.text, 'Toplantı Merkezi');
    notify(`Aksiyon "${newKey}" olarak panoya aktarıldı!`);
  };

  const handleSendMeetingMessage = async (meetingId: string, text: string) => {
    const m = meetings.find((x) => x.id === meetingId);
    if (!m) return;
    const updated = [
      ...(m.messages || []),
      {
        id: `msg-${Date.now()}`,
        authorId: currentUser.id,
        authorName: currentUser.name,
        text,
        time: nowTimeStr(),
      },
    ];
    await patchDoc(COLLECTIONS.meetings, meetingId, { messages: updated, unread: false });
  };

  const handleMarkAllMeetingsRead = async () => {
    for (const m of projectMeetings.filter((x) => x.unread)) {
      await patchDoc(COLLECTIONS.meetings, m.id, { unread: false });
    }
    notify('Tüm toplantılar okundu olarak işaretlendi.');
  };

  const handleAddRoadmapItem = async (item: Omit<RoadmapItem, 'id'>) => {
    await createDoc(COLLECTIONS.roadmap, item as Record<string, unknown>);
    logAction('Yol Haritası Aşaması Eklendi', item.title, item.group, 'Web Arayüzü');
    notify('Yol haritası aşaması kaydedildi.');
  };

  const handleAddRelease = async (rel: Omit<ReleaseItem, 'id'>) => {
    await createDoc(COLLECTIONS.releases, rel as Record<string, unknown>);
    logAction('Sürüm Planlandı', rel.version, rel.targetDate, 'Web Arayüzü');
    notify(`${rel.version} sürümü eklendi.`);
  };

  const handleSendInvite = async (data: {
    name: string;
    email: string;
    role: Role;
    projectIds: string[];
    expiresDays: number;
  }): Promise<{ url: string; token: string }> => {
    const token = `rt_inv_${crypto.randomUUID().replace(/-/g, '').slice(0, 16)}`;
    const expiresAtMs = Date.now() + data.expiresDays * 86400_000;
    const expiresAt = new Date(expiresAtMs).toLocaleDateString('tr-TR', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });

    await createDoc(COLLECTIONS.invitations, {
      email: data.email.toLowerCase(),
      name: data.name,
      role: data.role,
      projectIds: data.projectIds,
      permissions: ROLE_PERMISSIONS[data.role],
      token,
      expiresAt,
      expiresAtMs,
      status: 'Bekliyor',
      createdAt: `Bugün ${nowTimeStr()}`,
    });
    logAction(
      'Kullanıcı Davet Edildi',
      data.email,
      `${data.role} rolüyle ${data.projectIds.length} proje erişimi oluşturuldu.`,
      'Yetki Motoru'
    );
    const url = `${window.location.origin}${window.location.pathname}?invite=${token}`;
    notify(`${data.email} için davet linki oluşturuldu ve panoya kopyalandı!`);
    return { url, token };
  };

  const handleRevokeInvite = async (inviteId: string) => {
    const inv = invitations.find((i) => i.id === inviteId);
    if (!inv) return;
    await patchDoc(COLLECTIONS.invitations, inviteId, { status: 'İptal Edildi' });
    logAction('Davet İptal Edildi', inv.email, 'Token geçersiz kılındı.', 'Yetki Motoru');
    notify('Davet iptal edildi.');
  };

  const handleUpdateMemberRole = async (memberId: string, role: Role) => {
    const target = members.find((m) => m.id === memberId);
    if (!target) return;
    await patchDoc(COLLECTIONS.members, memberId, {
      role,
      isExternal: role === 'external_partner',
    });
    logAction('Kullanıcı Rolü Değiştirildi', target.email, `${target.role} → ${role}`, 'Yetki Motoru');
    notify(`${target.name} rolü güncellendi.`);
  };

  const selectedTask = tasks.find((t) => t.id === selectedTaskId) || null;
  const openBugsAndTicketsCount =
    bugs.filter((b) => b.status !== 'Doğrulandı').length +
    supportTickets.filter((tk) => tk.status !== 'YANITLANDI' && tk.status !== 'KAPALI').length;

  return (
    <div className={darkMode ? 'dark-rota dark min-h-screen' : 'min-h-screen'}>
      <div className="kanbo-shell min-h-screen p-2.5 sm:p-4">
        <div className="mx-auto flex max-w-[1560px] flex-col gap-3 lg:flex-row">
          <Sidebar
            projects={accessibleProjects}
            activeProject={activeProject}
            onSelectProject={(id) => setActiveProjectId(id)}
            tasks={visibleTasks}
            bugsCount={openBugsAndTicketsCount}
            meetingsUnread={projectMeetings.filter((m) => m.unread).length}
            currentUser={currentUser}
            activeTab={activeTab}
            onSelectTab={setActiveTab}
            onOpenSearch={() => setShowSearch(true)}
            onOpenNewProject={handleCreateProject}
            onLogout={() => logoutUser()}
            darkMode={darkMode}
            onToggleDarkMode={() => setDarkMode((v) => !v)}
          />

          <main className="kanbo-canvas flex min-h-[calc(100vh-2rem)] flex-1 flex-col overflow-hidden rounded-[26px]">
            {firestoreError && (
              <div className="border-b border-rose-200 bg-rose-50 px-6 py-2.5 text-[12.5px] font-semibold text-rose-700">
                Firestore kural uyarısı: {firestoreError} — Güncellenen{' '}
                <code>firestore.rules</code> dosyasını Firebase&apos;e deploy edin.
              </div>
            )}

            {!activeProject ? (
              <div className="flex flex-1 flex-col items-center justify-center p-8 text-center">
                <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-3xl bg-[#EFE9FF] text-[#6E56CF]">
                  <Compass className="h-8 w-8" />
                </div>
                <h1 className="font-display mb-2 text-[24px] font-bold">
                  ROTA+ Workspace Firestore&apos;a Bağlandı!
                </h1>
                <p className="mb-6 max-w-md text-[13.5px] opacity-75">
                  Veritabanında şu an sıfır simülasyon verisi var. Gerçek ROTA+ çalışma alanlarını
                  oluşturarak hemen başlayabilirsin.
                </p>
                {hasPermission(currentUser, 'manage_projects') ? (
                  <div className="flex flex-wrap items-center justify-center gap-3">
                    <button
                      onClick={handleBootstrapProjects}
                      disabled={bootstrapping}
                      className="inline-flex items-center gap-2 rounded-full bg-[#17181E] px-5 py-2.5 text-[13px] font-bold text-white shadow-sm hover:bg-[#6E56CF] disabled:opacity-50"
                    >
                      <Sparkles className="h-4 w-4 text-[#FF5500]" />
                      {bootstrapping
                        ? 'Oluşturuluyor...'
                        : '4 Resmi ROTA+ Çalışma Alanını Oluştur'}
                    </button>
                    <button
                      onClick={handleCreateProject}
                      className="inline-flex items-center gap-2 rounded-full border border-black/12 bg-white px-5 py-2.5 text-[13px] font-bold text-[#17181E] hover:bg-[#F7F7FA]"
                    >
                      <FolderPlus className="h-4 w-4" />
                      Özel çalışma alanı aç
                    </button>
                  </div>
                ) : (
                  <div className="text-[12.5px] opacity-65">
                    Yöneticiniz çalışma alanı oluşturduğunda burada görünecektir.
                  </div>
                )}
              </div>
            ) : (
              <>
                <TopHeader
                  project={activeProject}
                  donePoints={donePoints}
                  totalPoints={totalPoints}
                  members={members}
                  currentUser={currentUser}
                  activeTab={activeTab}
                  onSelectTab={setActiveTab}
                  bugsCount={openBugsAndTicketsCount}
                  meetingsCount={projectMeetings.filter((m) => m.unread).length}
                  auditCount={auditLogs.length}
                  onOpenInvite={() => setShowInvite(true)}
                  onOpenNotifications={() => setActiveTab('team')}
                  darkMode={darkMode}
                />

                <div className="flex-1 overflow-y-auto">
                  <motion.div
                    key={`${activeProject.id}-${activeTab}`}
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.14 }}
                  >
                    {activeTab === 'board' && (
                      <BoardView
                        projectName={activeProject.name}
                        sprintName={activeProject.sprintName}
                        tasks={projectTasks}
                        members={members}
                        currentUser={currentUser}
                        bugsCount={openBugsAndTicketsCount}
                        onMoveTask={handleMoveTask}
                        onSelectTask={(t) => setSelectedTaskId(t.id)}
                        onOpenNewTask={() => setShowNewTask(true)}
                        darkMode={darkMode}
                      />
                    )}

                    {activeTab === 'issues' && (
                      <IssuesView
                        projectId={activeProject.id}
                        bugs={projectBugs}
                        features={projectFeatures}
                        supportTickets={supportTickets}
                        linkedTicketIds={linkedTicketIds}
                        members={members}
                        currentUser={currentUser}
                        onAddBug={handleAddBug}
                        onAddFeature={handleAddFeature}
                        onUpdateBugStatus={handleUpdateBugStatus}
                        onConvertBugToTask={handleConvertBugToTask}
                        onConvertFeatureToTask={handleConvertFeatureToTask}
                        onConvertTicketToTask={handleConvertTicketToTask}
                        darkMode={darkMode}
                      />
                    )}

                    {activeTab === 'meetings' && (
                      <MeetingsView
                        meetings={projectMeetings}
                        members={members}
                        currentUser={currentUser}
                        onToggleAgenda={handleToggleAgenda}
                        onAddAgendaItem={handleAddAgendaItem}
                        onAddDecision={handleAddDecision}
                        onAddAction={handleAddAction}
                        onConvertActionToTask={handleConvertActionToTask}
                        onSendMessage={handleSendMeetingMessage}
                        onMarkAllRead={handleMarkAllMeetingsRead}
                        onCreateMeeting={handleCreateMeeting}
                        darkMode={darkMode}
                      />
                    )}

                    {activeTab === 'roadmap' && (
                      <RoadmapView
                        project={activeProject}
                        roadmap={projectRoadmap}
                        releases={projectReleases}
                        members={members}
                        currentUser={currentUser}
                        onAddRoadmapItem={handleAddRoadmapItem}
                        onAddRelease={handleAddRelease}
                        darkMode={darkMode}
                      />
                    )}

                    {activeTab === 'team' && (
                      <TeamView
                        members={members}
                        projects={accessibleProjects}
                        tasks={visibleTasks}
                        invitations={invitations}
                        auditLogs={auditLogs}
                        currentUser={currentUser}
                        onOpenInvite={() => setShowInvite(true)}
                        onRevokeInvite={handleRevokeInvite}
                        onUpdateMemberRole={handleUpdateMemberRole}
                        darkMode={darkMode}
                      />
                    )}
                  </motion.div>
                </div>
              </>
            )}
          </main>
        </div>
      </div>

      {/* Drawers & Modals */}
      <TaskDetailDrawer
        task={selectedTask}
        members={members}
        currentUser={currentUser}
        onClose={() => setSelectedTaskId(null)}
        onUpdateStatus={handleMoveTask}
        onToggleSubtask={handleToggleSubtask}
        onAddComment={handleAddTaskComment}
        onDeleteTask={handleDeleteTask}
        darkMode={darkMode}
      />

      {activeProject && (
        <NewTaskModal
          open={showNewTask}
          projectId={activeProject.id}
          members={members.length > 0 ? members : [currentUser]}
          onClose={() => setShowNewTask(false)}
          onCreate={handleCreateTask}
          darkMode={darkMode}
        />
      )}

      {activeProject && (
        <InviteModal
          open={showInvite}
          projects={accessibleProjects}
          activeProjectId={activeProject.id}
          onClose={() => setShowInvite(false)}
          onSendInvite={handleSendInvite}
          darkMode={darkMode}
        />
      )}

      <CommandPalette
        open={showSearch}
        onClose={() => setShowSearch(false)}
        tasks={visibleTasks}
        bugs={bugs}
        meetings={projectMeetings}
        onPickTask={(t) => {
          setActiveProjectId(t.projectId);
          setActiveTab('board');
          setSelectedTaskId(t.id);
        }}
        onJumpTab={(tab) => setActiveTab(tab)}
        darkMode={darkMode}
      />

      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 12 }}
            className="fixed right-5 bottom-5 z-50 rounded-full bg-[#17181E] px-4 py-2.5 text-[12.5px] font-semibold text-white shadow-xl ring-1 ring-white/10"
          >
            {toast}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default App;
