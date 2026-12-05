export type Role =
  | 'super_admin'
  | 'project_manager'
  | 'developer'
  | 'admin'
  | 'qa_tester'
  | 'external_partner';

export type Permission =
  | 'view'
  | 'create_task'
  | 'edit_task'
  | 'delete_task'
  | 'manage_projects'
  | 'invite_users'
  | 'manage_meetings'
  | 'manage_releases'
  | 'report_bug'
  | 'verify_bug'
  | 'view_audit';

export type ViewTab = 'board' | 'issues' | 'meetings' | 'roadmap' | 'team';

export type TaskStatus =
  | 'todo'
  | 'planned'
  | 'in_progress'
  | 'review'
  | 'testing'
  | 'done'
  | 'blocked';

export type BoardColumnId = 'backlog' | 'in_progress' | 'review' | 'done';

export type Priority = 'critical' | 'high' | 'medium' | 'low';

export interface TeamMember {
  id: string; // Firebase Auth UID or member doc ID
  name: string;
  title: string;
  email: string;
  photoURL?: string;
  role: Role;
  status: 'Müsait' | 'Odak modunda' | 'Toplantıda' | 'İzinli';
  avatarVariant: number;
  allowedProjectIds: string[];
  weeklyCapacity: number;
  availability: boolean[]; // [Pzt, Sal, Çar, Per, Cum]
  isExternal?: boolean;
  createdAt?: number;
}

export interface WorkspaceProject {
  id: string;
  key: string;
  name: string;
  subtitle: string;
  color: string;
  iconBg: string;
  sprintName: string;
  sprintStartDate: string; // YYYY-MM-DD
  sprintEndDate: string;   // YYYY-MM-DD
  statusLabel: 'Yolunda' | 'Riskli' | 'Tamamlandı';
  repoName: string;
  createdAt?: number;
}

export interface Subtask {
  id: string;
  title: string;
  done: boolean;
}

export interface TaskComment {
  id: string;
  authorId: string;
  authorName?: string;
  text: string;
  createdAt: string;
}

export interface TaskItem {
  id: string;
  key: string;
  projectId: string;
  title: string;
  description: string;
  status: TaskStatus;
  priority: Priority;
  points: number;
  estimatedHours?: number;
  tags: { label: string; tone: 'purple' | 'blue' | 'yellow' | 'mint' | 'coral' | 'indigo' }[];
  assigneeIds: string[];
  dueDate: string;
  dueTone?: 'normal' | 'today' | 'overdue' | 'soon';
  subtasks: Subtask[];
  comments: TaskComment[];
  attachmentsCount: number;
  githubPr?: string;
  linkedIssueId?: string;
  linkedMeetingId?: string;
  linkedTicketId?: string;
  createdAt?: number;
  updatedAt?: number;
}

export interface BugReport {
  id: string;
  key: string;
  projectId: string;
  title: string;
  description: string;
  platform: string;
  stepsToReproduce: string[];
  expectedBehavior: string;
  actualBehavior: string;
  severity: Priority;
  status: 'Açık' | 'İnceleniyor' | 'Çözüldü' | 'Doğrulandı';
  assigneeId: string;
  reporterId: string;
  resolution?: string;
  linkedTaskId?: string;
  createdAt: string;
  createdAtMs?: number;
}

export interface FeatureRequest {
  id: string;
  key: string;
  projectId: string;
  title: string;
  rationale: string;
  expectedBehavior: string;
  module: string;
  priority: Priority;
  requesterId: string;
  decision: 'Değerlendirmede' | 'Onaylandı' | 'Yol Haritasında' | 'Reddedildi';
  linkedTaskId?: string;
  createdAt: string;
  createdAtMs?: number;
}

/** Gerçek ROTA+ mobil uygulamasındaki `support_tickets` koleksiyonundan gelen canlı kayıt */
export interface SupportTicketItem {
  id: string;
  userId?: string;
  userName?: string;
  userEmail?: string;
  subject?: string;
  category?: string;
  message?: string;
  status?: string;
  adminReply?: string;
  timestamp?: unknown;
}

export interface MeetingAgendaItem {
  id: string;
  text: string;
  done: boolean;
}

export interface MeetingDecision {
  id: string;
  text: string;
  ownerId: string;
  dueDate: string;
  status: 'Onaylandı' | 'Uygulanıyor' | 'Tamamlandı';
}

export interface MeetingAction {
  id: string;
  text: string;
  assigneeId: string;
  priority: Priority;
  dueDate: string;
  convertedTaskKey?: string;
}

export interface MeetingMessage {
  id: string;
  authorId: string;
  authorName?: string;
  text: string;
  time: string;
}

export interface MeetingItem {
  id: string;
  projectId: string;
  title: string;
  date: string;
  time: string;
  status: 'Yaklaşan' | 'Canlı' | 'Tamamlandı';
  unread?: boolean;
  participantIds: string[];
  summary: string;
  notes: string;
  agenda: MeetingAgendaItem[];
  decisions: MeetingDecision[];
  actions: MeetingAction[];
  messages: MeetingMessage[];
  createdAtMs?: number;
}

export interface RoadmapItem {
  id: string;
  projectId: string;
  group: 'KEŞİF & PLANLAMA' | 'TASARIM' | 'GELİŞTİRME' | 'TEST & YAYIN';
  title: string;
  ownerId: string;
  startDay: number; // 0..27
  durationDays: number;
  progress: number;
  tone: 'yellow' | 'purple' | 'blue' | 'mint' | 'coral';
  dateLabel: string;
  dependsOnId?: string;
  createdAtMs?: number;
}

export interface ReleaseItem {
  id: string;
  version: string;
  projectId: string;
  targetDate: string;
  status: 'Yayında' | 'Testte' | 'Planlandı';
  notes: string;
  completedCount: number;
  pendingCount: number;
  techDebtCount: number;
  createdAtMs?: number;
}

export interface GitHubActivity {
  id: string;
  repo: string;
  type: 'PR' | 'Commit';
  ref: string;
  branch: string;
  title: string;
  authorName: string;
  authorAvatar?: string;
  status: string;
  url: string;
  taskKey?: string;
  time: string;
}

export interface InvitationItem {
  id: string;
  email: string;
  name: string;
  role: Role;
  projectIds: string[];
  permissions: Permission[];
  token: string;
  expiresAt: string;
  expiresAtMs?: number;
  status: 'Bekliyor' | 'Kabul Edildi' | 'İptal Edildi';
  createdAt: string;
  createdAtMs?: number;
}

export interface AuditLogEntry {
  id: string;
  actorId: string;
  actorName: string;
  actorRole: Role;
  action: string;
  target: string;
  details: string;
  timestamp: string;
  createdAtMs?: number;
  source: 'Web Arayüzü' | 'Kanban Pano' | 'Toplantı Merkezi' | 'Yetki Motoru' | 'GitHub API';
}
