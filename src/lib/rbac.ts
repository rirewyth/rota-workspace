import type { BoardColumnId, Permission, Role, TaskStatus, TeamMember, WorkspaceProject } from '../types/workspace';

export const ROLE_META: Record<
  Role,
  { label: string; short: string; color: string; bg: string; description: string }
> = {
  super_admin: {
    label: 'Süper Admin',
    short: 'Süper Admin',
    color: '#6E56CF',
    bg: '#F1ECFF',
    description: 'Çalışma alanı, kullanıcılar, roller, projeler ve sistem ayarlarında tam yetki',
  },
  project_manager: {
    label: 'Proje Yöneticisi',
    short: 'Proje Yön.',
    color: '#FF5500',
    bg: '#FFF0E8',
    description: 'Projeleri, görevleri, toplantıları ve sürüm yol haritalarını yönetir',
  },
  developer: {
    label: 'Geliştirici',
    short: 'Geliştirici',
    color: '#2563EB',
    bg: '#EAF2FF',
    description: 'Yetkili projelerde teknik görevleri, yorumları ve kod kayıtlarını yönetir',
  },
  admin: {
    label: 'Admin',
    short: 'Admin',
    color: '#0D9488',
    bg: '#E6FBF7',
    description: 'Yetkilendirildiği projelerde operasyonel kayıtları ve görevleri yönetir',
  },
  qa_tester: {
    label: 'Test Uzmanı',
    short: 'Test / QA',
    color: '#D97706',
    bg: '#FFF7E0',
    description: 'Hata raporu oluşturur, test sonuçlarını ve doğrulamaları günceller',
  },
  external_partner: {
    label: 'Dış İş Ortağı',
    short: 'Dış Ortak',
    color: '#E11D48',
    bg: '#FFEBF0',
    description: 'Yalnızca davet edildiği proje, görev ve paylaşılan dosyalara erişir',
  },
};

export const ROLE_PERMISSIONS: Record<Role, Permission[]> = {
  super_admin: [
    'view',
    'create_task',
    'edit_task',
    'delete_task',
    'manage_projects',
    'invite_users',
    'manage_meetings',
    'manage_releases',
    'report_bug',
    'verify_bug',
    'view_audit',
  ],
  project_manager: [
    'view',
    'create_task',
    'edit_task',
    'delete_task',
    'manage_projects',
    'invite_users',
    'manage_meetings',
    'manage_releases',
    'report_bug',
    'view_audit',
  ],
  developer: ['view', 'create_task', 'edit_task', 'report_bug', 'manage_meetings'],
  admin: ['view', 'create_task', 'edit_task', 'manage_meetings', 'report_bug', 'view_audit'],
  qa_tester: ['view', 'edit_task', 'report_bug', 'verify_bug'],
  external_partner: ['view', 'edit_task', 'report_bug'],
};

export function hasPermission(member: TeamMember, permission: Permission): boolean {
  return ROLE_PERMISSIONS[member.role]?.includes(permission) ?? false;
}

export function getAccessibleProjects(
  member: TeamMember,
  projects: WorkspaceProject[]
): WorkspaceProject[] {
  if (member.role === 'super_admin') return projects;
  if (!member.allowedProjectIds || member.allowedProjectIds.length === 0) return projects;
  return projects.filter((p) => member.allowedProjectIds.includes(p.id));
}

export function mapStatusToColumn(status: TaskStatus): BoardColumnId {
  if (status === 'todo' || status === 'planned') return 'backlog';
  if (status === 'in_progress' || status === 'blocked') return 'in_progress';
  if (status === 'review' || status === 'testing') return 'review';
  return 'done';
}

export function mapColumnToDefaultStatus(col: BoardColumnId): TaskStatus {
  if (col === 'backlog') return 'planned';
  if (col === 'in_progress') return 'in_progress';
  if (col === 'review') return 'review';
  return 'done';
}

export const STATUS_LABELS: Record<TaskStatus, string> = {
  todo: 'Yapılacak',
  planned: 'Planlandı',
  in_progress: 'Devam ediyor',
  review: 'İncelemede',
  testing: 'Testte',
  done: 'Tamamlandı',
  blocked: 'Engellendi',
};

export const PRIORITY_META = {
  critical: { label: 'Kritik', color: '#E11D48', bg: '#FFE8EE' },
  high: { label: 'Yüksek', color: '#EA580C', bg: '#FFF0E6' },
  medium: { label: 'Orta', color: '#CA8A04', bg: '#FEF9C3' },
  low: { label: 'Düşük', color: '#059669', bg: '#E6FBF1' },
};
