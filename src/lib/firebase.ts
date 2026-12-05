import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  type User,
} from 'firebase/auth';
import {
  getFirestore,
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  addDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  onSnapshot,
  serverTimestamp,
  type Unsubscribe,
} from 'firebase/firestore';
import type {
  AuditLogEntry,
  InvitationItem,
  Role,
  TeamMember,
  WorkspaceProject,
} from '../types/workspace';

const firebaseConfig = {
  apiKey: 'AIzaSyCovIDS0P5nNlkqLHXgSvmmxqpr1TEQnjs',
  authDomain: 'rotaplus-cd84d.firebaseapp.com',
  projectId: 'rotaplus-cd84d',
  storageBucket: 'rotaplus-cd84d.firebasestorage.app',
};

export const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();
export const auth = getAuth(app);
export const db = getFirestore(app);

export const SUPER_ADMIN_EMAILS = [
  'sercanoral65@gmail.com',
  'keser.bora@yandex.com',
  'bekirborakeser@gmail.com',
];

export const COLLECTIONS = {
  projects: 'workspace_projects',
  members: 'workspace_members',
  tasks: 'workspace_tasks',
  bugs: 'workspace_bugs',
  features: 'workspace_features',
  meetings: 'workspace_meetings',
  roadmap: 'workspace_roadmap',
  releases: 'workspace_releases',
  invitations: 'workspace_invitations',
  auditLogs: 'workspace_audit_logs',
  supportTickets: 'support_tickets',
  users: 'users',
} as const;

export async function loginWithGoogle(): Promise<User> {
  const provider = new GoogleAuthProvider();
  const cred = await signInWithPopup(auth, provider);
  return cred.user;
}

export async function loginWithEmail(email: string, password: string): Promise<User> {
  const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
  return cred.user;
}

export async function logoutUser(): Promise<void> {
  await signOut(auth);
}

export function subscribeAuth(cb: (user: User | null) => void): Unsubscribe {
  return onAuthStateChanged(auth, cb);
}

export function toMillis(ts: unknown): number {
  if (!ts) return 0;
  if (typeof ts === 'number') return ts;
  if (typeof ts === 'object' && ts !== null) {
    const obj = ts as { seconds?: number; toDate?: () => Date };
    if (typeof obj.toDate === 'function') return obj.toDate().getTime();
    if (typeof obj.seconds === 'number') return obj.seconds * 1000;
  }
  return 0;
}

function hashVariant(str: string): number {
  let h = 0;
  for (let i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) >>> 0;
  return h % 7;
}

/**
 * Oturum açan gerçek Firebase kullanıcısının ROTA+ Workspace profilini ve RBAC rolünü çözer.
 * - ROTA+ Süper Admin ise otomatik `workspace_members/{uid}` kaydını oluşturur/günceller.
 * - Davetli kullanıcı ise bekleyen daveti kontrol eder veya `workspace_members/{uid}` kaydını döner.
 */
export async function resolveWorkspaceProfile(
  user: User,
  inviteToken?: string | null
): Promise<{ member: TeamMember | null; reason?: string }> {
  const emailLower = (user.email || '').toLowerCase();
  const isSuperEmail = Boolean(emailLower && SUPER_ADMIN_EMAILS.includes(emailLower));

  // 1) Mevcut users/{uid} dokümanında is_admin kontrolü
  let isDbAdmin = false;
  try {
    const userDoc = await getDoc(doc(db, COLLECTIONS.users, user.uid));
    if (userDoc.exists() && userDoc.data()?.is_admin === true) {
      isDbAdmin = true;
    }
  } catch {
    // ignore if rules block
  }

  // 2) Mevcut workspace_members/{uid} kaydı var mı?
  try {
    const memberRef = doc(db, COLLECTIONS.members, user.uid);
    const memberSnap = await getDoc(memberRef);
    if (memberSnap.exists()) {
      const data = memberSnap.data() as Omit<TeamMember, 'id'>;
      // Süper admin e-postasıysa rolünü koru
      if ((isSuperEmail || isDbAdmin) && data.role !== 'super_admin') {
        await updateDoc(memberRef, { role: 'super_admin', allowedProjectIds: [] });
        return { member: { id: user.uid, ...data, role: 'super_admin', allowedProjectIds: [] } };
      }
      return { member: { id: user.uid, ...data } };
    }

    // 3) İlk kez giren Süper Admin için gerçek üye dokümanını Firestore'da oluştur
    if (isSuperEmail || isDbAdmin) {
      const newMember: Omit<TeamMember, 'id'> = {
        name: user.displayName || emailLower.split('@')[0] || 'ROTA+ Admin',
        title: 'ROTA+ Yönetici',
        email: user.email || '',
        photoURL: user.photoURL || '',
        role: 'super_admin',
        status: 'Müsait',
        avatarVariant: hashVariant(user.uid),
        allowedProjectIds: [],
        weeklyCapacity: 40,
        availability: [true, true, true, true, true],
        isExternal: false,
        createdAt: Date.now(),
      };
      await setDoc(memberRef, newMember);
      return { member: { id: user.uid, ...newMember } };
    }

    // 4) Davet tokenı veya e-posta eşleşen aktif davet var mı?
    let matchedInvite: InvitationItem | null = null;
    if (inviteToken) {
      const q = query(
        collection(db, COLLECTIONS.invitations),
        where('token', '==', inviteToken.trim()),
        where('status', '==', 'Bekliyor')
      );
      const snap = await getDocs(q);
      if (!snap.empty) {
        const d = snap.docs[0];
        matchedInvite = { id: d.id, ...(d.data() as Omit<InvitationItem, 'id'>) };
      }
    } else if (emailLower) {
      const q = query(
        collection(db, COLLECTIONS.invitations),
        where('email', '==', emailLower),
        where('status', '==', 'Bekliyor')
      );
      const snap = await getDocs(q);
      if (!snap.empty) {
        const d = snap.docs[0];
        matchedInvite = { id: d.id, ...(d.data() as Omit<InvitationItem, 'id'>) };
      }
    }

    if (matchedInvite) {
      if (matchedInvite.expiresAtMs && Date.now() > matchedInvite.expiresAtMs) {
        return { member: null, reason: 'Davet bağlantısının süresi dolmuş. Yöneticinizden yeni davet isteyin.' };
      }
      const createdMember: Omit<TeamMember, 'id'> = {
        name: user.displayName || matchedInvite.name || emailLower.split('@')[0],
        title: matchedInvite.role === 'external_partner' ? 'Dış İş Ortağı' : 'Ekip Üyesi',
        email: user.email || matchedInvite.email,
        photoURL: user.photoURL || '',
        role: matchedInvite.role,
        status: 'Müsait',
        avatarVariant: hashVariant(user.uid),
        allowedProjectIds: matchedInvite.projectIds,
        weeklyCapacity: matchedInvite.role === 'external_partner' ? 24 : 40,
        availability: [true, true, true, true, true],
        isExternal: matchedInvite.role === 'external_partner',
        createdAt: Date.now(),
      };
      await setDoc(memberRef, createdMember);
      await updateDoc(doc(db, COLLECTIONS.invitations, matchedInvite.id), {
        status: 'Kabul Edildi',
      });
      return { member: { id: user.uid, ...createdMember } };
    }

    return {
      member: null,
      reason:
        'Bu Google/ROTA+ hesabı için henüz çalışma alanı üyeliği veya aktif davet bulunamadı.',
    };
  } catch (err) {
    // Süper Admin / Admin kullanıcı firestore.rules henüz yayınlanmamış olsa bile içeri girebilsin
    if (isSuperEmail || isDbAdmin) {
      return {
        member: {
          id: user.uid,
          name: user.displayName || emailLower.split('@')[0] || 'ROTA+ Admin',
          title: 'ROTA+ Süper Admin',
          email: user.email || '',
          photoURL: user.photoURL || '',
          role: 'super_admin',
          status: 'Müsait',
          avatarVariant: hashVariant(user.uid),
          allowedProjectIds: [],
          weeklyCapacity: 40,
          availability: [true, true, true, true, true],
          isExternal: false,
          createdAt: Date.now(),
        },
      };
    }
    const msg = err instanceof Error ? err.message : String(err);
    return {
      member: null,
      reason: `Firestore erişim hatası: ${msg}. (firestore.rules dosyasının Firebase'e deploy edildiğinden emin olun.)`,
    };
  }
}

export function subscribeCol<T>(
  colName: string,
  onData: (rows: (T & { id: string })[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  return onSnapshot(
    collection(db, colName),
    (snap) => {
      const rows = snap.docs.map((d) => ({ id: d.id, ...(d.data() as T) }));
      onData(rows);
    },
    (err) => {
      if (onError) onError(err);
    }
  );
}

export async function createDoc<T extends Record<string, unknown>>(
  colName: string,
  data: T
): Promise<string> {
  const ref = await addDoc(collection(db, colName), {
    ...data,
    createdAtMs: Date.now(),
    serverTs: serverTimestamp(),
  });
  return ref.id;
}

export async function patchDoc(
  colName: string,
  id: string,
  patch: Record<string, unknown>
): Promise<void> {
  await updateDoc(doc(db, colName, id), {
    ...patch,
    updatedAt: Date.now(),
  });
}

export async function removeDoc(colName: string, id: string): Promise<void> {
  await deleteDoc(doc(db, colName, id));
}

export async function writeAuditLog(entry: {
  actorId: string;
  actorName: string;
  actorRole: Role;
  action: string;
  target: string;
  details: string;
  source: AuditLogEntry['source'];
}): Promise<void> {
  try {
    await addDoc(collection(db, COLLECTIONS.auditLogs), {
      ...entry,
      timestamp: new Date().toLocaleString('tr-TR', {
        day: '2-digit',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
      }),
      createdAtMs: Date.now(),
      serverTs: serverTimestamp(),
    });
  } catch {
    // Audit log write failure shouldn't crash UI
  }
}

/**
 * Yönetici ilk kez boş Firestore'da tek tıkla 4 resmi ROTA+ çalışma alanını açmak isterse kullanılır.
 * İçinde sıfır sahte görev/hata/üye vardır — sadece gerçek 4 ROTA+ proje klasörünü Firestore'a yazar.
 */
export async function bootstrapOfficialRotaProjects(): Promise<void> {
  const today = new Date();
  const startIso = today.toISOString().slice(0, 10);
  const endDate = new Date(today.getTime() + 14 * 86400_000).toISOString().slice(0, 10);

  const official: Omit<WorkspaceProject, 'id'>[] = [
    {
      key: 'ANA',
      name: 'Ana Proje',
      subtitle: 'ROTA+ platform geliştirme ve çekirdek koordinasyon',
      color: '#6E56CF',
      iconBg: '#EFEAFF',
      sprintName: 'Aktif Sprint',
      sprintStartDate: startIso,
      sprintEndDate: endDate,
      statusLabel: 'Yolunda',
      repoName: 'rirewyth/gps-rota-app-repo',
      createdAt: Date.now(),
    },
    {
      key: 'MOB',
      name: 'Mobil Uygulama',
      subtitle: 'Flutter uygulaması, Firebase entegrasyonları ve GPS/SOS',
      color: '#FF5500',
      iconBg: '#FFE9DE',
      sprintName: 'Aktif Sprint',
      sprintStartDate: startIso,
      sprintEndDate: endDate,
      statusLabel: 'Yolunda',
      repoName: 'rirewyth/gps-rota-app-repo',
      createdAt: Date.now() + 1,
    },
    {
      key: 'WEB',
      name: 'Web Platformu',
      subtitle: 'ROTA+ Web sitesi, Komuta Merkezi ve Admin Paneli',
      color: '#0EA5E9',
      iconBg: '#E6F5FF',
      sprintName: 'Aktif Sprint',
      sprintStartDate: startIso,
      sprintEndDate: endDate,
      statusLabel: 'Yolunda',
      repoName: 'rirewyth/gps-rota-app-repo',
      createdAt: Date.now() + 2,
    },
    {
      key: 'RND',
      name: 'Ar-Ge',
      subtitle: 'Yeni özellikler, deneysel çalışmalar ve prototipler',
      color: '#10B981',
      iconBg: '#E6FAF2',
      sprintName: 'Aktif Sprint',
      sprintStartDate: startIso,
      sprintEndDate: endDate,
      statusLabel: 'Yolunda',
      repoName: 'rirewyth/gps-rota-app-repo',
      createdAt: Date.now() + 3,
    },
  ];

  for (const p of official) {
    await addDoc(collection(db, COLLECTIONS.projects), p);
  }
}
